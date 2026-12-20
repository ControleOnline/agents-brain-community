import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// agents-brain-community#539: one execution task per issue; failures and new
// stages reopen the same task, never a follow-up or duplicate.
const read = (p) => readFileSync(p, 'utf8');
const handoff = read('agents/skills/controleonline/shared-operations-agent-handoff-governance/SKILL.md');
const ops = read('agents/skills/controleonline/by-role-cto-paperclip-operations/SKILL.md');
const direct = read('agents/skills/controleonline/shared-operations-paperclip-direct-execution/SKILL.md');
const cto = read('agents/roles/cto/agent.md');

test('shared skill states the canonical one-task-per-issue rule', () => {
  const section = handoff.split('## Uma task por issue (agents-brain-community#539)')[1];
  assert.ok(section, 'missing section');
  const body = section.split('\n## ')[0];
  for (const needle of ['Vinculo unico', 'constraint', 'Reabrir, nunca duplicar',
    'follow-up', 'Uma execucao por task por vez', 'Duplicada ativa e defeito de governanca',
    'preservando o\n   historico', 'fork do orquestrador']) {
    assert.ok(body.includes(needle), `missing ${JSON.stringify(needle)}`);
  }
});

test('CTO autonomy checklist has the one-task-per-issue item', () => {
  const checklist = ops.split('## Autonomia: checklist de governanca do orquestrador')[1];
  assert.match(checklist, /\*\*7\. Uma task por issue\*\* \(agents-brain-community#539/);
  assert.match(checklist, /nenhuma issue do GitHub com mais de uma task nao cancelada/);
  assert.match(checklist, /#278/);
});

test('orchestrator mapping and CTO role point to the rule', () => {
  assert.match(direct, /\*\*Uma task por issue\*\* \(agents-brain-community#539\)/);
  assert.match(cto, /\*\*Uma task por issue\*\* \(agents-brain-community#539\)/);
});
