import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';

const read = (path) => fs.readFileSync(path, 'utf8');

test('marketing hierarchy CEO -> CMO -> Gerente -> Analista, outside the CTO chain (#356)', () => {
  assert.equal(fs.existsSync('agents/roles/marketing'), false, 'marketing role became marketing-analyst');
  const chain = 'CEO → CMO → Gerente de Marketing → Analista de Marketing';
  const expected = {
    cmo: /Reporta ao CEO/,
    'marketing-manager': /Reporta ao CMO/,
    'marketing-analyst': /Reporta ao Gerente de Marketing/,
  };
  for (const [name, reports] of Object.entries(expected)) {
    const source = read(`agents/roles/${name}/agent.md`).replace(/\*\*/g, '');
    assert.match(source, new RegExp(chain), name);
    assert.match(source, reports, name);
    assert.match(source, /nao fica abaixo\s+de TI\/CTO/, name);
    assert.match(source, new RegExp(`agent:${name}`), name);
  }
  const gov = read('agents/skills/controleonline/shared-operations-task-governance/SKILL.md');
  assert.match(gov, /└── CMO ── Gerente de Marketing ── Analista de Marketing/);
  assert.match(gov, /CMO para task da cadeia de\s+Marketing/);
  assert.match(read('agents/roles/ceo/agent.md'), /`CMO`: marca e marketing/);
});
