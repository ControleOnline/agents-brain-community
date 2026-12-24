import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';

const read = (path) => fs.readFileSync(path, 'utf8');
const role = (name) => read(`agents/roles/${name}/agent.md`);
const skill = (name) => read(`agents/skills/controleonline/${name}/SKILL.md`);

test('Design/UX is autonomous and approves the screen before publication (#632, replaces #355)', () => {
  assert.equal(fs.existsSync('agents/roles/design'), false);
  assert.equal(fs.existsSync('agents/roles/ux'), false);
  for (const name of ['design-ux']) {
    const source = role(name);
    assert.match(source, /autonomo/i, name);
    assert.match(source, /antes da\s+publicacao/i, name);
    assert.match(source, /\*\*bloqueia\*\*/, name);
    assert.match(source, new RegExp(`agent:${name}:accepted`), name);
    assert.match(source, /Volte a task para `todo`/, name);
    assert.match(source, /publicacao ja feita nao e desfeita/i, name);
    assert.doesNotMatch(source, /nao deve entrar em RC\/staging/i, name);
  }
});

test('no role or skill keeps UX/Design as a publication gate', () => {
  const files = [
    'AGENTS.md',
    ...fs.readdirSync('agents/roles').map((name) => `agents/roles/${name}/agent.md`),
    ...fs.readdirSync('agents/skills/controleonline').map((name) => `agents/skills/controleonline/${name}/SKILL.md`),
  ];
  for (const path of files) {
    assert.doesNotMatch(read(path), /quarteto/i, path);
  }
});

test('documenters only take published issues already approved by Design/UX', () => {
  for (const path of [
    'agents/roles/technical-documenter/agent.md',
    'agents/roles/marketing-assistant/agent.md',
    'agents/skills/controleonline/by-role-technical-documenter-README/SKILL.md',
    'agents/skills/controleonline/by-role-marketing-assistant-README/SKILL.md',
    'agents/skills/controleonline/shared-documentation-documentation-governance/SKILL.md',
    'agents/skills/controleonline/shared-operations-issue-queue-discovery/SKILL.md',
  ]) {
    const source = read(path);
    assert.match(source, /agent:design-ux:accepted/, path);
    assert.doesNotMatch(source, /agent:ux:accepted|agent:design:accepted/, path);
  }
});

test('Developer executes the task the plugin delivers, one at a time, and hands off by label (#307, paperclip#50)', () => {
  const developer = role('developer');
  assert.match(developer, /\*\*so do plugin do orquestrador\*\*/);
  assert.match(developer, /\*\*nao busca\s+task\*\*/);
  assert.match(developer, /\*\*uma por vez\*\*/);
  assert.match(developer, /remover `agent:developer`[\s\S]*adicionar `agent:qa`/);
  assert.match(developer, /shared-github-label-routing\/SKILL\.md/);
  assert.doesNotMatch(developer, /entrega ao CTO, que envia para QA e Security/);
  assert.doesNotMatch(developer, /task de entrega no Paperclip vinculada à task mãe, destinada ao CTO/);
  assert.doesNotMatch(developer, /captura do Developer é executada pelo CTO/);
});

test('the plugin routes Developer → QA → Security → DevOps by labels, not the CTO (#307)', () => {
  const cto = role('cto');
  assert.match(cto, /`Developer` → `QA` →\s+`Security` → `DevOps` → humano/);
  assert.match(cto, /O CTO \*\*nao\*\* e etapa de roteamento/);
  assert.doesNotMatch(cto, /sempre via CTO/);
  assert.match(cto, /Design\/UX` \*\*nao faz(em)? parte da esteira\*\*/);
  const taskGov = skill('shared-operations-task-governance');
  assert.match(taskGov, /Developer executa a task que o plugin lhe entrega/);
  assert.match(taskGov, /Entrada só pelo plugin/);
  assert.match(taskGov, /DevOps é autônomo/);
  assert.match(taskGov, /Design\/UX (é autônomo|são autônomos) e pós-publicação/);
});

test('DevOps acts on its own at the defined moments and hands off', () => {
  const devops = role('devops');
  assert.match(devops, /## Autonomia/);
  assert.match(devops, /sem esperar\s+ser acionado pelo CTO/);
  for (const moment of [/Merge na integracao/, /\| Homologacao \|/, /RC para producao/, /\| Release \|/]) {
    assert.match(devops, moment);
  }
});

test('QA and Security hand off by label, never back to the CTO, and form the RC gate (#307)', () => {
  const next = { qa: 'agent:security', security: 'agent:devops' };
  for (const name of ['qa', 'security']) {
    const source = role(name);
    assert.doesNotMatch(source, /volta ao\s+CTO/, name);
    assert.match(source, new RegExp(`remova \`agent:${name}\` e adicione \`${next[name]}\``), name);
    assert.match(source, new RegExp(`remova \`agent:${name}\` e adicione \`agent:developer\``), name);
    assert.match(source, /agent:qa:accepted` \+ `agent:security:accepted`/, name);
  }
});

test('autonomy rules stay system-agnostic', () => {
  for (const source of [role('design-ux'), skill('by-role-design-ux-README')]) {
    assert.doesNotMatch(source.split('## Papel')[1] ?? source, /paperclip/i);
  }
  assert.doesNotMatch(skill('shared-operations-task-governance'), /paperclip/i);
  assert.doesNotMatch(skill('shared-documentation-documentation-governance'), /paperclip/i);
});
