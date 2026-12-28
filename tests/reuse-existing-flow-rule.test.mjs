import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

const quality = read('agents/skills/controleonline/shared-quality-code-quality/SKILL.md');
const qaRole = read('agents/roles/qa/agent.md');
const qaReadme = read('agents/skills/controleonline/by-role-qa-README/SKILL.md');
const checklist = read('agents/skills/controleonline/shared-quality-review-checklists/SKILL.md');
const qaBase = read('workers/automation/qa/base.md');
const developer = read('agents/skills/controleonline/by-role-developer-README/SKILL.md');

test('quality skill forbids parallel flows and requires REUSE_CHECK (#659)', () => {
  assert.match(quality, /## Fluxo existente: reaproveitar, nunca criar caminho paralelo/);
  assert.match(quality, /REUSE_CHECK: capacidade=/);
  assert.match(quality, /nao so no diff/);
  assert.match(quality, /ordem expressa\s+do dono/);
  assert.match(quality, /sessao\s+do CTO/);
  assert.match(quality, /criar um \*\*fluxo paralelo\*\*/);
  assert.doesNotMatch(checklist, /reaproveitados quando possivel/);
});

test('QA must search outside the diff and record QA_REUSE_CHECK (#659)', () => {
  assert.match(qaRole, /7\. \*\*Reaproveitar o fluxo existente \(obrigatorio/);
  assert.match(qaRole, /QA_REUSE_CHECK: capacidade=/);
  assert.match(qaRole, /Diff limpo nao prova reuso/);
  assert.match(qaReadme, /### Fluxo existente \(obrigatorio em toda entrega/);
  assert.match(checklist, /\*\*fluxo existente \(obrigatorio, #659\):\*\*/);
  assert.match(qaBase, /fora do diff/);
});

test('Developer records REUSE_CHECK before coding (#659)', () => {
  assert.match(developer, /### Reaproveitar o fluxo existente antes de codar/);
  assert.match(developer, /REUSE_CHECK:/);
});
