import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { COMPLETE_DELIVERY_TAGS, DESIGN_NOT_APPLICABLE_TAG, LEGACY_DESIGN_NOT_APPLICABLE_TAG, classifyDelivery, notApplicableDeliverySearchQuery } from '../workers/automate/project/complete-delivery.mjs';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const NON_DESIGN = ['agent:developer:done', 'agent:qa:accepted', 'agent:security:accepted', 'agent:devops:done'];

test('not-applicable stands in for both Design/UX tags of a task without UI (#520)', () => {
  assert.deepEqual(classifyDelivery([DESIGN_NOT_APPLICABLE_TAG, LEGACY_DESIGN_NOT_APPLICABLE_TAG, ...NON_DESIGN]), { complete: true, missing: [] });
});

test('not-applicable never stands in for the other four gates (#520)', () => {
  assert.deepEqual(classifyDelivery([DESIGN_NOT_APPLICABLE_TAG]).missing, NON_DESIGN);
  assert.deepEqual(classifyDelivery([DESIGN_NOT_APPLICABLE_TAG, LEGACY_DESIGN_NOT_APPLICABLE_TAG, 'agent:developer:done', 'agent:qa:accepted']).missing, ['agent:security:accepted', 'agent:devops:done']);
});

test('a rejected prototype cancels the waiver (#520)', () => {
  const result = classifyDelivery([DESIGN_NOT_APPLICABLE_TAG, LEGACY_DESIGN_NOT_APPLICABLE_TAG, 'agent:design-ux:prototype-rejected', ...NON_DESIGN]);
  assert.deepEqual(result.missing, ['agent:design-ux:prototype-accepted', 'agent:design-ux:accepted']);
});

test('UI task still needs the six tags (#520)', () => {
  assert.equal(classifyDelivery(NON_DESIGN).complete, false);
  assert.equal(classifyDelivery([...COMPLETE_DELIVERY_TAGS]).complete, true);
});

test('search query for no-UI tasks', () => {
  const q = notApplicableDeliverySearchQuery();
  assert.ok(q.includes(`label:"${DESIGN_NOT_APPLICABLE_TAG}"`));
  for (const tag of NON_DESIGN) assert.ok(q.includes(`label:"${tag}"`), tag);
  assert.ok(!q.includes('prototype-accepted'));
});

test('docs carry the not-applicable rule (#520)', () => {
  const routing = read('agents/skills/controleonline/shared-github-label-routing/SKILL.md');
  assert.match(routing, /## Task sem UI — `agent:design-ux:design-nao-aplicavel` \(agents-brain-community#520\)/);
  assert.match(routing, /amb[ií]guo\*{0,2} exige UI/i);
  assert.ok(routing.includes(notApplicableDeliverySearchQuery()));
  for (const path of ['AGENTS.md', 'agents/roles/design-ux/agent.md', 'agents/roles/developer/agent.md', 'agents/roles/devops/agent.md']) {
    assert.match(read(path), /agent:design-ux:design-nao-aplicavel/, path);
  }
});

test("rename #522 legacy still waives", () => { assert.equal(DESIGN_NOT_APPLICABLE_TAG, "agent:design-ux:design-nao-aplicavel"); assert.equal(classifyDelivery([LEGACY_DESIGN_NOT_APPLICABLE_TAG, ...NON_DESIGN]).complete, true); });
