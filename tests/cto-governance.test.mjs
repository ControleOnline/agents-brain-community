import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';

const ctoSkill = fs.readFileSync('agents/skills/controleonline/by-role-cto-README/SKILL.md', 'utf8');
const ctoAgent = fs.readFileSync('agents/roles/cto/agent.md', 'utf8');
const queueDiscovery = fs.readFileSync(
  'agents/skills/controleonline/shared-operations-issue-queue-discovery/SKILL.md',
  'utf8',
);
const directExecutionSkill = fs.readFileSync('agents/skills/controleonline/shared-operations-paperclip-direct-execution/SKILL.md', 'utf8');
const deliveryProof = fs.readFileSync(
  'agents/skills/controleonline/shared-operations-delivery-proof-contract/SKILL.md',
  'utf8',
);
const conflictResolution = fs.readFileSync(
  'agents/skills/controleonline/shared-github-conflict-resolution/SKILL.md',
  'utf8',
);

test('cto is fail-closed before hygiene', () => {
  assert.match(ctoAgent, /prioridade e fail-closed/i);
  assert.match(ctoAgent, /P7 e fallback estrito/i);
  assert.match(ctoAgent, /P6 \(Developer\) so pode iniciar/i);
  assert.match(ctoAgent, /nunca use Higiene \(P7\) como fallback/i);
  assert.match(ctoAgent, /Prioridade 4 - Developer: rejeicoes/i);
  assert.match(ctoAgent, /Prioridade 5 - QA e Security/i);
  assert.match(ctoAgent, /Prioridade 6 - Developer: novos desenvolvimentos/i);
  assert.match(ctoAgent, /Prioridade 7 - Higiene residual/i);
});

test('cto prioritizes rejected work before validators and new development', () => {
  const order = ctoAgent.match(
    /Prioridade 4 - Developer: rejeicoes[\s\S]*Prioridade 5 - QA e Security[\s\S]*Prioridade 6 - Developer: novos desenvolvimentos[\s\S]*Prioridade 7 - Higiene residual/,
  );
  assert.ok(order, 'expected rejection -> validators -> new development -> hygiene order');
  assert.match(ctoAgent, /agent:qa:rejected/);
  assert.match(ctoAgent, /agent:security:rejected/);
  assert.match(ctoAgent, /agent:design-ux:rejected/);
});

test('Deploy is explicit human publication authorization', () => {
  assert.match(ctoAgent, /coluna \*\*`Deploy`\*\*[\s\S]*autorizacao humana explicita[\s\S]*deve executar/i);
  assert.doesNotMatch(ctoAgent, /P1_SKIPPED_HUMAN_DEPLOY/);
  assert.match(queueDiscovery, /coluna \*\*`Deploy`\*\*[\s\S]*autorizacao humana explicita[\s\S]*publicar na branch de producao/i);
  assert.doesNotMatch(queueDiscovery, /unico bloqueio for gate humano de Deploy/i);
});

test('Deploy publication uses the frozen RC and active Security gate', () => {
  assert.match(ctoAgent, /todas as tasks[\s\S]*`Deploy`[\s\S]*DevOps[\s\S]*branch de producao/i);
  assert.match(ctoAgent, /Security aceito[\s\S]*`Done`/i);
  assert.match(ctoAgent, /faltar Security[\s\S]*`Working`/i);
  assert.match(ctoAgent, /agent:security:accepted/);
  assert.match(ctoAgent, /agent:design-ux:accepted/);
  assert.doesNotMatch(ctoAgent, /Design` e `UX` permanecem temporariamente suspensos/);
  const devopsAgent = fs.readFileSync('agents/roles/devops/agent.md', 'utf8');
  assert.match(devopsAgent, /mesma RC congelada/i);
  assert.match(devopsAgent, /agent:security:accepted/i);
});

test('rejection recovery includes GitHub workflow and publication repair', () => {
  assert.match(ctoAgent, /responsabilidade do Developer vai ate a entrega publicavel/i);
  assert.match(ctoAgent, /GitHub Actions.*workflow.*build/is);
  assert.match(ctoAgent, /repetir a execucao, rerotear ou reconstruir/is);
  assert.match(ctoAgent, /publicacao\/deploy.*DevOps/is);

  const developerAgent = fs.readFileSync('agents/roles/developer/agent.md', 'utf8');
  assert.match(developerAgent, /Obrigacao reforcada para rejeicoes/i);
  assert.match(developerAgent, /workflow.*build/is);
  assert.match(developerAgent, /publicacao\/deploy.*DevOps/is);
  assert.match(developerAgent, /Nao mascare\s+falhas/i);
});

test('confusing merges restart the task from remote master and reset Notion flow', () => {
  assert.match(conflictResolution, /em qualquer etapa.*confuso/is);
  assert.match(conflictResolution, /apagar a branch.*recri[aá].*branch de produ[cç][aã]o remota.*passos iniciais/is);
  assert.match(conflictResolution, /retroceda o item no Notion.*Working/is);
  assert.match(conflictResolution, /Nunca herde labels, accepts, screenshots.*execução apagada/is);
  assert.match(ctoAgent, /descartar a branch.*recriar.*branch de producao remota.*passos iniciais/is);
  assert.match(ctoAgent, /retroceder a task no Notion.*labels.*evidências/is);
});

test('cto cannot close a round with commentary-only progress', () => {
  assert.match(ctoAgent, /delivery-proof-contract(?:\.md|\/SKILL\.md)/i);
  assert.match(ctoAgent, /coment[aá]rio.*substitui|coment[aá]rio.*não é entrega/i);
  assert.match(ctoAgent, /DELIVERY_PROOF/i);
  assert.match(ctoSkill, /NEXT_ACTION/i);
  assert.doesNotMatch(ctoSkill, /agent:<papel>:blocked/i);
  assert.match(ctoSkill, /mesmos SHAs, labels, coluna e evid[eê]ncia/i);
  assert.match(deliveryProof, /Um comentário só pode acompanhar a mutação/i);
  assert.match(deliveryProof, /commit novo publicado.*ref remota/is);
  assert.match(deliveryProof, /não crie,[\s\S]*tag `agent:\*:blocked`/is);
  assert.match(deliveryProof, /mesmos SHAs, labels, coluna e evidência.*não repita/is);
  assert.match(deliveryProof, /DELIVERY_PROOF:/);
});

test('agents-brain-community governance is published directly without validator approval', () => {
  assert.match(deliveryProof, /Governança \(`agents-brain-community`\)[\s\S]*não aguarda QA, Security, Design\/UX ou aprovação humana/i);
  assert.match(deliveryProof, /governança do próprio `agents-brain-community`[\s\S]*Não se cria[\s\S]*handoff para validadores/i);
  assert.match(ctoAgent, /publicacao de governanca do proprio `agents-brain-community`[\s\S]*nao aguarda Security/is);
  assert.match(ctoSkill, /Governança publicada no próprio `agents-brain-community`[\s\S]*sem aprovação ou[\s\S]*handoff para QA/is);
});

test('scheduled cto recover global backlog independently of push', () => {
  assert.match(ctoAgent, /Agendamento do CTO.*nao varre.*so dos plugins/is);
  assert.doesNotMatch(ctoAgent, /\bCodex\b|\bGrok\b/i);
  assert.doesNotMatch(directExecutionSkill, /\bCodex\b|\bGrok\b/i);
  assert.match(ctoAgent, /nao depende de novo push/i);
  assert.match(ctoSkill, /consumidores globais.*recuperacao de backlog/is);
  assert.match(ctoAgent, /Security[\s\S]*P6|Developer/is);
});

test('direct orchestrator execution is the active surface', () => {
  assert.match(directExecutionSkill, /O orquestrador executa os agents diretamente/);
  assert.match(directExecutionSkill, /Nao existe delegacao para wrappers externos/);
  assert.equal(fs.existsSync('.github/workflows/manager-worker.yml'), false);
  assert.equal(fs.existsSync('.github/actions/workers'), false);
  assert.equal(fs.existsSync('.github/agents'), true);
});

test('active completion contract is QA+Security pair plus CTO revalidation', () => {
  assert.match(ctoAgent, /par `agent:qa:accepted` \+ `agent:security:accepted`/);
  assert.doesNotMatch(ctoAgent, /quarteto/i);
  assert.match(ctoAgent, /agent:qa:accepted/);
  assert.match(ctoAgent, /agent:security:accepted/);
  assert.match(ctoAgent, /agent:design-ux:accepted/);
  assert.match(ctoAgent, /revalidacao do\s+CTO/i);
  assert.doesNotMatch(ctoAgent, /Design` e `UX` permanecem temporariamente suspensos/);
  assert.doesNotMatch(ctoAgent, /QA, Design e UX estao\s+suspensos/i);
});

test('queue ordering is oldest first and never updatedAt', () => {
  assert.match(ctoAgent, /createdAt.*crescente/i);
  assert.match(ctoAgent, /updatedAt.*nunca.*orden/i);
});

test('agents cannot create or apply blocking labels or terminal blocks', () => {
  assert.match(ctoAgent, /Proibicao de tags de bloqueio/i);
  assert.match(ctoAgent, /labels `agent:\*:blocked`/i);
  assert.match(ctoSkill, /labels `agent:\*:blocked`/i);
  assert.match(deliveryProof, /não crie[\s\S]*tag `agent:\*:blocked`/i);
  assert.doesNotMatch(ctoAgent, /`agent:<papel>:blocked`/i);
  assert.doesNotMatch(ctoSkill, /`agent:<papel>:blocked`/i);
});


test('an undispatchable target agent is a human-owned blocker, not a control-plane defect', () => {
  const handoff = fs.readFileSync(
    'agents/skills/controleonline/shared-operations-agent-handoff-governance/SKILL.md',
    'utf8',
  );

  assert.match(handoff, /Agent de destino nao despachavel/i);
  // manual pause is a live human decision: no unpausing, no rerouting, no self-serving the step
  assert.match(handoff, /pauseReason=manual/);
  assert.match(handoff, /nao\*{0,2}\s+despausam nenhum agent/i);
  assert.match(handoff, /nao\*{0,2}\s+reatribuem a etapa/i);
  // missing secret/env bindings is a first-class blocker owned by the operator
  assert.match(handoff, /required\s+secret\/env bindings are missing/);
  assert.match(handoff, /operador humano/i);
  // the two anti-patterns that previously burned a round
  assert.match(handoff, /PATCH \{"status":"todo"\}/);
  assert.match(handoff, /nao\*{0,2} crie nova task filha para o mesmo papel/i);
  assert.match(handoff, /NEXT_ACTION/);
  // adapterConfig is redacted for other agents, so it is not evidence
  assert.match(handoff, /redigem\*{0,2}\s*\n?`?adapterConfig/i);
  assert.match(handoff, /GET \/api\/agents\/me/);

  // the CTO is the board operator: it fixes the cause and reactivates the agent
  assert.match(handoff, /CTO e o operador do board/i);
  assert.match(ctoAgent, /Agent de destino nao despachavel/i);
  assert.match(ctoAgent, /reativa o\s+agente/i);
  assert.match(ctoSkill, /Agent de destino nao despachavel/i);
});

test('cto treats Working overflow as a broken board-machine invariant (paperclip#348)', () => {
  assert.match(ctoAgent, /acima do teto e invariante\s+R08/is);
  assert.match(ctoAgent, /Máquina de estados do board — fonte única/);
  assert.match(ctoAgent, /nunca\s+movendo cards a mao/is);
  assert.doesNotMatch(ctoAgent, /5 mais antigos/);
});

test('Manager is a separate closure role outside the intermediate flow (#369, supersedes #286)', () => {
  assert.equal(fs.existsSync('agents/roles/manager/agent.md'), true);
  assert.match(ctoAgent, /Coordenacao da esteira de entrega/);
  assert.match(ctoAgent, /`Developer` → `QA` →\s+`Security`/);
  assert.match(ctoAgent, /Prioridade 3 - Documentacao e fechamento pelo Manager/);
  assert.match(ctoAgent, /Excecao `agents-brain-community`: o CTO pode editar/);
  assert.doesNotMatch(ctoAgent, /CTO (aprova|revisa|devolve) (a )?(documenta|task documental)/i);
  assert.match(ctoSkill, /Rotina mensal de fechamento/);
});

test('CTO keeps the board moving on its own and records permanent knowledge in agents-brain-community', () => {
  assert.match(ctoAgent, /Modo interativo × autonomo/);
  assert.match(ctoAgent, /SysAdmin = pane geral[\s\S]*Governanca e software interno vao ao agente CTO[\s\S]*Demais tasks/);
  assert.match(ctoAgent, /Uma task por vez, da mais facil para a mais dificil/);
  const sharedBaseline = fs.readFileSync('agents/skills/controleonline/shared-operations-agent-execution-baseline/SKILL.md', 'utf8');
  assert.match(sharedBaseline, /uma task por vez, sempre da mais facil[\s\S]*SysAdmin corrigindo servidor em producao[\s\S]*governanca[\s\S]*interrompendo a task atual/i);
  assert.match(ctoAgent, /Todo conhecimento permanente/);
  assert.match(ctoAgent, /nenhum agente fica pausado/i);
  assert.match(ctoAgent, /IAs \*\*diferentes\*\* da principal/);
  assert.doesNotMatch(ctoAgent.replace(/`paperclip\.[a-z_.]+`/g, ""), /paperclip(?![-a-z]*\/SKILL\.md)/i);
  const standards = fs.readFileSync('agents/skills/controleonline/shared-operations-company-standards/SKILL.md', 'utf8');
  assert.match(standards, /Guzzle/);
  assert.match(standards, /`naming\.services\.system_sender_email`/);
  assert.equal(JSON.parse(fs.readFileSync('config/ecosystem.config.json', 'utf8')).naming.services.system_sender_email, '${SYSTEM_SENDER_EMAIL}');
  const baseline = fs.readFileSync('agents/skills/controleonline/shared-operations-agent-execution-baseline/SKILL.md', 'utf8');
  assert.match(baseline, /shared-operations-company-standards/);
});

test('cto orchestrator governance checklist registers the owner rules (#332, #539)', () => {
  const ops = fs.readFileSync(
    'agents/skills/controleonline/by-role-cto-paperclip-operations/SKILL.md',
    'utf8',
  );
  const section = ops.split('## Autonomia: checklist de governanca do orquestrador')[1];
  assert.ok(section, 'checklist section must exist');
  const items = section.match(/^- \[ \] \*\*\d\./gm) ?? [];
  assert.equal(items.length, 7); // #539 added item 7 (one task per issue)
  assert.match(section, /nao cria task manual no orquestrador como rotina/i);
  assert.match(section, /Unica excecao:\*\* task especifica que o dono aprovar/i);
  assert.match(section, /todos os repositorios da org automaticamente/i);
  assert.match(section, /`Backlog` e `Blocked` sao intocados/);
  assert.match(section, /maxConcurrentRuns: 1/);
  assert.match(section, /Documentadores nao sao prioridade/i);
  assert.match(section, /primeiro para\s+`agents\/roles\/<papel>\/agent\.md`/);
  assert.match(section, /so a chave, sem texto junto/i);
  assert.doesNotMatch(ops, /@controleonline\.com/, 'no personal account address in public repo');
  assert.match(ctoAgent, /Governanca do orquestrador:\*\* passe o checklist unico/);
  assert.equal(
    (ops.match(/nao cria task manual/gi) ?? []).length,
    1,
    'manual-task rule must appear only once',
  );
});

test('interactive session only handles owner-dependent work; the orchestrator executes (#419)', () => {
  const taskGovernance = fs.readFileSync(
    'agents/skills/controleonline/shared-operations-task-governance/SKILL.md',
    'utf8',
  );
  assert.match(taskGovernance, /## Sessão interativa: só o que depende do dono/);
  assert.match(taskGovernance, /O orquestrador é o executor/);
  assert.match(taskGovernance, /login[\s\S]*pagamento[\s\S]*aprovação[\s\S]*fornecedor[\s\S]*orquestrador quando ele está parado/);
  assert.match(taskGovernance, /Todo o resto vira task/);
  assert.match(ctoSkill, /## Sessão interativa: só o que depende do dono/);
  assert.match(ctoSkill, /Todo o resto vira task/);
  assert.match(ctoAgent, /a execucao e do orquestrador/);
  assert.doesNotMatch(ctoAgent, /transforma\s+cada pedido em issue e executa/);
  // Generic wording only: concrete orchestrator names stay in config.
  assert.doesNotMatch(taskGovernance, /paperclip/i);
});
