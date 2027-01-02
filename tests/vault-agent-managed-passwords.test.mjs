import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const baseline = read('agents/skills/controleonline/shared-operations-agent-execution-baseline/SKILL.md');
const sysadmin = read('agents/roles/sysadmin/agent.md');

test('agents generate and manage passwords; the owner never creates or sees them (CON-1899)', () => {
  assert.match(baseline, /Agente gera e gerencia a senha, o dono nao cria nem precisa saber/);
  assert.match(baseline, /genuinamente\s+humano/);
  assert.match(baseline, /nem para o dono/);
});

test('vault is organized by company/project/type with permission checks before moving (CON-1899)', () => {
  assert.match(baseline, /Organizacao do cofre por empresa\/projeto\/tipo/);
  assert.match(baseline, /cliente nunca ve outra\s+empresa/);
  assert.match(sysadmin, /Subpastas por empresa\/projeto\/tipo \(CON-1899\)/);
  assert.match(sysadmin, /inventário antes\/depois/);
  assert.match(sysadmin, /nunca peça a senha dele/);
});

test('owner no longer types agent-generatable passwords into the vault (CON-1899)', () => {
  assert.doesNotMatch(sysadmin, /\(2\) o dono ou o cliente coloca a senha no item/);
});
