import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';

import {
  ALL_STAGE_LABELS,
  STAGE_LABELS,
  isStageLabel,
  stageLabelsOf,
  transitionLabels,
} from '../workers/automate/flow/label-routing.mjs';

// Manager closure: agents-mcp#369 (governance) and paperclip#162 (plugin wake). Supersedes #286.
const read = (path) => fs.readFileSync(path, 'utf8');
const routingSkill = read('agents/skills/controleonline/shared-github-label-routing/SKILL.md');
const managerRole = read('agents/roles/manager/agent.md');
const ctoRole = read('agents/roles/cto/agent.md');
const ctoSkill = read('agents/skills/controleonline/by-role-cto-README/SKILL.md');
const flowSync = read('workers/automate/scripts/agent-flow-sync.mjs');
const devopsRole = read('agents/roles/devops/agent.md');

test('the Manager is a stage label routed by the plugin, not part of the pre-publication pipeline', () => {
  assert.equal(STAGE_LABELS.manager, 'agent:manager');
  assert.ok(ALL_STAGE_LABELS.includes('agent:manager'));
  assert.equal(isStageLabel('agent:manager:finished'), false);
  assert.equal(isStageLabel('agent:manager:improvement-suggested'), false);
  assert.equal(isStageLabel('agent:cto:concluded'), false);
});

test('a documented task is a decision, not a route; the plugin wakes the Manager (#162)', () => {
  assert.deepEqual(transitionLabels(['agent:technical-documenter'], 'technical-documenter', 'done'), [
    'agent:technical-documenter:done',
  ]);
  assert.equal(transitionLabels(['agent:technical-documenter'], 'technical-documenter', 'accepted'), null);
});

test('Manager without relevant rework finishes: one decision label, no stage left', () => {
  assert.deepEqual(transitionLabels(['bug', 'agent:manager'], 'manager', 'finished'), ['bug', 'agent:manager:finished']);
  assert.deepEqual(
    transitionLabels(['agent:manager', 'agent:manager:improvement-suggested'], 'manager', 'finished'),
    ['agent:manager:finished'],
  );
});

test('Manager with rework writes the improvement suggestion and keeps the issue open', () => {
  assert.deepEqual(transitionLabels(['agent:manager'], 'manager', 'improvement-suggested'), [
    'agent:manager:improvement-suggested',
  ]);
  assert.equal(stageLabelsOf(transitionLabels(['agent:manager'], 'manager', 'improvement-suggested')).length, 0);
});

test('Manager never routes back to the Developer and only knows its two closure outcomes', () => {
  assert.equal(transitionLabels(['agent:manager'], 'manager', 'rejected'), null);
  assert.equal(transitionLabels(['agent:manager'], 'manager', 'done'), null);
  for (const labels of [['agent:manager'], ['agent:manager', 'agent:manager:improvement-suggested']]) {
    for (const outcome of ['finished', 'improvement-suggested']) {
      assert.equal(stageLabelsOf(transitionLabels(labels, 'manager', outcome)).length, 0, outcome);
    }
  }
});

test('new closure labels are created by flow-sync with the English pattern', () => {
  for (const label of [
    'agent:manager',
    'agent:manager:finished',
    'agent:manager:improvement-suggested',
    'agent:cto:concluded',
    'agent:devops:production',
  ]) {
    assert.ok(flowSync.includes(`'${label}':`), label);
  }
});

test('the routing skill documents the closure labels, the trigger and the monthly CTO routine', () => {
  assert.match(routingSkill, /## Fechamento \(Manager e rotina mensal do CTO\)/);
  assert.match(routingSkill, /`agent:devops:production`/);
  assert.match(routingSkill, /`agent:manager:finished`/);
  assert.match(routingSkill, /`agent:manager:improvement-suggested`/);
  assert.match(routingSkill, /`agent:cto:concluded`/);
  assert.match(routingSkill, /ControleOnline\/paperclip#162/);
  assert.match(routingSkill, /ControleOnline\/agents-mcp#369/);
});

test('the Manager role closes in English, keeps the issue open on rework and reads third-party skills as reference only', () => {
  assert.match(managerRole, /\*\*Summary:\*\*/);
  assert.match(managerRole, /\*\*Suggested improvement:\*\*/);
  assert.match(managerRole, /\*\*Nao instale nem execute codigo de terceiros/);
  assert.match(managerRole, /Nao fecha issue com retrabalho relevante sem o relatorio/);
  assert.match(managerRole, /Nao reatribui a task/);
});

test('the CTO runs a monthly routine but does not create Paperclip routines or review documentation daily', () => {
  assert.match(ctoSkill, /## Rotina mensal de fechamento \(sugestões do Manager\)/);
  assert.match(ctoSkill, /Quem cria a rotina no Paperclip é o dono/);
  assert.match(ctoSkill, /Troque `agent:manager:improvement-suggested` por `agent:cto:concluded`/);
  assert.match(ctoRole, /Prioridade 3 - Documentacao e fechamento pelo Manager/);
  assert.doesNotMatch(ctoRole, /aprova ou devolve com comentarios/i);
});

test('DevOps applies the production label that triggers the Manager closure', () => {
  assert.match(devopsRole, /agent:devops:production/);
});
