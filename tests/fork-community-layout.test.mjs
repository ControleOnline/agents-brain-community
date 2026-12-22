import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

test('community forks reuse upstream layout and modules (#564)', () => {
  const s = fs.readFileSync('agents/skills/controleonline/shared-operations-module-system/SKILL.md', 'utf8');
  assert.match(s, /Fork do community nao e projeto paralelo/);
  for (const m of ['ui-login', 'ui-common', 'ui-layout', 'ui-default', '`common`', '`people`', '`users`', 'multi-tenancy']) {
    assert.ok(s.includes(m), m);
  }
  assert.match(s, /Proibido kit visual proprio/);
  assert.match(s, /Proibido entidade paralela/);
  assert.match(s, /acompanha o upstream por grupo de tasks, com prova/);
});
