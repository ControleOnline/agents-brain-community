import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';

import {
  canonicalStageLabel,
  collapsePipelineStages,
  resolvePipelineStage,
  stageLabelsOf,
  transitionLabels,
} from '../workers/automate/flow/label-routing.mjs';

const skill = fs.readFileSync('agents/skills/controleonline/shared-github-label-routing/SKILL.md', 'utf8');

test('Developer delivery hands the task to QA by label and clears the previous round (#307)', () => {
  assert.deepEqual(transitionLabels(['bug', 'agent:developer'], 'developer', 'delivered'), ['bug', 'agent:qa']);
  assert.deepEqual(
    transitionLabels(['bug', 'agent:developer', 'agent:qa:accepted', 'agent:security:rejected'], 'developer', 'delivered'),
    ['bug', 'agent:qa'],
  );
});

test('QA and Security pass the task forward or back to the Developer', () => {
  assert.deepEqual(transitionLabels(['agent:qa'], 'qa', 'accepted'), ['agent:qa:accepted', 'agent:security']);
  assert.deepEqual(transitionLabels(['agent:qa', 'agent:qa:rejected'], 'qa', 'accepted'), ['agent:qa:accepted', 'agent:security']);
  assert.deepEqual(transitionLabels(['agent:qa'], 'qa', 'rejected'), ['agent:qa:rejected', 'agent:developer']);
  assert.deepEqual(
    transitionLabels(['agent:qa:accepted', 'agent:security'], 'security', 'accepted'),
    ['agent:qa:accepted', 'agent:security:accepted', 'agent:devops'],
  );
  assert.deepEqual(
    transitionLabels(['agent:qa:accepted', 'agent:security'], 'security', 'rejected'),
    ['agent:qa:accepted', 'agent:security:rejected', 'agent:developer'],
  );
  assert.equal(transitionLabels(['agent:devops'], 'devops', 'accepted'), null);
});

test('every transition leaves exactly one stage label on the issue', () => {
  const cases = [
    [['agent:developer'], 'developer', 'delivered'],
    [['agent:qa'], 'qa', 'accepted'],
    [['agent:qa'], 'qa', 'rejected'],
    [['agent:security', 'agent:qa:accepted'], 'security', 'accepted'],
    [['agent:security'], 'security', 'rejected'],
    [['agent:design-ux'], 'design-ux', 'rejected'],
  ];
  for (const [labels, role, outcome] of cases) {
    assert.equal(stageLabelsOf(transitionLabels(labels, role, outcome)).length, 1, `${role} ${outcome}`);
  }
});

test('duplicate pipeline stages collapse to the most advanced stage whose gate is met', () => {
  assert.equal(collapsePipelineStages(['agent:qa']), null);
  assert.deepEqual(collapsePipelineStages(['x', 'agent:developer', 'agent:qa']), ['x', 'agent:qa']);
  // The old flow added QA and Security together: Security waits for QA.
  assert.deepEqual(collapsePipelineStages(['agent:qa', 'agent:security']), ['agent:qa']);
  assert.deepEqual(
    collapsePipelineStages(['agent:qa', 'agent:security', 'agent:qa:accepted']),
    ['agent:security', 'agent:qa:accepted'],
  );
  assert.equal(resolvePipelineStage(['agent:devops', 'agent:security', 'agent:qa:accepted']), 'agent:security');
  assert.equal(resolvePipelineStage(['agent:devops', 'agent:security:accepted']), 'agent:devops');
});

test('automation never hands a task to Security before the QA decision (#320)', () => {
  const pool = [
    'agent:developer', 'agent:qa', 'agent:security', 'agent:devops',
    'agent:qa:rejected', 'agent:security:accepted', 'agent:security:rejected',
  ];
  for (let mask = 0; mask < 2 ** pool.length; mask += 1) {
    const labels = pool.filter((_, index) => mask & (2 ** index));
    const collapsed = collapsePipelineStages(labels);
    if (!collapsed) continue;
    assert.equal(collapsed.includes('agent:security'), false, `collapse kept Security without QA decision: ${labels}`);
  }
  // Security + DevOps without any decision: the task goes back to QA.
  assert.deepEqual(collapsePipelineStages(['x', 'agent:security', 'agent:devops']), ['x', 'agent:qa']);
  assert.equal(resolvePipelineStage(['agent:security', 'agent:devops', 'agent:qa:rejected']), 'agent:qa');
  // agent-flow-sync is retired in #319; while it exists it must not pair QA + Security.
  const flowSyncPath = 'workers/automate/scripts/agent-flow-sync.mjs';
  if (fs.existsSync(flowSyncPath)) {
    assert.doesNotMatch(fs.readFileSync(flowSyncPath, 'utf8'), /sync-review-pair|syncReviewPair/);
  }
  assert.match(skill, /nenhuma automação aplica `agent:security` antes de `agent:qa:accepted`/);
});

test('the label routing skill documents the plugin as the router, not the CTO', () => {
  assert.match(skill, /O roteamento \*\*não\*\* passa pelo Manager\/CTO/);
  assert.match(skill, /no máximo uma label de estágio por vez/);
  for (const label of ['agent:developer', 'agent:qa', 'agent:security', 'agent:devops', 'agent:design-ux', 'agent:cmo', 'agent:marketing-manager', 'agent:marketing-analyst']) {
    assert.match(skill, new RegExp(`\\| \`${label}\` \\|`), label);
  }
  assert.match(skill, /`routing\.reviewerAgent`: \*\*vazio\*\*/);
  assert.match(skill, /dual-gate QA \+ Security continua obrigatório/);
});

test('no role tells an agent to send a finished task to the CTO for routing', () => {
  const files = fs.readdirSync('agents/roles').map((name) => `agents/roles/${name}/agent.md`);
  for (const path of files) {
    const source = fs.readFileSync(path, 'utf8');
    assert.doesNotMatch(source, /sempre via CTO/i, path);
    assert.doesNotMatch(source, /task de entrega no Paperclip vinculada à task mãe, destinada ao CTO/i, path);
    assert.doesNotMatch(source, /o CTO aplica `agent:qa` \+ `agent:security`/i, path);
  }
});

test('single Design/UX agent replaces Design and UX; legacy labels stay readable (#355, #356)', () => {
  assert.deepEqual(transitionLabels(['agent:design-ux'], 'design-ux', 'rejected'), ['agent:design-ux:rejected', 'agent:developer']);
  assert.equal(transitionLabels(['agent:design'], 'design', 'rejected'), null);
  assert.equal(canonicalStageLabel('agent:design'), 'agent:design-ux');
  assert.equal(canonicalStageLabel('agent:ux'), 'agent:design-ux');
  assert.equal(canonicalStageLabel('agent:marketing'), 'agent:marketing-analyst');
  assert.equal(canonicalStageLabel('agent:qa'), 'agent:qa');
});

test('label routing has a single mechanism: the orchestrator plugin, no parallel flow-sync script (#319)', () => {
  assert.equal(fs.existsSync('workers/automate/scripts/agent-flow-sync.mjs'), false);
  assert.equal(fs.existsSync('workers/src/agent-flow-sync-runner.js'), false);
  const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
  assert.equal(pkg.scripts['flow-sync'], undefined);
  assert.doesNotMatch(skill, /\(flow-sync\)/);
  assert.match(skill, /Mecanismo único de roteamento/);
  assert.match(skill, /#319/);
});
