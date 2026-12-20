import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';

const read = (path) => fs.readFileSync(path, 'utf8');
const richLayout = 'agents/skills/controleonline/shared-documentation-rich-layout/SKILL.md';
const governance = 'agents/skills/controleonline/shared-documentation-documentation-governance/SKILL.md';
const documenters = [
  'agents/roles/technical-documenter/agent.md',
  'agents/roles/marketing-assistant/agent.md',
  'agents/skills/controleonline/by-role-technical-documenter-README/SKILL.md',
  'agents/skills/controleonline/by-role-marketing-assistant-README/SKILL.md',
];

test('rich layout skill covers Mermaid, carousel, layout kit, PDF, accessibility and mobile', () => {
  const source = read(richLayout);
  for (const term of [/mermaid/i, /Carrossel/, /gallery mode="slideshow"/, /Callout/, /Passos/, /Abas/, /Baixar PDF/, /Acessibilidade/, /Mobile/, /360px/]) {
    assert.match(source, term);
  }
  assert.doesNotMatch(source, /paperclip/i);
});

test('documenters are autonomous, source production and close via Manager, not CTO review', () => {
  const gov = read(governance);
  assert.match(gov, /Autonomia dos documentadores/);
  assert.match(gov, /Fonte de trabalho = producao/);
  assert.match(gov, /Cria a propria task de execucao/);
  assert.match(gov, /Fechamento pelo Manager/);
  assert.doesNotMatch(gov, /Revisao do CTO/);
  assert.doesNotMatch(gov, /paperclip/i);

  for (const path of documenters) {
    const source = read(path);
    assert.ok(source.includes(richLayout.replace(/^agents\/skills\/controleonline\//, '')), path);
    assert.doesNotMatch(source, /CTO para revisao/i, path);
    assert.match(source, /agent:technical-documenter:done|agent:marketing-assistant:done/, path);
    assert.match(source, /Manager/, path);
    assert.match(source, /producao/i, path);
  }
});

test('CTO reviews documentation instead of creating documentation tasks', () => {
  const cto = read('agents/roles/cto/agent.md');
  const ctoSkill = read('agents/skills/controleonline/by-role-cto-README/SKILL.md');
  assert.match(cto, /Prioridade 3 - Documentacao e fechamento pelo Manager/);
  assert.match(cto, /\*\*nao cria\*\* tasks\s+documentais/);
  assert.match(cto, /\*\*nao revisa\*\* documentacao/);
  assert.doesNotMatch(ctoSkill, /cria no Paperclip as tasks filhas documentais/);
  assert.match(ctoSkill, /não cria tasks documentais/);
});

test('combined governance: autonomous documenters send to CTO review; one task per executor', () => {
  const taskGov = fs.readFileSync('agents/skills/controleonline/shared-operations-task-governance/SKILL.md', 'utf8');
  const handoff = fs.readFileSync('agents/skills/controleonline/shared-operations-agent-handoff-governance/SKILL.md', 'utf8');
  assert.match(taskGov, /Documentadores são autônomos/);
  assert.match(taskGov, /adiciona `agent:manager`/);
  assert.match(taskGov, /Uma task por vez por executor/);
  assert.match(taskGov, /O CTO só cria e encaminha tasks/);
  assert.match(handoff, /o plugin acorda o Manager/);
  assert.doesNotMatch(handoff, /Paperclip encerra a task filha/);
});

test('task branches always start from production and reach integration by PR; production only via RC', () => {
  const flow = fs.readFileSync('agents/skills/controleonline/shared-github-github-flow/SKILL.md', 'utf8');
  assert.match(flow, /sempre\*\* criada a partir da branch de produção remota, nunca a partir da branch de integração/);
  assert.match(flow, /PR da branch da task → branch de integração/);
  assert.match(flow, /branch de RC \(versão `X\.Y\.Z-rc\.N`\) a partir da branch de produção com `\.release\/rc-manifest\.json`/);
});
