import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// agents-brain-community#512: a rodada de 3h le tudo e relata zeros explicitos.
const manager = readFileSync('agents/roles/manager/agent.md', 'utf8');
const ops = readFileSync('agents/skills/controleonline/by-role-cto-paperclip-operations/SKILL.md', 'utf8');
const section = manager.split('## Modo agendado')[1].split('## Procedimento de fechamento')[0];

test('3h round reads the whole board, project/issues and interval runs', () => {
  for (const needle of ['pagine ate o fim', 'GitHub Project #1', 'Runs do intervalo',
    'dono da task no orquestrador x label de estagio', 'Approvals e decisions',
    'ultimo job de cada plugin', 'agents-brain-community#512']) {
    assert.ok(section.includes(needle), `missing ${needle}`);
  }
});

test('detectors cover the known stalls, including dead routine assignee and sync errors', () => {
  for (const needle of ['sem run ativo', 'Dono diferente da label', 'runs vazios',
    'assignee `terminated`', 'agent_not_invokable', 'errors > 0',
    'agents-brain-community#510']) {
    assert.ok(section.includes(needle) || ops.includes(needle), `missing ${needle}`);
  }
  assert.match(section, /Health `ready` \*\*nao\*\* prova sincronia/);
});

test('report requires every metric with explicit zeros; unavailable is not zero', () => {
  for (const needle of ['zeros explicitos', 'metrica omitida e defeito',
    'Fonte indisponivel nao e zero', 'in_progress_sem_run=N',
    'dono_diferente_da_label=N', 'sync_com_erros=N', 'Fontes indisponiveis: 0']) {
    assert.ok(section.includes(needle), `missing ${needle}`);
  }
});

test('safe self-correction is bounded: human columns untouchable, no deploy/agent creation', () => {
  assert.match(section, /nunca\ntoca.*Backlog.*Blocked.*In Review/);
  for (const needle of ['nao faz deploy', 'nao cria nem apaga', 'com readback',
    'Nunca pausar agente', 'sem duplicar']) {
    assert.ok(section.includes(needle), `missing ${needle}`);
  }
});

test('cto ops skill: health is not flow and routines must have a live assignee', () => {
  assert.match(ops, /Health pronto nao prova fluxo/);
  assert.match(ops, /Rotinas vivas e rodada de 3 h completa \(agents-brain-community#512\)/);
  assert.match(manager, /403 board_access_required/);
  assert.match(manager, /plugin_job_runs/);
});
