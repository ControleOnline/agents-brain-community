import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';

// The orchestrator plugins derive the board mapping from this file (paperclip#45).
const board = JSON.parse(fs.readFileSync('config/board.json', 'utf8'));
const SEMANTICS = ['backlog', 'queue', 'in_progress', 'review', 'deploy', 'blocked', 'done'];

test('board declares every column with a known semantics', () => {
  for (const column of board.columns) {
    assert.ok(column.name, 'column needs a name');
    assert.ok(SEMANTICS.includes(column.semantics), `${column.name}: unknown semantics ${column.semantics}`);
    assert.ok(Array.isArray(column.movedBy) && column.movedBy.length > 0, `${column.name}: movedBy`);
  }
});

test('Ready and Working are the delivery queue and Working is capped at 5', () => {
  const by = Object.fromEntries(board.columns.map((c) => [c.name, c]));
  assert.equal(by.Ready.semantics, 'queue');
  assert.equal(by.Working.semantics, 'in_progress');
  assert.equal(by.Working.limit, 5);
  assert.equal(by.Deploy.semantics, 'deploy');
  assert.equal(by.Backlog.semantics, 'backlog');
});

test('board admission follows the owner priority order', () => {
  assert.equal(board.repositories, 'owner');
  assert.equal(board.admission.maxOpenPerAgent, 1);
  assert.equal(board.admission.maxWorking, 5);
  assert.equal(board.admission.stageGate, 'priority');
  assert.equal(board.admission.dispatchOnPoll, true);
  assert.equal(board.admission.priority[0], 'bloco-atual');
  assert.ok(board.admission.priority.includes('p0'));
  assert.ok(board.admission.exclusiveAgent);
});

test('board limit matches the documented Working cap', () => {
  const config = JSON.parse(fs.readFileSync('config/ecosystem.config.json', 'utf8'));
  const limit = Number(config.runners?.defaults?.DEVELOPER_WORKING_LIMIT ?? 5);
  assert.equal(board.columns.find((c) => c.name === 'Working').limit, limit);
});
