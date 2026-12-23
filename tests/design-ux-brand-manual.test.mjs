import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';

const read = (path) => fs.readFileSync(path, 'utf8').replace(/\s+/g, ' ');
const config = JSON.parse(fs.readFileSync('config/ecosystem.config.json', 'utf8'));
const design = read('agents/roles/design-ux/agent.md');
const designReadme = read('agents/skills/controleonline/by-role-design-ux-README/SKILL.md');
const checklist = read('agents/skills/controleonline/by-role-design-ux-checklist/SKILL.md');
const qa = read('agents/skills/controleonline/by-role-qa-README/SKILL.md');
const qaAgent = read('agents/roles/qa/agent.md');
const tutorial = read('agents/roles/marketing-assistant/agent.md');
const developer = read('agents/roles/developer/agent.md');

test('brand manual, environments and screen smoke live in config, not in texts (#351)', () => {
  assert.equal(config.documentation.brand_manual_page.placeholder, '<BRAND_MANUAL_PAGE>');
  // Values live in GitHub Secrets (#561); the versioned file only names them.
  assert.equal(config.documentation.brand_manual_page.value, '${BRAND_MANUAL_PAGE}');
  assert.equal(config.naming.services.dev_app_url, '${DEV_APP_URL}');
  assert.equal(config.naming.services.staging_app_url, '${STAGING_APP_URL}');
  const smoke = config.naming.services.screen_smoke;
  assert.match(smoke.runner, /smoke\/run\.cjs/);
  assert.equal(smoke.test_user_vault_item, '${SCREEN_SMOKE_TEST_USER_VAULT_ITEM:number}');
  for (const text of [design, designReadme, checklist, qa, qaAgent, tutorial, developer]) {
    assert.doesNotMatch(text, /(dev|staging|ajuda|www)\.controleonline\.com/);
  }
});

test('design-ux ships navigable prototypes by the brand manual and accepts them itself', () => {
  for (const text of [design, designReadme]) {
    assert.match(text, /<BRAND_MANUAL_PAGE>/);
    assert.match(text, /sem aprovacao do dono|Nao ha aprovacao do dono/i);
    assert.match(text, /capturas/);
    assert.match(text, /wiki de ajuda/);
    assert.match(text, /agent:marketing-assistant/);
  }
  assert.match(design, /Tela nova: trabalhe so no artefato/);
  assert.match(checklist, /Parte M — Manual de marca/);
  assert.match(checklist, /Reprova sempre/);
  assert.match(checklist, /acao rara em destaque/);
});

test('QA runs the screen smoke on dev after merge and compares with the accepted prototype', () => {
  assert.match(qa, /Smoke da tela em dev/);
  assert.match(qa, /prototipo aceito/);
  assert.match(qa, /nunca contra produção/);
  assert.match(qaAgent, /smoke da tela em dev/);
  assert.match(developer, /smoke\/screens\/<tela>\.smoke\.cjs/);
  assert.match(tutorial, /captura atual/);
});
