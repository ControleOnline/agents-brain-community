#!/usr/bin/env node
/**
 * Read-only: classifica as issues abertas de um repo pelas seis tags de
 * entrega completa (agents-brain-community#318).
 *
 * Usage (or `npm run delivery-audit -- <options>`):
 *   node workers/automate/scripts/complete-delivery-audit.mjs --repo <OWNER>/agents-brain-community
 *   node workers/automate/scripts/complete-delivery-audit.mjs --repo <OWNER>/app-community --format json
 *
 * Never mutates GitHub. Uses the authenticated `gh` CLI.
 */
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { COMPLETE_DELIVERY_TAGS, classifyDelivery, completeDeliverySearchQuery } from '../project/complete-delivery.mjs';

export function parseArgs(argv) {
  const options = { repos: [], format: 'markdown', limit: 1000 };
  for (let index = 0; index < argv.length; index += 1) {
    const flag = argv[index];
    const value = argv[index + 1];
    if (value === undefined) throw new Error(`Missing value for ${flag}`);
    index += 1;
    if (flag === '--repo') options.repos.push(value);
    else if (flag === '--format') options.format = value;
    else if (flag === '--limit') options.limit = Number(value);
    else throw new Error(`Unknown option ${flag}`);
  }
  if (!options.repos.length) throw new Error('Informe ao menos um --repo owner/repo');
  return options;
}

export function auditIssues(repo, issues) {
  return issues.map((issue) => ({ repo, number: issue.number, title: issue.title, ...classifyDelivery(issue.labels) }));
}

export function renderMarkdown(rows) {
  const lines = [`Seis tags: ${COMPLETE_DELIVERY_TAGS.map((tag) => `\`${tag}\``).join(' + ')}`, ''];
  const complete = rows.filter((row) => row.complete);
  const incomplete = rows.filter((row) => !row.complete);
  lines.push(`## Completas (${complete.length}) — o CTO deve fechar`);
  for (const row of complete) lines.push(`- ${row.repo}#${row.number} ${row.title}`);
  lines.push('', `## Incompletas (${incomplete.length})`);
  for (const row of incomplete) lines.push(`- ${row.repo}#${row.number} ${row.title} — faltam: ${row.missing.join(', ')}`);
  return lines.join('\n');
}

function listOpenIssues(repo, limit) {
  const output = execFileSync('gh', ['issue', 'list', '--repo', repo, '--state', 'open', '--limit', String(limit), '--json', 'number,title,labels'], { encoding: 'utf8' });
  return JSON.parse(output);
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  const rows = options.repos.flatMap((repo) => auditIssues(repo, listOpenIssues(repo, options.limit)));
  if (options.format === 'json') {
    console.log(JSON.stringify({ tags: COMPLETE_DELIVERY_TAGS, searchQuery: completeDeliverySearchQuery(), issues: rows }, null, 2));
  } else {
    console.log(renderMarkdown(rows));
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  main().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
