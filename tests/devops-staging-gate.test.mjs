import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

function stagingGateRule(text) {
  const match = text.match(/### Gate de homologacao — regra unica \(agents-brain-community#316\)\n[\s\S]*?(?=\n#{1,3} |\n[A-Z`][^\n]*\n\n|$)/);
  assert.ok(match, 'regra unica do gate de homologacao ausente');
  return match[0].trim();
}

test('devops agent and github-flow skill state the same staging gate rule (#316)', () => {
  const devops = stagingGateRule(read('agents/roles/devops/agent.md'));
  const flow = stagingGateRule(read('agents/skills/controleonline/shared-github-github-flow/SKILL.md'));
  assert.equal(devops, flow);
  assert.match(devops, /`agent:qa:accepted` \+\n?\s*`agent:security:accepted` \+ `agent:design-ux:accepted`/);
  assert.match(devops, /#632/);
  assert.match(devops, /agent:design-ux:prototype-accepted/);
});

test('github-flow CI complement points to the single staging gate rule', () => {
  const ci = read('agents/skills/controleonline/shared-github-github-flow-ci/SKILL.md');
  assert.match(ci, /Gate de homologacao — regra unica \(agents-brain-community#316\)/);
});

test('staging promotion script enforces the QA + Security pair by default', () => {
  const script = read('workers/automate/scripts/cto-staging-promotion.mjs');
  assert.match(script, /DEFAULT_QA_APPROVED_LABEL = 'agent:qa:accepted'/);
  assert.match(script, /DEFAULT_SECURITY_APPROVED_LABEL = 'agent:security:accepted'/);
  assert.match(script, /DEFAULT_DESIGN_APPROVED_LABEL = 'agent:design-ux:accepted'/);
  assert.match(script, /agent:design-ux:design-nao-aplicavel/);
});
