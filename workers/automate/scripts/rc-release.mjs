#!/usr/bin/env node
/**
 * Deterministic RC freeze and publication (agents-brain-community#377).
 *
 * The DevOps agent decides; this script executes the mechanical part of the
 * release rite and prints a short JSON summary, so a release costs a few tool
 * calls instead of dozens of turns:
 *
 *   freeze  : branch de RC from the remote production branch + cherry-pick -x of
 *             only the task commits + `.release/rc-manifest.json` (frozen) +
 *             push + PR to the production branch.
 *   publish : the PR's checks are green → merge commit (never squash) →
 *             annotated tag vX.Y.Z → GitHub release.
 *
 * Dry-run is the default; `--apply` writes. It never promotes the integration
 * branch: task commits are taken from the task branch's own first-parent line,
 * and every picked commit must reference the task (`#N`), otherwise it fails
 * closed. Single repository only (no gitlinks); aggregators with submodules
 * follow the manual rite in `shared-github-release-candidate`.
 *
 * A task whose commits change the database enters the RC only with
 * agent:dba:accepted on its issue (agents-brain-community#717). The commits are
 * read here, so a missing label does not hide the change. `--issue-repo` names
 * the repository of the issues when it is not the one being released.
 *
 * Usage:
 *   node workers/automate/scripts/rc-release.mjs freeze  --dir <clone> --repo OWNER/REPO --tasks 320,346 [--issue-repo OWNER/REPO] [--version X.Y.Z] [--apply]
 *   node workers/automate/scripts/rc-release.mjs publish --dir <clone> --repo OWNER/REPO --pr N [--apply]
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { databaseFilesOfDiff, missingDatabaseGate } from '../flow/database-review.mjs';

export const MAX_TASKS = 5;

/** Next stable version: patch bump of the highest vX.Y.Z tag (or the explicit one). */
export function nextVersion(tags, explicit) {
  if (explicit) {
    if (!/^\d+\.\d+\.\d+$/.test(explicit)) throw new Error(`invalid version: ${explicit}`);
    return explicit;
  }
  const versions = tags
    .map((tag) => /^v(\d+)\.(\d+)\.(\d+)$/.exec(tag.trim()))
    .filter(Boolean)
    .map((m) => m.slice(1).map(Number))
    .sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]);
  if (!versions.length) return '0.1.0';
  const [major, minor, patch] = versions.at(-1);
  return `${major}.${minor}.${patch + 1}`;
}

/** Next rc number for a version, given the remote branch names. */
export function nextRc(version, branches) {
  const prefix = `rc/${version}-rc.`;
  const used = branches.filter((b) => b.startsWith(prefix)).map((b) => Number(b.slice(prefix.length))).filter(Number.isInteger);
  return used.length ? Math.max(...used) + 1 : 1;
}

export function parseTasks(value) {
  const tasks = [...new Set(String(value || '').split(',').map((t) => Number(t.trim())).filter((n) => Number.isInteger(n) && n > 0))];
  if (tasks.length < 1 || tasks.length > MAX_TASKS) throw new Error(`an RC holds 1..${MAX_TASKS} tasks, got ${tasks.length}`);
  return tasks;
}

/**
 * Commits of one task to cherry-pick. `log` is `git log --first-parent --no-merges
 * --format=%H%x09%s%x09%b` output (newest first) of prod..task-N; `alreadyInProd`
 * holds SHAs whose patch is already in production (`git cherry` "-").
 * Fails closed on a commit that does not reference the task.
 */
export function selectTaskCommits(task, log, alreadyInProd = new Set()) {
  const ref = new RegExp(`#${task}(?!\\d)`);
  const picked = [];
  const foreign = [];
  for (const line of log.split('\n').filter(Boolean).reverse()) {
    const [sha, ...rest] = line.split('\t');
    if (alreadyInProd.has(sha)) continue;
    if (ref.test(rest.join(' '))) picked.push(sha);
    else foreign.push(`${sha.slice(0, 8)} ${rest[0] || ''}`.trim());
  }
  if (foreign.length) {
    throw new Error(`task-${task} carries commits that do not reference #${task} (integration branch content?): ${foreign.join('; ')}`);
  }
  return picked;
}

export function buildManifest({ version, rc, baseMaster, baseTag, tasks, repo, headSha, picks }) {
  return {
    version,
    rc,
    branch: `rc/${version}-rc.${rc}`,
    baseMaster,
    ...(baseTag ? { baseTag } : {}),
    tasks,
    taskRepository: repo,
    frozen: true,
    repositories: { [repo]: headSha },
    composition: Object.fromEntries(Object.entries(picks).map(([task, shas]) => [`task-${task}`, shas])),
  };
}

export function parseArgs(argv) {
  const [command, ...rest] = argv;
  const opts = { command, apply: false, prod: 'master' };
  for (let i = 0; i < rest.length; i += 1) {
    const arg = rest[i];
    const value = () => rest[++i];
    if (arg === '--dir') opts.dir = value();
    else if (arg === '--repo') opts.repo = value();
    else if (arg === '--tasks') opts.tasks = parseTasks(value());
    else if (arg === '--issue-repo') opts.issueRepo = value();
    else if (arg === '--version') opts.version = value();
    else if (arg === '--pr') opts.pr = Number(value());
    else if (arg === '--prod') opts.prod = value();
    else if (arg === '--apply') opts.apply = true;
    else throw new Error(`unknown argument: ${arg}`);
  }
  if (!['freeze', 'publish'].includes(command)) throw new Error('command must be freeze or publish');
  if (!opts.dir || !opts.repo) throw new Error('--dir and --repo are required');
  if (command === 'freeze' && !opts.tasks) throw new Error('--tasks is required');
  if (command === 'publish' && !opts.pr) throw new Error('--pr is required');
  return opts;
}

const run = (cmd, args, cwd, input) => execFileSync(cmd, args, { cwd, encoding: 'utf8', input, stdio: ['pipe', 'pipe', 'pipe'] }).trim();

function freeze(opts) {
  const git = (...args) => run('git', args, opts.dir);
  if (git('status', '--porcelain')) throw new Error(`${opts.dir} has uncommitted changes`);
  git('fetch', '--quiet', '--tags', 'origin');
  const prod = `origin/${opts.prod}`;
  const baseMaster = git('rev-parse', prod);
  const tags = git('tag', '--list', 'v*').split('\n').filter(Boolean);
  const baseTag = git('describe', '--tags', '--abbrev=0', '--match', 'v*', prod);
  const version = nextVersion(tags, opts.version);
  const branches = git('ls-remote', '--heads', 'origin', `rc/${version}-rc.*`).split('\n').filter(Boolean).map((l) => l.split('refs/heads/')[1]);
  const rc = nextRc(version, branches);
  const branch = `rc/${version}-rc.${rc}`;

  const picks = {};
  for (const task of opts.tasks) {
    git('fetch', '--quiet', 'origin', `+refs/heads/task-${task}:refs/remotes/origin/task-${task}`);
    const log = git('log', '--first-parent', '--no-merges', '--format=%H%x09%s%x09%b', `${prod}..origin/task-${task}`).replace(/\n(?![0-9a-f]{40}\t)/g, ' ');
    const inProd = new Set(git('cherry', prod, `origin/task-${task}`).split('\n').filter((l) => l.startsWith('- ')).map((l) => l.slice(2)));
    picks[task] = selectTaskCommits(task, log, inProd);
    if (!picks[task].length) throw new Error(`task-${task} has no commit outside ${opts.prod}`);
  }
  const database = {};
  for (const task of opts.tasks) {
    const files = databaseFilesOfDiff(git('show', '--format=', ...picks[task]));
    if (!files.length) continue;
    database[task] = files;
    const issueRepo = opts.issueRepo ?? opts.repo;
    const labels = JSON.parse(run('gh', ['api', `repos/${issueRepo}/issues/${task}/labels?per_page=100`], opts.dir)).map((l) => l.name);
    const missing = missingDatabaseGate(labels, files);
    if (missing) throw new Error(`${issueRepo}#${task} changes the database (${files.join(', ')}) without ${missing}: hand it to the DBA with agent:dba`);
  }
  const plan = { command: 'freeze', branch, version, rc, baseMaster, baseTag, picks, database, apply: opts.apply };
  if (!opts.apply) return plan;

  git('checkout', '--quiet', '-B', branch, prod);
  for (const task of opts.tasks) {
    try {
      git('cherry-pick', '-x', ...picks[task]);
    } catch (error) {
      git('cherry-pick', '--abort');
      throw new Error(`cherry-pick of task-${task} conflicts with ${opts.prod}: recreate the task branch from ${opts.prod} (${error.message.split('\n')[0]})`);
    }
  }
  const headSha = git('rev-parse', 'HEAD');
  const manifest = buildManifest({ version, rc, baseMaster, baseTag, tasks: opts.tasks, repo: opts.repo, headSha, picks });
  fs.mkdirSync(path.join(opts.dir, '.release'), { recursive: true });
  fs.writeFileSync(path.join(opts.dir, '.release/rc-manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`);
  const refs = opts.tasks.map((t) => `#${t}`).join(', ');
  git('add', '.release/rc-manifest.json');
  git('commit', '--quiet', '-m', `release: ${branch} manifest (${refs})`);
  git('push', '--quiet', 'origin', branch);
  const body = `RC congelada: \`${prod}\` (${baseMaster.slice(0, 7)}) + cherry-pick -x somente dos commits das tasks ${refs} + \`.release/rc-manifest.json\`.\n\nGerada por \`workers/automate/scripts/rc-release.mjs\` (agents-brain-community#377).`;
  const pr = JSON.parse(run('gh', ['api', `repos/${opts.repo}/pulls`, '-f', `title=release: ${branch} (${refs})`, '-f', `head=${branch}`, '-f', `base=${opts.prod}`, '-F', 'body=@-'], opts.dir, body));
  return { ...plan, headSha, pr: pr.number, url: pr.html_url };
}

function publish(opts) {
  const api = (...args) => JSON.parse(run('gh', ['api', ...args], opts.dir) || 'null');
  const pr = api(`repos/${opts.repo}/pulls/${opts.pr}`);
  if (pr.state !== 'open' || pr.base.ref !== opts.prod || !/^rc\/\d+\.\d+\.\d+-rc\.\d+$/.test(pr.head.ref)) {
    throw new Error(`PR #${opts.pr} must be an open rc/X.Y.Z-rc.N → ${opts.prod} PR`);
  }
  const manifest = JSON.parse(Buffer.from(api(`repos/${opts.repo}/contents/.release/rc-manifest.json?ref=${pr.head.sha}`).content, 'base64').toString('utf8'));
  if (!manifest.frozen || manifest.branch !== pr.head.ref) throw new Error('manifest is not frozen or does not match the RC branch');
  const checks = api(`repos/${opts.repo}/commits/${pr.head.sha}/check-runs?per_page=100`).check_runs;
  const pending = checks.filter((c) => c.status !== 'completed').map((c) => c.name);
  const failed = checks.filter((c) => c.status === 'completed' && !['success', 'neutral', 'skipped'].includes(c.conclusion)).map((c) => c.name);
  const plan = { command: 'publish', pr: opts.pr, branch: pr.head.ref, tag: `v${manifest.version}`, tasks: manifest.tasks, pending, failed, apply: opts.apply };
  if (pending.length || failed.length) return { ...plan, ok: false };
  if (!opts.apply) return { ...plan, ok: true };

  const merged = api('-X', 'PUT', `repos/${opts.repo}/pulls/${opts.pr}/merge`, '-f', 'merge_method=merge', '-f', `commit_title=Merge pull request #${opts.pr} from ${opts.repo.split('/')[0]}/${pr.head.ref}`);
  const git = (...args) => run('git', args, opts.dir);
  git('fetch', '--quiet', 'origin', opts.prod);
  const refs = manifest.tasks.map((t) => `#${t}`).join(', ');
  git('tag', '-a', plan.tag, merged.sha, '-m', `${plan.tag}: ${refs}\n\nRC ${pr.head.ref} (PR #${opts.pr}).`);
  git('push', '--quiet', 'origin', plan.tag);
  const release = api(`repos/${opts.repo}/releases`, '-f', `tag_name=${plan.tag}`, '-f', `name=${plan.tag}`, '-f', `body=RC \`${pr.head.ref}\` (PR #${opts.pr}): ${refs}.`, '-f', 'make_latest=true');
  return { ...plan, ok: true, mergeSha: merged.sha, release: release.html_url };
}

export function main(argv = process.argv.slice(2)) {
  const opts = parseArgs(argv);
  const result = opts.command === 'freeze' ? freeze(opts) : publish(opts);
  console.log(JSON.stringify(result));
  return result.ok === false ? 1 : 0;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  try {
    process.exitCode = main();
  } catch (error) {
    console.log(JSON.stringify({ ok: false, error: error.message }));
    process.exitCode = 2;
  }
}
