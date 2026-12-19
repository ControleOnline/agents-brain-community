import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';

const design = fs.readFileSync('agents/roles/design-ux/agent.md', 'utf8').replace(/\s+/g, ' ');
const phase2 = design.slice(design.indexOf('## Fase 2'));

test('post-publication no-screen task closes the six tags without NEXT_ACTION (#518)', () => {
  assert.match(phase2, /Task sem tela\/fluxo publicada \(agents-brain-community#518\)/);
  assert.match(phase2, /repositorios de governanca/);
  assert.match(phase2, /\*\*nao\*\* registre `NEXT_ACTION`/);
  assert.match(phase2, /adicione `agent:design-ux:accepted` e, se faltar, `agent:design-ux:prototype-accepted`/);
});

test('phase 2 is detected by agent:developer:done and never reroutes to developer (#518)', () => {
  assert.match(phase2, /`agent:developer:done` esta na Fase 2/);
  assert.match(phase2, /nunca reaplique `agent:developer`/);
});
