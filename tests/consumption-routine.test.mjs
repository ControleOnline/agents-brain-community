import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// agents-brain-community#420: 3 h round measures machine and token consumption.
const skill = readFileSync('agents/skills/controleonline/by-role-cto-paperclip-operations/SKILL.md', 'utf8');
const manager = readFileSync('agents/roles/manager/agent.md', 'utf8');
const config = JSON.parse(readFileSync('config/ecosystem.config.json', 'utf8'));

test('ops skill documents the consumption routine with sources and triggers', () => {
  assert.match(skill, /## Rotina de consumo: maquina e tokens/);
  for (const needle of ['vmstat', 'VmRSS', 'journalctl', 'df -h', 'heartbeat-runs', 'costs/by-agent', 'cachedInputTokens']) {
    assert.ok(skill.includes(needle), `missing ${needle}`);
  }
  assert.match(skill, /comente nela/);
});

test('consumption limits live in config, referenced by the skill', () => {
  const c = config.paperclip.efficiency.consumption;
  for (const key of ['max_swap_mb', 'max_iowait_percent', 'max_idle_alloc_mb_per_s', 'min_free_disk_percent', 'task_token_median_multiplier', 'max_repeated_errors_per_day', 'idle_board_hours']) {
    assert.equal(typeof c[key], 'number', key);
    assert.ok(skill.includes(key), `skill does not reference ${key}`);
  }
});

test('scheduled manager round applies the consumption routine', () => {
  assert.match(manager, /Rotina de consumo/);
});
