import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { execSync } from 'node:child_process';

const SKILL = 'agents/skills/controleonline/shared-operations-token-economy/SKILL.md';

test('token economy skill states the nine rules (#476)', () => {
  const s = fs.readFileSync(SKILL, 'utf8');
  for (const re of [/Sessão nova e limpa por task/, /Estado em arquivo antes de trocar/, /Compactação periódica/,
    /Brief mínimo e autossuficiente/, /Modelo barato para trabalho mecânico/, /Espera longa não fica com agent acordado/, /gh pr checks --watch/,
    /Saída sempre resumida/, /Provou, parou/, /Orçamento de tokens por task/, /TOKEN_BUDGET_EXCEEDED/]) {
    assert.match(s, re);
  }
});

test('every agent reads it through the execution baseline, limits live in config', () => {
  const base = fs.readFileSync('agents/skills/controleonline/shared-operations-agent-execution-baseline/SKILL.md', 'utf8');
  assert.match(base, /shared-operations-token-economy\/SKILL\.md/);
  const eff = JSON.parse(fs.readFileSync('config/ecosystem.config.json', 'utf8')).paperclip.efficiency;
  assert.equal(typeof eff.task_token_budget, 'number');
  assert.equal(typeof eff.session_compact_tokens, 'number');
});

test('no role or skill tells agents to resume giant sessions or soak while awake', () => {
  const out = execSync("git grep -nEi 'soak|--continue' -- agents || true", { encoding: 'utf8' })
    .split('\n').filter((l) => l && !l.startsWith(SKILL));
  assert.deepEqual(out, []);
});
