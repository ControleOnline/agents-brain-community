import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// agents-brain-community#533: board moving = GitHub Ready -> In Review;
// owner reports never use internal orchestrator metrics as proof.
const config = JSON.parse(readFileSync('config/ecosystem.config.json', 'utf8'));
const contract = readFileSync('agents/skills/controleonline/shared-operations-delivery-proof-contract/SKILL.md', 'utf8');
const manager = readFileSync('agents/roles/manager/agent.md', 'utf8');
const cto = readFileSync('agents/roles/cto/agent.md', 'utf8');

test('config defines board_progress with GitHub columns and In Review arrival', () => {
  const bp = config.paperclip.board_progress;
  assert.ok(bp, 'missing paperclip.board_progress');
  assert.deepEqual(bp.report_columns, ['Ready', 'Working', 'In Review', 'Deploy']);
  assert.equal(bp.arrival_column, 'In Review');
  assert.equal(bp.no_arrival_is_stalled, true);
  assert.equal(bp.internal_metrics_as_proof, false);
  assert.ok(Number.isInteger(bp.stalled_full_gate_hours) && bp.stalled_full_gate_hours > 0);
});

test('delivery contract states the canonical rule', () => {
  assert.match(contract, /Board andando = GitHub `Ready` → `In Review` \(agents-brain-community#533\)/);
  assert.match(contract, /Métrica interna não prova nada/);
  assert.match(contract, /Sem chegada em `In Review` = board parado/);
  assert.match(contract, /Gate completo parado em `Working`/);
  assert.match(contract, /stalled_full_gate_hours/);
});

test('manager report leads with GitHub proof and keeps internal metrics as diagnosis', () => {
  const report = manager.split('### 4. Relatorio obrigatorio')[1].split('## Procedimento de fechamento')[0];
  const proof = report.indexOf('== Board GitHub (prova de fluxo) ==');
  const internal = report.indexOf('== Diagnostico interno (nao e prova de fluxo) ==');
  assert.ok(proof > 0 && internal > proof, 'GitHub proof must come before internal diagnosis');
  assert.ok(report.indexOf('Runs no intervalo') > internal, 'runs must stay in internal diagnosis');
  for (const needle of ['Chegaram em In Review', 'BOARD PARADO', 'Working->In Review=N',
    'board_parado=N', 'gate_completo_parado=N']) {
    assert.ok(report.includes(needle), `missing ${needle}`);
  }
  assert.match(manager, /Transicoes do Project no intervalo/);
  assert.match(manager, /10\. \*\*Board parado:\*\*/);
  assert.match(manager, /11\. \*\*Gate completo parado em `Working`:\*\*/);
});

test('cto reports to the owner only with GitHub flow', () => {
  assert.match(cto, /Board andando = GitHub `Ready` → `In Review`/);
  assert.match(cto, /nunca sao prova/);
});
