import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

test('pipeline wait is dispatched, monitored and the run exits (#651)', () => {
  const routing = fs.readFileSync('agents/skills/controleonline/shared-github-label-routing/SKILL.md', 'utf8');
  assert.match(routing, /## Espera de pipeline: disparar, agendar monitor e sair \(agents-brain-community#651\)/);
  assert.match(routing, /executionPolicy\.monitor/);
  assert.match(routing, /\*\*encerre a rodada\*\*/);
  assert.match(routing, /`gh run watch`/);
  assert.match(routing, /não são espera\s+externa/);
  const devops = fs.readFileSync('agents/roles/devops/agent.md', 'utf8');
  assert.match(devops, /Espera de pipeline nao roda dentro da rodada \(agents-brain-community#651\)/);
  const readme = fs.readFileSync('agents/skills/controleonline/by-role-devops-README/SKILL.md', 'utf8');
  assert.match(readme, /issue_monitor_due/);
});
