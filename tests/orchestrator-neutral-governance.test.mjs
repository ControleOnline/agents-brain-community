import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

// agents-brain-community#274: governance text stays orchestrator-neutral.
// Only the orchestrator-specific skills may name the orchestrator in prose;
// elsewhere "paperclip" is allowed only as a stable identifier (skill path,
// config key, sync script, wrapper target), never as running text.
const root = new URL('..', import.meta.url).pathname;
const ORCHESTRATOR_SKILLS = [
  'agents/skills/controleonline/shared-operations-paperclip-direct-execution/',
  'agents/skills/controleonline/by-role-cto-paperclip-operations/',
];
const IDENTIFIERS = [
  /agents\/skills\/controleonline\/shared-operations-paperclip-direct-execution\/SKILL\.md/g,
  /agents\/skills\/controleonline\/by-role-cto-paperclip-operations\/SKILL\.md/g,
  /`paperclip\.[a-z_.]+`/g,
  /workers\/scripts\/sync-paperclip-agents\.mjs/g,
  /target: github-paperclip/g,
];

function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    return statSync(full).isDirectory() ? walk(full) : [full];
  });
}

test('orchestrator name appears only in orchestrator-specific skills', () => {
  const files = [
    ...walk(join(root, 'agents')).filter((f) => f.endsWith('.md')),
    join(root, 'AGENTS.md'),
    join(root, 'README.md'),
  ];
  const offenders = [];
  for (const file of files) {
    const rel = relative(root, file);
    if (ORCHESTRATOR_SKILLS.some((prefix) => rel.startsWith(prefix))) continue;
    readFileSync(file, 'utf8').split('\n').forEach((line, i) => {
      const stripped = IDENTIFIERS.reduce((acc, re) => acc.replace(re, ''), line);
      if (/paperclip/i.test(stripped)) offenders.push(`${rel}:${i + 1}: ${line.trim()}`);
    });
  }
  assert.deepEqual(offenders, [], `Use neutral terms (orquestrador) outside the orchestrator skills:\n${offenders.join('\n')}`);
});
