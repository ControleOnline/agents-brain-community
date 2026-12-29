import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';

import { canonicalStageLabel, transitionLabels } from '../workers/automate/flow/label-routing.mjs';

const read = (path) => fs.readFileSync(path, 'utf8');

test('tutorial-assistant became marketing-assistant under the Marketing Manager (#384)', () => {
  assert.equal(fs.existsSync('agents/roles/tutorial-assistant'), false);
  assert.equal(fs.existsSync('agents/skills/controleonline/by-role-tutorial-assistant-README'), false);
  const role = read('agents/roles/marketing-assistant/agent.md').replace(/\*\*/g, '');
  assert.match(role, /CEO → CMO → Gerente de Marketing → Assistente de Marketing/);
  assert.match(role, /Reporta ao Gerente de Marketing/);
  assert.match(role, /apoio a campanhas/);
  assert.match(role, /conteudo de produto/);
  assert.match(role, /materiais de onboarding/);
  assert.match(role, /agent:design-ux:accepted/, 'keeps the tutorial prerequisite');
  assert.match(read('agents/roles/marketing-manager/agent.md'), /Assistente de Marketing/);
  const config = JSON.parse(read('config/ecosystem.config.json'));
  assert.ok(config.paperclip.agent_models.marketing_free.roles.includes('marketing-assistant'));
});

test('legacy agent:tutorial-assistant label maps to agent:marketing-assistant (#384)', () => {
  assert.equal(canonicalStageLabel('agent:tutorial-assistant'), 'agent:marketing-assistant');
  assert.deepEqual(
    transitionLabels(['agent:marketing-assistant'], 'marketing-assistant', 'delivered'),
    ['agent:marketing-assistant:delivered', 'agent:marketing-manager'],
  );
});
