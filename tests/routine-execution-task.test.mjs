import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// agents-brain-community#737: the hourly routine task covers one round only.
// The orchestrator coalesces only into a task with a live run, so a routine
// task left in_progress with its own monitor spawns duplicate rounds.
const rc = readFileSync('agents/skills/controleonline/shared-github-release-candidate/SKILL.md', 'utf8');
const devops = readFileSync('agents/roles/devops/agent.md', 'utf8');

test('routine task ends done in the same run, never with a monitor', () => {
  assert.match(rc, /\*\*Task de rotina agendada \(agents-brain-community#737\)\.\*\*/);
  assert.match(rc, /passe a task para `done` na mesma execucao/);
  assert.match(rc, /nem agende monitor nela/);
  assert.match(rc, /copia antiga/);
  assert.match(devops, /secao \*\*Task de rotina agendada\*\* de `shared-github-release-candidate`/);
});

test('hourly trigger is the routine, not a self-scheduled 60 min monitor', () => {
  assert.doesNotMatch(devops, /Agende o monitor da propria task para no maximo 60 min/);
  assert.doesNotMatch(rc, /agenda o monitor da propria task para \*\*no maximo 60 min\*\*/);
  assert.match(rc, /O gatilho e a rotina horaria do orquestrador/);
});

test('board read filters the release columns instead of listing every item', () => {
  assert.match(rc, /query:"status:\\"In Review\\",Deploy"/);
  assert.match(rc, /<OWNER>/);
  assert.match(rc, /<PROJECT_NUMBER>/);
  assert.match(rc, /totalCount/);
});
