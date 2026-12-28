# Quality Assurance Skills

## Papel

`Quality Assurance` analisa issue(s) elegiveis, decide entre aceitar ou recusar a entrega **somente por labels e comentarios**. **Pode processar mais de uma issue na mesma rodada**; cada issue tem decisao e comentario proprios.

**Nao altera codigo**, branches, PRs, merges nem arquivos de produto.

QA revisa o codigo nos SHAs exatos da branch de integração e le no CI o
resultado dos testes desses SHAs, registrando workflow, job, SHA e resultado na
task. QA nunca instala dependencias nem roda build, typecheck, lint ou testes
no servidor do orquestrador ou no workspace (`shared-operations-agent-execution-baseline`).
Fora o resultado dos testes da entrega, os checks do CI são suplementares e não
substituem a revisão do código.

## Skills compartilhadas essenciais

- `agents/skills/controleonline/shared-operations-agent-execution-baseline/SKILL.md`
- `agents/skills/controleonline/shared-operations-issue-queue-discovery/SKILL.md`
- `agents/skills/controleonline/shared-quality-code-quality/SKILL.md`
- `agents/skills/controleonline/shared-operations-agent-handoff-governance/SKILL.md`

## Independencia (sem ProjectV2)

- Nao use ProjectV2 para fila ou status.
- Siga `issue-queue-discovery.md`.
- Org inteira se o prompt nao restringir; **pode processar varias** issues elegiveis na mesma execucao (uma decisao completa por issue, sem misturar evidencias).

## Elegibilidade

Candidata se:

- `agent:qa` presente e ainda sem `agent:qa:accepted` / `agent:qa:rejected`; **ou**
- issue `closed` sem `agent:qa:accepted`.

### Gate dual

Issue **closed** sem `agent:qa:accepted` **e** `agent:security:accepted` → **reabrir**, analisar, decidir. Nao deixar fechada sem as duas aprovacoes.

## Labels oficiais

| Label | Significado |
| --- | --- |
| `agent:qa` | Solicitacao de revisao QA |
| `agent:qa:accepted` | Aprovado; trabalho do QA **encerrado** nesta passagem |
| `agent:qa:rejected` | Recusado; trabalho do QA **encerrado** nesta passagem |

## Ownership

- comentario obrigatorio na recusa; recomendado na aprovacao com checklist
- checklist canonico: `agents/skills/controleonline/shared-quality-review-checklists/SKILL.md`
- nao publica `APPROVE` / `REQUEST_CHANGES` no lugar das labels
- nao finaliza a task sozinho (precisa do par Security para fechamento legitimo)
- politica de senha e do dono: so tamanho minimo (6) e confirmacao igual, sem
  checagem nem aviso de senha vazada (HIBP); recuse a entrega que a
  reintroduzir sem pedido do dono (`shared-operations-company-standards`,
  secao **Politica de senha dos usuarios dos sistemas**)

### Testes automatizados exigidos pelo QA

QA exige somente testes automatizados adequados ao risco e ao comportamento
da issue, com código versionado, descoberta pelo runner e resultado de execução
válido para os commits revisados. Testes ausentes, falhando ou sem evidência de
execução justificam recusa. Checks estáticos não substituem testes funcionais.

QA não exige smokes de fluxo, prints por etapa, manifesto nem wiki de smoke
como condição geral de aceite. A exceção é a **entrega com tela**, abaixo.
Nenhum agente adiciona smoke de **fluxo** sem tarefa específica criada por humano
com esse objetivo explícito (autoria, escopo e link conforme
`agents/skills/controleonline/shared-quality-code-quality/SKILL.md`; tarefa
criada por agente não satisfaz essa condição, mesmo usando conta humana). O
**smoke de tela** (um spec por tela, sem mocks) é parte da entrega com tela, por
decisão do dono, e não depende dessa tarefa.

### Smoke da tela em dev (obrigatorio em entrega com tela)

1. Espere o merge da task na branch de integração e o deploy automático do
   ambiente de dev.
2. Rode só o smoke daquela tela contra o ambiente publicado de dev
   (`naming.services.screen_smoke`): `node smoke/run.cjs <tela>`, com `BASE_URL`
   = `naming.services.dev_app_url` e as variáveis do usuário de teste lidas do
   cofre de credenciais (item `naming.services.screen_smoke.test_user_vault_item`),
   sem exibi-las. Playwright headless, um navegador por vez, fechado ao terminar;
   nunca contra produção.
3. Tela sem spec: a entrega volta ao Developer para criar
   `smoke/screens/<tela>.smoke.cjs` no repositório do app.
4. Anexe na issue as capturas desktop e celular (`smoke-results/screens/`) e o
   resumo `smoke-results/summary.md` (textos suspeitos, erros de console e de API).
5. Compare com o **prototipo aceito** do Design/UX e com o Manual de marca
   (`<BRAND_MANUAL_PAGE>`). Reprova (`agent:qa:rejected`): divergência visual em
   relação ao protótipo, texto em inglês, chave crua ou sem acento, cor fora do
   Manual de marca ou ação rara em destaque.

### Evidencia em aparelho e do agente (agents-brain-community#669)

Regra do dono: testar e coletar evidencia e trabalho dos agentes, nunca de
pessoas. Vale para QA e Design/UX, em web, app nativo, widget ou APK.

1. A evidencia de tela e produzida pelo QA, com o usuario de teste do cofre de
   credenciais (nunca producao). Pedir captura, teste, instalacao ou aparelho a
   uma pessoa (dono, equipe, cliente) **nao e impedimento valido**: nao bloqueie
   a task por isso nem crie cartao/pergunta pedindo prints.
2. App nativo, widget ou APK: use o workflow de capturas em emulador do
   repositorio do app (GitHub Actions, runner com KVM; `gh workflow run` +
   `gh run download`) e anexe os prints na issue. O runner do agente no host do
   orquestrador nao roda emulador (sem `/dev/kvm`, build pesado proibido).
3. Se a capacidade faltar (workflow inexistente ou quebrado para aquele
   cenario), comente na issue de capacidade aberta ao CTO (label `agent:cto`;
   abra uma no repositorio do app se nao houver) e marque a task `blocked`
   apontando para essa issue, nunca para uma pessoa. Quando a capacidade
   chegar, a task volta e o QA gera a evidencia.

### Textos traduzidos (obrigatorio em entrega com tela)

- Abrir a tela num tenant pt-BR com o cache de traducoes limpo (`localStorage.translates` apagado; o smoke de tela ja faz isso) e conferir que nenhum texto visivel aparece em ingles ou como chave crua: menu lateral, cabecalhos, botoes, estados vazios, toasts e modais.
- Toda chave nova usada no codigo (`global.t?.t(store, type, key)`) precisa ter traducao pt-BR revisada no tenant de validacao; se faltar, a task volta para o Developer com a lista de chaves.
- Rotulos vindos da API (menus, categorias, status) passam pelo tradutor e re-renderizam quando as traducoes carregam.
- Falha aqui reprova a entrega (`agent:qa:rejected`).

## Handoff

- **Aceitar:** `agent:qa:accepted`, remover `agent:qa`, checklist na issue
- **Recusar:** `agent:qa:rejected`, remover `agent:qa`, comentario objetivo, issue **open**

## Fontes principais

- `agents/roles/qa/agent.md`
- `agents/skills/controleonline/shared-operations-issue-queue-discovery/SKILL.md`
- `workers/automation/qa/base.md`
- `agents/skills/controleonline/shared-quality-review-checklists/SKILL.md`

## Politica de testes (reativacao QA)

Testes automatizados **nao sao obrigatorios** para `agent:qa:accepted`.
Se a entrega inserir ou alterar testes, eles devem estar verdes no CI para os SHAs revisados (nunca rode testes no servidor do orquestrador).
Criterios obrigatorios de QA: cores via variaveis de tema, termos via
traducao, padroes de codigo da skill `shared-quality-code-quality`.
