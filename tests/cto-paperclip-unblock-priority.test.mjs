import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const cto = fs.readFileSync('agents/roles/cto/agent.md', 'utf8');
const ctoSkill = fs.readFileSync('agents/skills/controleonline/by-role-cto-README/SKILL.md', 'utf8');
const paperclipSkill = fs.readFileSync(
  'agents/skills/controleonline/by-role-cto-paperclip-operations/SKILL.md',
  'utf8'
);

test('CTO unblocks the board in every round, after production and governance', () => {
  assert.match(cto, /SysAdmin corrigindo servidor em producao[\s\S]*inbox de pendências bloqueadas[\s\S]*readback/i);
  assert.match(ctoSkill, /Função número 1[\s\S]*readback/i);
  assert.match(paperclipSkill, /\/<company_prefix>\/inbox\/blocked/);
  assert.match(paperclipSkill, /naming\.orchestrator\.company_prefix/);
  assert.match(paperclipSkill, /readback/i);
});

test('blocked-inbox automation keeps safety boundaries explicit', () => {
  assert.match(ctoSkill, /não autoriza limpar dependências/i);
  assert.match(ctoSkill, /matar execução\s+viva/i);
  assert.match(paperclipSkill, /nunca empurrar a fila a mao/i);
});
