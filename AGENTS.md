# GitHub Project MCP Agents

Este repositorio e a fonte oficial para automacoes, agents, runners, workflows e instrucoes operacionais do ecossistema (org em `owner.value` de `config/ecosystem.config.resolved.json`).

## Escopo operacional permitido (obrigatório — todos os agents)

**Único escopo permitido:** organização GitHub configurada em `owner.value` / `allowed_scope.orgs` (`https://github.com/<OWNER>/`).

- É **proibido** comentar, alterar labels/status, abrir/editar issues ou PRs, fazer requests, handoffs ou qualquer mutação em repositórios **fora** de `github.com/<OWNER>/*`.
- É **proibido** tratar qualquer outra organização/usuário como escopo de produto, board, fila ou validação, salvo a exceção abaixo.
- Consultas de leitura em outros escopos só são aceitáveis quando estritamente necessárias para resolver referência histórica; **nunca** gerar comentário, label ou solicitação fora da org `<OWNER>`.

**Exceção estrutural única:** edição de governança, runners, workflows e documentação **deste** repositório canônico de agents quando a falha for estrutural (`agents-brain-community`). Mutações de produto continuam restritas a `<OWNER>/*`.

Qualquer agent (CTO, Developer, QA, Security, DevOps, Sysadmin, Documentadores, CEO) que detectar trabalho elegível fora da org `<OWNER>` deve **ignorar** e registrar no contrato de conclusão: `OUT_OF_SCOPE` (org/repo).

## Fonte canonica

Tudo o que nao for memoria persistente deve estar disponivel aqui.

Entradas principais:

- `agents/skills/controleonline/README/SKILL.md`
- `agents/skills/controleonline/shared-README/SKILL.md`
- `agents/skills/controleonline/shared-github-github-flow/SKILL.md`
- `agents/skills/controleonline/by-role-<agent>-README/SKILL.md`
- `agents/skills/controleonline/runners-README/SKILL.md`
- `agents/roles/*/agent.md`
- `workers/automation/`
- `workers/automate/`



## Configuracao do fork (obrigatoria)

Antes de qualquer acao operacional, leia **`config/ecosystem.config.resolved.json`** (gerado por `npm run config:resolve`, fora do git).

- Use os campos `value` e `runners.defaults` para resolver `<OWNER>`, `<env.OWNER>`, `<PROJECT_URL>`, `<PROJECT_NUMBER>`, `<HELP_CENTER_URL>`, `<TEAM_EMAIL>` e repositorios de produto.
- Tokens (`GITHUB_TOKEN`) nao ficam no arquivo; use secrets do ambiente.
- Estrutura e nome da Secret de cada campo: `config/ecosystem.config.json`; valores so em Secrets do GitHub (uma por campo) ou no arquivo local `config/ecosystem.env` — detalhes em `config/README.md`.

## Execucao direta pelo orquestrador

Todo agent do ecossistema **deve estender** `agents/skills/controleonline/shared-operations-paperclip-direct-execution/SKILL.md`.

- Execução direta pelo orquestrador (`naming.orchestrator.name`) usando `agents/roles/*/agent.md`.
- Workflows, wrappers e assignees tecnicos nao sao canal operacional principal.

## Estrutura do repositorio

```
agents/
├── roles/          # definição canônica de cada papel
└── skills/         # biblioteca de skills
    ├── shared/     # regras transversais (por categoria)
    ├── by-role/    # skills por papel
    └── runners/    # mapas de runtime

workers/            # tudo que executa
├── automate/
├── automation/
├── src/
└── scripts/
```


## Regra central de skills

Toda regra nova deve entrar primeiro na camada certa, em vez de ser repetida entre agents, wrappers e instrucoes locais.

Distribuicao obrigatoria:

- comportamento compartilhado, politicas, guardrails e criterios comuns vivem em `agents/skills/controleonline/shared-*/SKILL.md`
- qualidade de codigo, modularizacao e limite de tamanho de componentes vivem em `agents/skills/controleonline/shared-quality-code-quality/SKILL.md`
- documentacao de cliente e wiki tecnica vivem em `agents/skills/controleonline/shared-documentation-documentation-governance/SKILL.md`
- layout rico e UX das paginas documentais vivem em `agents/skills/controleonline/shared-documentation-rich-layout/SKILL.md`
- padrao de repositorio (wiki propria como submodulo `docs/wiki`, `AGENTS.md` ponte, README, FUNDING, scrutinizer, LICENSE) vive em `agents/skills/controleonline/shared-repository-repository-standard/SKILL.md`
- seguranca editorial e sanitizacao de evidencias vivem em `agents/skills/controleonline/shared-security-security-guardrails/SKILL.md`
- fluxo de branches e entrega (GitHub Flow adaptado) vive em `agents/skills/controleonline/shared-github-github-flow/SKILL.md`
- papel, ownership, limites e handoff por agent vivem em `agents/skills/controleonline/by-role-<agent>-README/SKILL.md`
- mapas de runtime, workflows, entry points e scripts reais vivem em `agents/skills/controleonline/runners-README/SKILL.md`
- `agents/roles/*/agent.md` devem ficar enxutos e conter apenas ponto de entrada, papel, fronteiras e referencias obrigatorias
- a execução usa diretamente a fonte canônica e o contexto local mínimo

## Documentação (navegação humana)

| Categoria | Destino |
| --- | --- |
| Home deste repositório | este `AGENTS.md` + skills em `agents/skills/` |
| Qualidade | [code-quality.md](agents/skills/controleonline/shared-quality-code-quality/SKILL.md) |
| Governança documental | [documentation-governance.md](agents/skills/controleonline/shared-documentation-documentation-governance/SKILL.md) |
| Padrão de repositório | [repository-standard](agents/skills/controleonline/shared-repository-repository-standard/SKILL.md) |

### Por categoria — qualidade

| Página | O que documenta |
| --- | --- |
| [code-quality.md](agents/skills/controleonline/shared-quality-code-quality/SKILL.md) | Limites de arquivo, testes automatizados e critérios de qualidade |

## Canal de execucao

Os runners do GitHub deste repositorio estao desativados como canal operacional principal.

A execucao por papel deve acontecer pelos agentes pares no ChatGPT.

Com isso:

- workflows em `.github/workflows/` ficam apenas como trilha desativada e referencia tecnica
- nenhuma rotina por `push` ou `schedule` deve ser reativada sem decisao estrutural explicita
- ownership, handoff e criterios de execucao continuam definidos pelas skills centrais e pelos agents canonicos

## GitHub

Ao consultar ou operar no GitHub, os agents podem usar qualquer busca, API, listagem, ferramenta, mutacao ou superficie que estiver disponivel na sessao. Nao existe restricao artificial de consulta no GitHub dentro do `agents-brain-community`; a escolha do caminho deve seguir apenas o que melhor produz a evidencia correta para a tarefa atual.

## GitHub Flow (resumo)

Fonte completa: `agents/skills/controleonline/shared-github-github-flow/SKILL.md`.
Para qualquer conflito ou divergência ampla, aplicar também
`agents/skills/controleonline/shared-github-conflict-resolution/SKILL.md`; a task permanece em
`Working` para ser refeita e nunca é mesclada diretamente na branch de producao. Se a
resolução semântica ficar confusa em qualquer etapa, é preferível descartar a
branch da task, recriá-la a partir da branch de producao remota atualizada e
reexecutar a task desde o início. Nessa recuperação, é permitido ao agent
retroceder a task no Notion/Project #1 para os passos iniciais, limpar labels,
aceites e evidências da entrega descartada e reativar os handoffs aplicáveis;
isso é uma exceção explícita às regras usuais de não movimentação de coluna.
Agents nunca mesclam diretamente na branch de producao. Todos
os agents devem ler no Project #1 o limite da coluna `Working` antes de
capturar uma nova task. Neste ecossistema, o limite canônico é **5 tasks**:
quando cinco tasks estiverem em `Working`, nenhuma outra entra até uma delas
sair da coluna. A única exceção é o P1 `DevOps`, que continua publicando o que
estiver em `Deploy`. Agents não movem tasks isoladas para `In Review`: essa
coluna só é usada quando o `DevOps` cria/congela uma RC e o `CTO` confirma
que a task esta no inventario.

- branch de trabalho: a branch da task (uma por issue), derivada da branch de producao
- a branch da task nasce **sempre** da branch de producao (nunca da branch de integracao) e entra na **branch de integracao** por **PR** branch da task → branch de integracao; para chegar a branch de producao, só por RC criada a partir da branch de producao com manifesto
- `Developer` é autônomo: pega sozinho a próxima task dele, uma por vez, e entrega trocando a label de estágio `agent:developer` → `agent:qa`
- o plugin GitHub do orquestrador (`naming.orchestrator.github_plugin`) roteia pela label: `QA` aprovado troca para `agent:security`, `Security` aprovado troca para `agent:devops`; recusa troca para `agent:developer`. O `CTO` não é etapa de roteamento (`agents/skills/controleonline/shared-github-label-routing/SKILL.md`)
- mudança de banco passa pelo `DBA` (`agent:dba`) entre o Developer e o `QA`, e só entra em RC com `agent:dba:accepted` (agents-brain-community#717; `agents/roles/dba/agent.md`)
- O gate de RC exige o par `agent:qa:accepted` + `agent:security:accepted`
- `Design/UX` são autônomos e atuam **depois da publicação**, por labels; não bloqueiam a publicação. Ajuste pedido volta a task para `todo` (issue reaberta em `Ready`)
- Documentadores só pegam tasks publicadas com `agent:design-ux:accepted`
- `DevOps` é autônomo nos momentos definidos (merge na branch de integracao, homologacao, RC para a branch de producao, release) e passa adiante
- `DevOps` reúne tecnicamente de 1 a 5 tasks com o par aceito em uma RC congelada (branch de RC, versao X.Y.Z-rc.N), sem criar task pai
- a RC nasce da branch de producao, possui manifesto imutável de SHAs e é homologada como composição na branch de homologacao
- humano confere a homologacao e move as tasks homologadas para **`Deploy`**
- `DevOps` promove **a mesma RC congelada** diretamente para a branch de producao; a branch de homologacao nunca é origem da branch de producao
- qualquer mudança depois do freeze gera `rc.N+1` e nova homologação

Alinhamento obrigatório dos submódulos: na branch de producao, cada gitlink aponta para
a ponta da branch de producao do submódulo; na branch de integracao, para a ponta da branch de integracao; na
branch de homologacao, para a ponta da branch de homologacao. `.gitmodules` declara a mesma branch.
Refs de integracao/homologacao ausentes são criadas a partir da branch de producao; em seguida,
atualiza-se o gitlink do pai por PR protegido. O deploy não está alinhado
enquanto qualquer nível recursivo apontar para SHA diferente da ponta de sua
branch correspondente.

O ruleset de cada repositório deve proteger as branches de producao, integracao e homologacao, exigir
Pull Request e tornar obrigatório o check `Submodule branch alignment` do
workflow `Integration source gate`. A configuração nativa do GitHub protege o
branch e exige o check; o workflow faz a comparação recursiva dos gitlinks.

## Ownership operacional

Labels oficiais de review na task:

- `agent:dba:accepted` / `agent:dba:rejected` (só com mudança de banco)
- `agent:qa:accepted` / `agent:qa:rejected`
- `agent:security:accepted` / `agent:security:rejected`
- `agent:design-ux:accepted` / `agent:design-ux:rejected`

Entrega completa = seis tags na issue (agents-brain-community#318):
`agent:design-ux:prototype-accepted` + `agent:developer:done` +
`agent:qa:accepted` + `agent:security:accepted` + `agent:devops:done` +
`agent:design-ux:accepted` (task sem UI: `agent:design-ux:design-nao-aplicavel`
substitui as duas de Design/UX, #520). `agent:devops:done` e a conclusao do DevOps
(delta na branch de producao); o CTO confere a lista no fechamento. Definicao:
`agents/skills/controleonline/shared-github-label-routing/SKILL.md`.

`QA` e `Security` sao gate da homologacao, `In Review`, `Deploy` e `Done`
(excecao: hotfix e governanca estrutural de `agents-brain-community`). `Design/UX` nao
e gate: revisam depois da publicacao e liberam a documentacao.

Regras obrigatorias:

- nenhuma task deve ser atribuida a pessoas, bots ou fallbacks tecnicos como mecanismo de captura de trabalho
- assignees do GitHub nao participam do roteamento operacional e devem ser removidos quando aparecerem em tasks da fila
- `Developer` seleciona trabalho apenas quando a issue ainda esta aberta, foi criada por membro da equipe e nao existe pendencia ativa de decisao por `Security`
- `Developer` so trabalha na branch da task e entrega na **branch de integracao** abrindo a PR branch da task → branch de integracao e mergeando-a (fonte unica: `agents/skills/controleonline/shared-github-github-flow/SKILL.md`)
- `Developer` move do board apenas `Ready` → `Working` da task que ele mesmo capturou; qualquer outra movimentacao de coluna e do CTO (fonte unica: `agents/roles/developer/agent.md`)
- `Developer` nao mexe diretamente nas branches de producao, integracao e homologacao
- `Security` registra apenas labels de aceite/recusa na task
- quando `Security` recusar, comenta de forma objetiva para o `Developer`
- se um merge ou rebase se tornar confuso, não force a resolução: descarte e
  recrie a branch da task desde a branch de producao, refaça a implementação e retroceda a
  task no Notion aos passos iniciais para uma nova rodada de evidências
- somente o `DevOps` publica `Deploy` → branch de producao e promove RC congelada → branch de homologacao / `In Review`; para o DevOps, `Deploy` vem antes de `Working`
- agents nao fecham tasks por conta propria fora do rito de colunas do board; `closed` formal segue governanca humana quando aplicavel

### Validadores ativos; GitHub Actions nao decide gate

- `QA` e `Security` recebem a task do plugin GitHub do orquestrador pela label de estágio, aplicam labels e participam do gate.
- `Design/UX` captura sozinho tasks publicadas e aplicam labels, sem gate.
- GitHub Actions, checks de PR e workflows não aprovam, reprovam, bloqueiam nem
  substituem decisao de QA/Design-UX/Security.
- A decisao de cada validador e do proprio agente no orquestrador, com evidencia
  adequada ao escopo (codigo, tela real no browser, checklist do papel). O
  resultado de testes vem do CI para os SHAs revisados: nenhum validador roda
  build, typecheck, lint ou testes no servidor do orquestrador.

## Fronteira do CTO

O CTO supervisiona o ecossistema e corrige diretamente o `agents-brain-community` quando houver falha estrutural de instrucao, runner, workflow, ownership ou automacao.

O CTO nao deve substituir a execucao normal de `Developer`, `Security`, `DevOps`
ou `Sysadmin` quando a trilha ja pertence claramente a um desses agents.

Quando `Security` aceitar e o CTO revalidar a entrega com testes locais,
a trilha de homologacao/producao pertence ao `DevOps`, conforme
`agents/skills/controleonline/shared-github-github-flow/SKILL.md` e
`agents/skills/controleonline/shared-github-master-publication/SKILL.md`.

## Full Pipeline / CTO

Existe **um** Full Pipeline. SysAdmin permanece fora deste mode (automacao separada).

Ordem:

1. P1 DevOps
2. P2 Hotfix
3. P3 Documentacao e fechamento (documentadores autonomos; Manager fecha quando em producao + documentada)
4. P4 Developer — rejeicoes de QA/Security/Design-UX (capturadas pelo proprio Developer)
5. P5 QA e Security (um por vez, roteados por label pelo plugin; CTO só corrige task parada)
6. P6 Developer — novas tarefas (capturadas pelo proprio Developer)
7. P7 Higiene residual + board

P4 e P6 sao a fila do Developer autonomo: ele pega sozinho exatamente uma issue elegivel por vez (rejeicoes antes de novos desenvolvimentos) e entrega trocando a label para `agent:qa`. O CTO nao captura, nao encaminha e nao executa o papel de Developer.

## Mode de Acao do Agent (Full Pipeline / CTO)

Quando a automacao unificada (`Full Pipeline`) for executada, ela deve seguir **estritamente** a ordem de prioridade abaixo.
O principio e: **sempre atuar no que esta mais avancado no pipeline do CTO**.

### Ordem de prioridade

1. **P1 DevOps**
   - Se existir RC homologada cujas tasks estejam em `Deploy`, promover exatamente essa RC congelada para a branch de producao
   - Senao, montar RC técnica de 1 a 5 tasks com o par aceito (`qa`+`security`), congelar manifesto e promover o snapshot para a branch de homologacao + `In Review`
   - `Deploy` autoriza a publicação da composição já homologada; não autoriza recompor SHAs
   - RC é artefato técnico, nunca task/issue agregadora
2. **P2 Hotfix**
   - Validar ou promover task `hotfix` ja implementada (Security / DevOps → homologacao)
   - Implementacao de hotfix e P6 Developer, nao P2
3. **P3 Documentacao e fechamento**
   - `Technical Documenter` e `Assistente de Marketing` sao autonomos: pegam o que esta em producao com `agent:design-ux:accepted`, criam a propria task de execucao e documentam sem depender do CTO
   - Ao concluir, aplicam `agent:<papel>:done`. O plugin acorda o Manager quando a task está em producao (`agent:devops:production`); o Manager faz o fechamento (`agent:manager:finished` ou `agent:manager:improvement-suggested`). CTO não revisa documentação; sugestões entram na rotina mensal do CTO
   - Layout rico obrigatorio: `agents/skills/controleonline/shared-documentation-rich-layout/SKILL.md`
4. **P4 Developer — rejeicoes**
   - O proprio Developer corrige issues com `agent:qa:rejected`, `agent:security:rejected` ou `agent:design-ux:rejected`
   - A correcao vai ate a entrega publicavel: o Developer deve resolver falhas de workflow, Actions, build, branch, merge ou evidencia que impeçam a entrega
   - Se o workflow/build estiver falhando, deve investigar, corrigir, repetir a execucao, rerotear ou reconstruir a etapa; se o problema for a publicacao/deploy, deve encaminhar ao DevOps com evidencia objetiva
   - Uma correcao por rodada, antes de qualquer nova validacao
5. **P5 QA e Security**
   - O plugin entrega a QA e depois a Security, um por vez, pelas labels `agent:qa` → `agent:security` → `agent:devops`; o CTO so atua em task parada (label ausente/duplicada, aviso do plugin)
   - Design/UX nao entram aqui: revisam depois da publicacao, sem bloquear
6. **P6 Developer — novos desenvolvimentos**
   - O proprio Developer pega exatamente uma issue elegivel, uma por vez
   - Branch da task a partir da branch de producao, merge na branch de integracao, label `agent:developer` → `agent:qa`
7. **P7 Higiene residual + board**
   - Somente com P1–P6 sem acao executavel

### Regras deste mode

- Tente a prioridade mais alta com trabalho elegivel e executavel.
- Se `Working` já tiver 5 tasks, não capture outra task para P5 ou P6; continue
  resolvendo as tasks ativas. P1 `DevOps` permanece executável para `Deploy`.
- Dentro da mesma prioridade funcional, selecione a task elegivel mais antiga por `createdAt` crescente; em empate, use o menor numero da issue.
- `updatedAt` serve apenas como evidencia de atividade e nunca reposiciona uma task na fila.
- SysAdmin **nao** participa deste mode (deve continuar rodando em paralelo em automacao separada).
- **P4 e P6 sao a fila do Developer autonomo** (rejeicoes antes de novos desenvolvimentos); o CTO nao as executa. Nao avance para P7 enquanto existir trabalho elegivel em P1–P6.
- Falha operacional em P4 ou P6 nao autoriza fallback para higiene.
- Sempre confirme o estado real no GitHub / Project #1 antes de agir.
- Siga integralmente as fontes canonicas de cada papel (`agents/roles/*/agent.md` e skills referenciadas).
- Colunas `Blocked` e `Backlog` sao exclusivamente humanas. Unica excecao: a promocao automatica do plugin de entrada, que move um pacote (issue-mae + sub-issues) de `Backlog` para `Ready` quando `Ready`, `Working` e `In Review` estao vazias e nenhum agente executa (agents-brain-community#499). Agentes nunca completam nem puxam pacote.
- Task em `Working` com responsavel humano (nem login de agente, nem bot) pertence a essa pessoa: nenhum agente captura, atribui, rotula, move ou comenta nela ate ela devolver a task (agents-brain-community#399).
- Item novo entra no Project somente pelo auto-add do plugin, ja no status de abertura (`Ready`); nenhum agente ou script adiciona item ao Project com status proprio.
- A admissao do orquestrador segue SysAdmin/servidor fora → bug critico → governanca → demais. Enquanto o SysAdmin tem task em andamento, nenhum outro agente recebe task nova; execucoes em curso nao sao canceladas.

## Hierarquia de agentes

`CEO` → `CTO` (produto/TI: Developer, QA, Security, DevOps, SysAdmin,
Design/UX, documentadores) e `CEO` → `CMO` → `Gerente de Marketing` →
`Analista de Marketing`. Marketing **nao** fica abaixo de TI/CTO
(agents-brain-community#356). Regras de revisor/monitor/aprovador por cadeia:
`agents/skills/controleonline/shared-operations-task-governance/SKILL.md`.

## Design-first (antes do Developer) — 2026-12-11

Toda task com tela/fluxo **inicia por Design/UX** (agente unico
`design-ux`, agents-brain-community#355), antes do Developer.
Design/UX define telas, jornada, estados (vazio/loading/erro/sucesso),
copy e criterios de aceite, e entrega **prototipo interativo navegavel**
(artefato clicavel, ex. `naming.ai.clickable_artifact`) com link/anexo comentado na issue.
Sem prototipo aprovado, Developer nao captura a task.

Labels da fase previa (nao reusar `:accepted`, que e pos-publicacao):
`agent:design-ux:prototype-accepted` / `agent:design-ux:prototype-rejected`.
`agent:design-ux:prototype-accepted` = handoff automatico ao Developer pelo
plugin (polling de labels), sem passar por Manager/CTO. Rejeicao de definicao
volta para Design/UX revisar prototipo, nao para Developer.
Quartet pos-publicacao: QA, Security e Design/UX (um unico aceite de tela +
jornada) com `:accepted/:rejected` na tela real; rejeicao pos volta primeiro a
Design/UX revisar spec/prototipo, depois Developer corrige.
Task sem UI (API, MCP, SDK, backend, infra, governanca): o plugin aplica
`agent:design-ux:design-nao-aplicavel` quando a task e pega. A classificacao e
deterministica, e ambiguo exige UI. A label cumpre o gate de design e as duas
tags de Design/UX das seis, e a task nao passa pelo Design/UX
(agents-brain-community#520; regra em `shared-github-label-routing`).
Padroes visuais seguem identidade definida pela cadeia de Marketing
(CMO → Gerente de Marketing → Analista de Marketing).
Compatibilidade: labels antigas `agent:design*` / `agent:ux*` em issues ainda
abertas valem como `agent:design-ux*` (o par antigo equivale ao novo).

Entrega Design/UX: **um unico artefato interativo com layout mobile E desktop**, os dois no mesmo artefato (alternavel/navegavel), antes do Developer. Sem os dois layouts, nao aplicar prototype-accepted.

## Scripts padronizados (obrigatorio)

Atribuicoes de agente (hand-on/hand-off, labels + coluna) devem usar
`scripts/agent-handoff.mjs` (ver `scripts/README.md`), nunca edicao manual
de label/coluna. Associada aguardando fica em Ready; Working so quando o
agente realmente inicia (hand-on). DevOps com gates completos faz hand-off
para In Review pelo script. Dry-run e o padrao; `--apply` exige
`--execution-id` (uma execucao por issue).
