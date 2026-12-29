import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';

const models = JSON.parse(fs.readFileSync('config/ecosystem.config.json', 'utf8')).paperclip.agent_models;

test('marketing runs on free OpenCode without paid Claude (CON-1758)', () => {
  const m = models.marketing_free;
  assert.deepEqual([...m.roles].sort(), ['cmo', 'marketing-analyst', 'marketing-assistant', 'marketing-manager']);
  assert.equal(m.adapterType, 'opencode_local');
  assert.match(m.model, /-free$/);
  assert.match(m.allowed_fallbacks, /Proibido qualquer modelo Claude pago/);
  assert.equal(models.free_tier, undefined, 'free_tier with claude-haiku last fallback is gone');
});

test('technology runs Claude only, without fallback (CON-1758)', () => {
  for (const role of ['developer', 'cto', 'devops', 'security', 'manager', 'design-ux', 'qa', 'technical-documenter']) {
    assert.ok(models.no_fallback_roles.includes(role), role);
  }
  assert.equal(models.default.adapterType, 'claude_local');
  assert.ok(!models.no_fallback_roles.includes('sysadmin'));
});

test('sysadmin is the only full-redundancy role (CON-1758)', () => {
  assert.deepEqual(models.full_redundancy.roles, ['sysadmin']);
  assert.match(models.full_redundancy.missing_rule, /nomeia qual e por que/);
  for (const role of models.marketing_free.roles) assert.ok(!models.no_fallback_roles.includes(role), role);
});
