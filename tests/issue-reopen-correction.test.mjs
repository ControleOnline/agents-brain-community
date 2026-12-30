import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const baseline = readFileSync(
  new URL('../agents/skills/controleonline/shared-operations-agent-execution-baseline/SKILL.md', import.meta.url),
  'utf8',
);

test('correction requests reopen the original issue instead of creating a new one', () => {
  assert.match(baseline, /Pedido de correcao sobre algo ja entregue/);
  assert.match(baseline, /reabra a issue original/);
  assert.match(baseline, /Nunca abra\s+issue nova para correcao/);
});

test('dedup rule covers orchestrator tasks and consolidation of duplicates', () => {
  assert.match(baseline, /Vale tambem para task do orquestrador/);
  assert.match(baseline, /Consolidacao:/);
});
