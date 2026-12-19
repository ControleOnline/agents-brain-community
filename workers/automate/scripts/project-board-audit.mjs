#!/usr/bin/env node
/**
 * Read-only audit of GitHub Project #1 columns.
 *
 * Usage (or `npm run board-audit -- <options>`):
 *   node workers/automate/scripts/project-board-audit.mjs --issue <OWNER>/agents-brain-community#324
 *   node workers/automate/scripts/project-board-audit.mjs --updated-since 2026-12-10T00:00:00Z --format json
 *   node workers/automate/scripts/project-board-audit.mjs --column Working --column Backlog
 *
 * Options:
 *   --issue owner/repo#N   audit one issue (repeatable)
 *   --column NAME          audit every item currently in the column (repeatable)
 *   --updated-since ISO    audit every project item updated since ISO
 *   --since ISO / --until ISO   audit window for work evidence and Backlog/Blocked touches
 *   --format markdown|json (default markdown)
 *   --org, --project       default owner.value (config/ecosystem.config.json) / 1
 *
 * Never mutates GitHub. Token: GH_TOKEN, GITHUB_TOKEN or `gh auth token`.
 */
import { execFileSync } from 'node:child_process';
import { auditItem, renderAuditMarkdown, summarizeAudit } from '../project/board-audit.mjs';
import { defaultOwner, userAgent } from '../common/ecosystem-config.mjs';

const GRAPHQL_URL = 'https://api.github.com/graphql';

export function parseArgs(argv) {
  const options = { issues: [], columns: [], updatedSince: null, since: null, until: null, format: 'markdown', org: defaultOwner(), project: 1 };
  for (let index = 0; index < argv.length; index += 1) {
    const flag = argv[index];
    const value = argv[index + 1];
    const take = () => {
      if (value === undefined) throw new Error(`Missing value for ${flag}`);
      index += 1;
      return value;
    };
    if (flag === '--issue') options.issues.push(parseIssueRef(take()));
    else if (flag === '--column') options.columns.push(take());
    else if (flag === '--updated-since') options.updatedSince = take();
    else if (flag === '--since') options.since = take();
    else if (flag === '--until') options.until = take();
    else if (flag === '--format') options.format = take();
    else if (flag === '--org') options.org = take();
    else if (flag === '--project') options.project = Number(take());
    else throw new Error(`Unknown option: ${flag}`);
  }
  if (!options.issues.length && !options.columns.length && !options.updatedSince) {
    throw new Error('Select items with --issue, --column or --updated-since.');
  }
  if (!['markdown', 'json'].includes(options.format)) throw new Error('--format must be markdown or json');
  return options;
}

export function parseIssueRef(value) {
  const match = String(value).match(/^([\w.-]+)\/([\w.-]+)#(\d+)$/);
  if (!match) throw new Error(`Invalid issue ref (expected owner/repo#N): ${value}`);
  return { owner: match[1], repo: match[2], number: Number(match[3]) };
}

function resolveToken() {
  const fromEnv = process.env.GH_TOKEN || process.env.GITHUB_TOKEN;
  if (fromEnv) return fromEnv;
  return execFileSync('gh', ['auth', 'token'], { encoding: 'utf8' }).trim();
}

async function graphql(token, query, variables) {
  const response = await fetch(GRAPHQL_URL, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', 'User-Agent': userAgent('board-audit') },
    body: JSON.stringify({ query, variables }),
  });
  const json = await response.json();
  if (!response.ok || json.errors) throw new Error(`GitHub GraphQL: ${JSON.stringify(json.errors || json)}`);
  return json.data;
}

const PROJECT_ITEMS_QUERY = `query($org:String!, $project:Int!, $cursor:String) {
  organization(login:$org) { projectV2(number:$project) { items(first:100, after:$cursor) {
    pageInfo { hasNextPage endCursor }
    nodes { updatedAt
      fieldValueByName(name:"Status") { ... on ProjectV2ItemFieldSingleSelectValue { name } }
      content { ... on Issue { number repository { name owner { login } } } }
    }
  } } }
}`;

async function listProjectItems(token, org, project) {
  const items = [];
  let cursor = null;
  do {
    const data = await graphql(token, PROJECT_ITEMS_QUERY, { org, project, cursor });
    const page = data?.organization?.projectV2?.items;
    if (!page) throw new Error(`Project not found: ${org}#${project}`);
    items.push(...page.nodes);
    cursor = page.pageInfo.hasNextPage ? page.pageInfo.endCursor : null;
  } while (cursor);
  return items
    .filter((item) => item?.content?.number)
    .map((item) => ({
      owner: item.content.repository.owner.login,
      repo: item.content.repository.name,
      number: item.content.number,
      status: item.fieldValueByName?.name || null,
      updatedAt: item.updatedAt,
    }));
}

const ISSUE_TIMELINE_QUERY = `query($owner:String!, $repo:String!, $number:Int!, $cursor:String, $taskBranch:String!) {
  repository(owner:$owner, name:$repo) {
    issue(number:$number) {
      projectItems(first:20) { nodes { project { number } fieldValueByName(name:"Status") { ... on ProjectV2ItemFieldSingleSelectValue { name } } } }
      timelineItems(first:100, after:$cursor, itemTypes:[PROJECT_V2_ITEM_STATUS_CHANGED_EVENT, REFERENCED_EVENT, CROSS_REFERENCED_EVENT, CONNECTED_EVENT]) {
        pageInfo { hasNextPage endCursor }
        nodes {
          __typename
          ... on ProjectV2ItemStatusChangedEvent { createdAt previousStatus status actor { login } project { number } }
          ... on ReferencedEvent { createdAt commit { oid committedDate } }
          ... on CrossReferencedEvent { createdAt source { ... on PullRequest { number createdAt headRefName repository { nameWithOwner } } } }
          ... on ConnectedEvent { createdAt subject { ... on PullRequest { number createdAt } } }
        }
      }
    }
    pullRequests(first:20, headRefName:$taskBranch) {
      nodes { number createdAt commits(first:1) { nodes { commit { oid committedDate } } } }
    }
  }
}`;

/** Turn raw timeline nodes into transitions and work evidence. */
export function extractTimeline(nodes, pullRequests, projectNumber) {
  const transitions = [];
  const evidence = [];
  for (const node of nodes) {
    if (node.__typename === 'ProjectV2ItemStatusChangedEvent') {
      if (node.project?.number && node.project.number !== projectNumber) continue;
      transitions.push({ at: node.createdAt, from: node.previousStatus, to: node.status, actor: node.actor?.login || null });
    } else if (node.__typename === 'ReferencedEvent' && node.commit) {
      evidence.push({ at: node.commit.committedDate || node.createdAt, kind: 'commit', ref: node.commit.oid });
    } else if (node.__typename === 'CrossReferencedEvent' && node.source?.number && node.source.createdAt) {
      evidence.push({ at: node.source.createdAt, kind: 'pull_request', ref: `${node.source.repository?.nameWithOwner}#${node.source.number}` });
    } else if (node.__typename === 'ConnectedEvent' && node.subject?.number) {
      evidence.push({ at: node.subject.createdAt || node.createdAt, kind: 'pull_request', ref: `#${node.subject.number}` });
    }
  }
  for (const pr of pullRequests) {
    evidence.push({ at: pr.createdAt, kind: 'task_branch_pr', ref: `#${pr.number}` });
    const first = pr.commits?.nodes?.[0]?.commit;
    if (first) evidence.push({ at: first.committedDate, kind: 'task_branch_commit', ref: first.oid });
  }
  return { transitions, evidence };
}

async function fetchIssueHistory(token, ref, projectNumber) {
  const nodes = [];
  let pullRequests = [];
  let currentStatus = null;
  let cursor = null;
  do {
    const data = await graphql(token, ISSUE_TIMELINE_QUERY, { owner: ref.owner, repo: ref.repo, number: ref.number, cursor, taskBranch: `task-${ref.number}` });
    const timeline = data?.repository?.issue?.timelineItems;
    if (!timeline) throw new Error(`Issue not found: ${ref.owner}/${ref.repo}#${ref.number}`);
    nodes.push(...timeline.nodes);
    pullRequests = data.repository.pullRequests?.nodes || [];
    const projectItem = (data.repository.issue.projectItems?.nodes || []).find((node) => node?.project?.number === projectNumber);
    currentStatus = projectItem?.fieldValueByName?.name || null;
    cursor = timeline.pageInfo.hasNextPage ? timeline.pageInfo.endCursor : null;
  } while (cursor);
  return { currentStatus, ...extractTimeline(nodes, pullRequests, projectNumber) };
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  const token = resolveToken();
  const window = { since: options.since, until: options.until };
  const selected = new Map();
  const key = (ref) => `${ref.owner}/${ref.repo}#${ref.number}`;

  const needsProjectScan = options.columns.length || options.updatedSince;
  const projectItems = needsProjectScan ? await listProjectItems(token, options.org, options.project) : [];

  for (const ref of options.issues) selected.set(key(ref), ref);
  const columns = new Set(options.columns.map((column) => column.trim().toLowerCase()));
  const updatedSinceMs = options.updatedSince ? Date.parse(options.updatedSince) : null;
  for (const item of projectItems) {
    const byColumn = columns.size && columns.has(String(item.status || '').toLowerCase());
    const byUpdate = updatedSinceMs !== null && Date.parse(item.updatedAt) >= updatedSinceMs;
    if (byColumn || byUpdate) selected.set(key(item), item);
  }

  const records = [];
  for (const [ref, item] of selected) {
    const history = await fetchIssueHistory(token, item, options.project);
    records.push(auditItem({ ref, ...history }, window));
  }

  if (options.format === 'json') {
    process.stdout.write(`${JSON.stringify({ window, summary: summarizeAudit(records), records }, null, 2)}\n`);
  } else {
    process.stdout.write(renderAuditMarkdown(records, window));
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((error) => {
    process.stderr.write(`${error.message || error}\n`);
    process.exitCode = 1;
  });
}
