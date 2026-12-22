import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

test('external wait goes to blocked in the orchestrator and Blocked on the board (#591)', () => {
  const routing = fs.readFileSync('agents/skills/controleonline/shared-github-label-routing/SKILL.md', 'utf8');
  assert.match(routing, /## Espera externa = impedimento/);
  assert.match(routing, /`blocked` no orquestrador/);
  assert.match(routing, /plugin leva o\s+card para a coluna \*\*`Blocked`\*\*/);
  assert.match(routing, /não ocupa vaga da fila/);
  for (const role of ['developer', 'devops', 'cto', 'qa', 'security', 'design-ux']) {
    assert.match(fs.readFileSync(`agents/roles/${role}/agent.md`, 'utf8'), /Espera externa = impedimento \(agents-brain-community#591\)/, role);
  }
});
