# Roteamento por labels (plugin do orquestrador)

## Overview

Fonte canônica de **como uma task passa de um agente para o próximo**
(`<OWNER>/agents-brain-community#307`).

O próprio agente que termina a etapa grava o próximo estágio **na issue do
GitHub, via label**. O plugin GitHub de sincronia do orquestrador
(`naming.orchestrator.github_plugin` do `config/ecosystem.config.resolved.json`, no fork
do orquestrador em `naming.orchestrator.fork_repository`,
`packages/plugins/plugin-github-issues`) lê essa label e entrega a mesma task
do orquestrador ao agente certo, reabrindo-a e acordando-o.

- O roteamento **não** passa pelo Manager/CTO.
- O roteamento **não** usa a coluna Status do Project #1 nem assignee, **exceto** as colunas de deploy: `Deploy HLG` aciona o DevOps para homologação e `Deploy` aciona o DevOps para produção (abaixo).
- Nenhum agente cria "task de entrega para o CTO" só para que alguém encaminhe.
- Só o plugin troca o responsável da task no orquestrador.

## Labels de estágio e labels de decisão

| Tipo | Formato | Efeito no plugin |
| --- | --- | --- |
| Estágio | `agent:<url-key>` (ex.: `agent:qa`) | roteia a task para o agente com esse url key, nome ou role |
| Decisão | `agent:<papel>:accepted`, `agent:<papel>:rejected`, `agent:<papel>:done` | **não** roteia; é evidência/histórico |

Regra de ouro: **a issue tem no máximo uma label de estágio por vez.** Ao
concluir, o agente remove a própria label de estágio e adiciona a próxima na
mesma operação. Se duas labels de estágio ficarem na issue, o plugin roteia
pela primeira que encontrar e o fluxo fica ambíguo.

## Mapa label → agente (orquestrador)

O plugin usa `routing.agentLabelPrefix = "agent:"` e resolve o restante pelo
url key do agente:

| Label de estágio | Agente no orquestrador (url key) |
| --- | --- |
| `agent:developer` | Developer (`developer`) |
| `agent:dba` | DBA (`dba`), só em tarefa com mudança de banco (#717) |
| `agent:qa` | QA (`qa`) |
| `agent:security` | Security (`security`) |
| `agent:devops` | DevOps (`devops`) |
| `agent:design-ux` | Design/UX (`design-ux`); `agent:design`/`agent:ux` legados também |
| `agent:cmo` | CMO (`cmo`) |
| `agent:marketing-manager` | Gerente de Marketing (`gerente-de-marketing`) |
| `agent:marketing-analyst` | Analista de Marketing (`analista-de-marketing`); `agent:marketing` legado também |
| `agent:technical-documenter` | Technical Documenter (`technical-documenter`) |
| `agent:marketing-assistant` | Assistente de Marketing (`assistente-de-marketing`), sob o Gerente de Marketing; `agent:tutorial-assistant` legado também (#384) |
| `agent:sysadmin` | SysAdmin (`sysadmin`) |
| `agent:manager` | Manager (`manager`): revisão pós-produção e documentação (issue já fechada) |

## Máquina de estados (task comum)

| Agente termina | Resultado | Remove | Adiciona | Plugin entrega a |
| --- | --- | --- | --- | --- |
| (entrada) | issue em `Ready` importada pelo plugin | — | — (agente default do plugin) | Developer |
| Developer | entrega publicada (`DELIVERY_PROOF:`) | `agent:developer` | `agent:developer:done` + `agent:qa` | QA |
| Developer | entrega com mudança de banco (#717) | `agent:developer`, `agent:dba:rejected` | `agent:developer:done` + `agent:dba` | DBA |
| DBA | aceito | `agent:dba`, `agent:dba:rejected` | `agent:dba:accepted` + `agent:qa` | QA |
| DBA | devolvido com a proposta pronta | `agent:dba` | `agent:dba:rejected` + `agent:developer` | Developer |
| QA | aprovado | `agent:qa` | `agent:qa:accepted` + `agent:security` | Security |
| QA | recusado | `agent:qa` | `agent:qa:rejected` + `agent:developer` | Developer |
| Security | aprovado | `agent:security` | `agent:security:accepted` + `agent:devops` | DevOps |
| Security | recusado | `agent:security` | `agent:security:rejected` + `agent:developer` | Developer |
| Developer | correção de recusa entregue | `agent:developer`, decisões da entrega anterior (inclusive `agent:devops:done`) | `agent:developer:done` + `agent:qa` | QA |
| humano/board | move task aprovada para `Deploy HLG` | — | — (a coluna é o gatilho) | DevOps (RC → branch de homologação) |
| DevOps | RC congelada publicada na branch de homologação | `agent:devops` (so depois de mover a coluna) | — (DevOps move a task para `In Review`, para o humano) | — |
| humano | move para `Deploy` | — | `agent:devops` | DevOps |
| DevOps | delta publicado na branch de produção | `agent:devops` | `agent:devops:done` (conclusão do DevOps) | — |
| Design/UX | protótipo aprovado (design-first) | `agent:design-ux` | `agent:design-ux:prototype-accepted` + `agent:developer` | Developer |
| Plugin (sem agente) | task sem UI admitida (#520) | — | `agent:design-ux:design-nao-aplicavel` (decisão, não roteia) | estágio real (Developer, ou regra de repositório) |
| Design/UX | protótipo a revisar | — | `agent:design-ux:prototype-rejected` | Design/UX |
| Design/UX | ajuste pedido pós-publicação | `agent:design-ux` | `agent:design-ux:rejected` + `agent:developer` | Developer |
| Technical Documenter | documentação da task concluída | `agent:technical-documenter` | `agent:technical-documenter:done` | — (o plugin acorda o Manager quando a task também tem `agent:devops:production`) |
| Assistente de Marketing | tutorial da Central de Ajuda publicado | `agent:marketing-assistant` | `agent:marketing-assistant:done` | — |
| Assistente de Marketing | task de marketing entregue | `agent:marketing-assistant` | `agent:marketing-assistant:delivered` + `agent:marketing-manager` | Gerente de Marketing |
| Gerente de Marketing | entrega do Assistente aprovada / recusada | `agent:marketing-manager` | `agent:marketing-assistant:accepted` / `:rejected` + `agent:marketing-assistant` | — / Assistente de Marketing |
| DevOps | task publicada em produção | — | `agent:devops:production` + `agent:technical-documenter` e **issue fechada** (card em `Done`, CON-1741) | Technical Documenter (issue já fechada) |
| Plugin (sem agente) | `agent:technical-documenter:done` + `agent:devops:production`, sem `agent:manager:finished` nem `:improvement-suggested` | — | `agent:manager` (wake único) | Manager |
| Manager | sem retrabalho relevante (fechamento) | `agent:manager` | `agent:manager:finished` (issue já fechada) | — |
| Manager | com retrabalho (relatório de melhoria) | `agent:manager` | `agent:manager:improvement-suggested` (issue segue fechada) | — |

O dual-gate QA + Security continua obrigatório antes de RC/homologação/`Deploy`:
ele é cumprido em sequência (QA → Security), e o DevOps só recebe a task com
`agent:qa:accepted` + `agent:security:accepted` na issue. Hotfix segue a
exceção já definida em `shared-github-github-flow/SKILL.md`.

Rede de seguranca do plugin (fork do orquestrador #272, agents-brain-community#527): com
todos os gates aplicaveis prontos (`agent:design-ux:prototype-accepted` ou
`agent:design-ux:design-nao-aplicavel`, `agent:developer:done`,
`agent:qa:accepted`, `agent:security:accepted`), sem `agent:devops:done` e
fora de `Backlog`/`Blocked`/`In Review`/`Deploy`/`Done`, o plugin roteia a
task ao DevOps mesmo sem a label `agent:devops` — o handoff nao depende de o
Security lembrar da label, e task sem dono nao volta ao Developer pela regra
de repositorio. Ao receber por essa rede, o DevOps executa a homologacao
(RC unica das elegiveis → branch de homologacao == tip → validar → mover
`In Review` → remover `agent:devops`); estar em `Working` e o gatilho, nao
motivo de espera nem de `blocked` (#534). Prioridade dos workers: SysAdmin > CTO > DevOps > demais
(`config/board.json` admission.stages); estagio SysAdmin/CTO vence o DevOps.

Security só entra depois da decisão do QA: nenhuma automação aplica `agent:security` antes de `agent:qa:accepted`
(agents-mcp#320). O antigo `sync-review-pair`, que completava o par QA +
Security assim que `agent:qa` existia, foi removido; o colapso de estágios
duplicados (`collapsePipelineStages`) mantém `agent:security` somente quando
`agent:qa:accepted` já está na issue e, sem essa decisão, devolve a task ao QA.

**Documentação só depois de `Done` (regra do dono, Kim, 2026-12-28 20:14; CON-1741):**
"A documentação é feita quando já está na coluna de Done." Publicou em produção
(`agent:devops:production`), o DevOps fecha a issue na mesma rodada e o card vai
para `Done` (R12). A documentação acontece depois, na issue fechada; nenhuma
label ou etapa de documentação reabre a issue, a mantém aberta ou tira o card de
`Done`.

Depois da publicação, Design/UX e documentadores recebem do plugin as issues
publicadas (regra em `shared-operations-issue-queue-discovery`, template
pós-publicação); nenhum deles busca task por conta própria. Ao concluir a documentação, o documentador troca
`agent:technical-documenter` por `agent:technical-documenter:done` e **não** envia a
task ao CTO. A recusa de Design/UX usa o roteamento: `agent:design-ux:rejected` +
`agent:developer` devolve a task ao Developer.

## Mudança de banco — etapa do DBA (agents-brain-community#717)

Regra do dono (31/12/2026): toda criação ou mudança no banco passa pelo DBA,
depois do Developer e antes de QA e Security. Tarefa sem banco não passa por ele.

- **O que conta:** arquivo em `migrations/`, mudança no mapeamento do Doctrine e SQL
  que cria ou altera estrutura, nos repositórios `api-*`. Teste e documentação não
  contam.
- **Quem aplica:** o plugin do orquestrador. A cada rodada ele lê os arquivos dos
  PRs atualizados e põe `agent:dba` na issue que o PR cita (`Closes #1`,
  `repo#1` ou a branch `task-N`), com um comentário (issue 416 do fork,
  `database-review.ts`). O Developer que já sabe da mudança põe a label na entrega.
- **PR sem issue não recebe label.** Cite a issue no PR.
- **Espera:** com `agent:developer` na issue, `agent:dba` só guarda a pendência. Sem
  ela, QA, Security e DevOps esperam o DBA. É a única exceção a uma label de
  estágio por vez.
- **Depois do aceite:** arquivo de banco alterado de novo pede nova revisão.
  Correção de QA ou Security que não toca o banco mantém `agent:dba:accepted`.
- **Gate:** `agent:dba` ou `agent:dba:rejected` deixa os gates incompletos, e o
  plugin não entrega a tarefa ao DevOps. Além disso, `rc-release.mjs` lê os commits
  da RC e recusa mudança de banco sem `agent:dba:accepted`, mesmo sem label.
- **Seis tags:** continuam seis. Com revisão pendente, `agent:dba:accepted` também
  falta.

## Fechamento (Manager e rotina mensal do CTO)

Gatilho: a task está **em produção** (`agent:devops:production`) **e** documentada
(`agent:technical-documenter:done`). O plugin só aplica `agent:manager` (sem wake) e
nunca mexe em `Backlog` nem `Blocked`. O Manager roda **uma vez por semana, em lote**
(rotina do orquestrador, `paperclip.efficiency.manager_weekly_cron`) e fecha todas as
issues com `agent:manager` (agents-brain-community#407). Implementação do gatilho:
issue #162 do fork do orquestrador (CON-1162); governança: `<OWNER>/agents-brain-community#369` (CON-1161).

O Manager faz o fechamento. Ele
lê os comentários da issue (entrega, pareceres de QA/Security/DevOps, Design/UX
e documentação) e avalia se houve retrabalho relevante.

A issue já está fechada e em `Done` desde a produção (CON-1741); o Manager não
reabre nem segura issue.

- **Sem retrabalho relevante:** troca `agent:manager` por `agent:manager:finished`
  e comenta o fechamento em inglês (se a issue ainda estiver aberta, fecha).
- **Com retrabalho:** troca `agent:manager` por `agent:manager:improvement-suggested`
  e publica o relatório de melhoria **na própria issue** (em inglês), sem reabri-la. Sem nova rota: o Manager não reatribui a task.
- **Rotina mensal do CTO:** lê as issues com `agent:manager:improvement-suggested`,
  decide sobre cada relatório e troca `agent:manager:improvement-suggested` por
  `agent:cto:concluded` (a issue já está fechada).

Regras:

- Labels de fechamento são **decisão**, não estágio: não roteiam (`agent:<papel>:<estado>`).
- Nenhum agente pede retrabalho ao Developer por meio do Manager; retrabalho vira
  relatório de melhoria. Recusa de QA/Security/Design-UX continua no roteamento acima.

## Entrega completa — seis tags (agents-brain-community#318)

Uma issue só está **completa** quando carrega as seis labels abaixo, todas
exatas (sem equivalência, sem label legada no lugar):

1. `agent:design-ux:prototype-accepted` — Design/UX aprovou o protótipo antes do Developer (task sem UI: `agent:design-ux:design-nao-aplicavel` cumpre esta e a 6, ver seção abaixo)
2. `agent:developer:done` — Developer publicou a entrega (`DELIVERY_PROOF:`)
3. `agent:qa:accepted` — QA aprovou
4. `agent:security:accepted` — Security aprovou
5. `agent:devops:done` — DevOps publicou o delta na branch de produção; é a conclusão do DevOps
6. `agent:design-ux:accepted` — Design/UX aprovou a tela publicada

Faltando qualquer uma, a issue está **incompleta**. A lista vive em código em
`workers/automate/project/complete-delivery.mjs` e é travada pelo teste
`tests/complete-delivery-tags.test.mjs`.

Quem aplica: cada papel grava a própria label ao concluir (tabela acima).
`agent:developer:done` e `agent:devops:done` são labels de decisão: não
roteiam. Em correção de recusa, o Developer remove as decisões da entrega
anterior, inclusive `agent:devops:done`, e grava `agent:developer:done` de novo;
`agent:design-ux:prototype-accepted` permanece.

Quem confere no fechamento: o **CTO**. Ele só fecha a issue (ou marca `Done`)
com as seis tags presentes; issue aberta com as seis está completa e deve ser
fechada por ele. Consulta sem ambiguidade, somente leitura:

```bash
npm run delivery-audit -- --repo <OWNER>/<repo>
```

O script lista as issues abertas em **Completas** e **Incompletas**, com as
tags que faltam. No GitHub, a busca equivalente das completas é
`is:issue is:open label:"agent:design-ux:prototype-accepted" label:"agent:developer:done" label:"agent:qa:accepted" label:"agent:security:accepted" label:"agent:devops:done" label:"agent:design-ux:accepted"`.

## Software interno — repositórios do CTO (agents-brain-community#435)

Os repositórios de `paperclip.governance_repositories` entram pelo CTO (regra
de repositório do plugin), mas a regra de repositório vale **só para a
entrada**:

- **Software interno** (todos, menos o `agents-brain-community`: fork do
  orquestrador, monitor, cofre etc.) segue a **esteira normal**. O CTO entrega
  como Developer (`agent:developer:done` + `agent:qa`); a label de estágio sem
  sufixo vence a regra de repositório no plugin (fork do orquestrador, #224) e a task passa
  por QA → Security → DevOps. O fechamento exige as **seis tags** acima
  (repositório sem UI: `agent:design-ux:design-nao-aplicavel`).
- **Sem revisão humana (dono, 22/12/2026):** task de governança não fica em
  `In Review` nem em `Deploy`. Entra em `Working` e o DevOps publica direto em
  produção na mesma rodada, sem homologação nem janela de domingo; o card vai
  de `Working` para `Done` (agents-brain-community#592).
- **Colunas de deploy vencem a regra de repositório (#570):** task aberta em
  `Deploy HLG`/`Deploy` sem label de estágio vai ao DevOps pela regra
  `project_column`, nunca de volta ao dono do repositório (fork do
  orquestrador #314). `In Review` continua coluna humana: em software interno
  o DevOps **mantém `agent:devops`** em `In Review` até aplicar
  `agent:devops:done` + `agent:devops:production`; sem a label a regra de
  repositório devolve a task ao CTO.
- **`agents-brain-community`** é a única exceção: publicação de governança
  direta pelo CTO (papel do CTO, seção **Excecao `agents-brain-community`**),
  sem QA, Security ou Design/UX.

Repositório novo nessa lista precisa das labels `agent:*` (sincronize a partir
de um repositório de produto) antes da primeira entrega.

## Task sem UI — `agent:design-ux:design-nao-aplicavel` (agents-brain-community#520)

Ordem do dono (2026-12-19). Nem toda task tem cliente/tela: API, MCP, SDK,
módulo de backend, infra e governança não têm. Antes, essas tasks iam ao
Design/UX (último estágio da admissão) só para receber
`agent:design-ux:prototype-accepted` "sem tela" e esperavam a fila inteira.

- **Quem aplica:** o plugin GitHub do orquestrador, quando a task é **pega**
  (admitida/importada de `Ready`, ou de `Working` sem pessoa). A classificação é
  determinística (`packages/plugins/plugin-github-issues/src/design.ts` do fork,
  issue #268 do fork do orquestrador). Ele grava `agent:design-ux:design-nao-aplicavel` na issue e
  explica o motivo em um comentário. Nenhum agente precisa aplicar a label.
- **Classificação, em ordem:**
  1. label de Design/UX já presente → o Design/UX decide;
  2. sinal de UI (repositório `ui-*`/`app-*`/`wp-*`/`react-native-*`, label
     `ui`/`ux`/`frontend`, palavra de tela no título) → **exige protótipo**;
  3. sinal sem UI (repositório `api-*`, `*-mcp`, `*-sdk*`, `php-*`, `sped-*`,
     `ops-*`, `agents-brain-community`; label `backend`/`api`/`mcp`/`infra`/`governanca`;
     título `[governanca]`, `deps:`, `bump:`) → `not-applicable`;
  4. **ambíguo exige UI** (fail-safe): sem label, segue o design-first.
- **Efeito:** é label de **decisão** e não roteia. Ela cumpre o gate de design
  (equivale ao protótipo aceito) e a task segue para o estágio real (Developer,
  ou regra de repositório). Task com UI continua exigindo
  `agent:design-ux:prototype-accepted`. `agent:design-ux:prototype-rejected`
  anula a dispensa.
- **Seis tags:** para task com `agent:design-ux:design-nao-aplicavel`, ela substitui
  `agent:design-ux:prototype-accepted` e `agent:design-ux:accepted`. As outras
  quatro (`agent:developer:done`, `agent:qa:accepted`, `agent:security:accepted`,
  `agent:devops:done`) continuam obrigatórias (`classifyDelivery` em
  `complete-delivery.mjs`). Busca das completas sem UI:
  `is:issue is:open label:"agent:design-ux:design-nao-aplicavel" label:"agent:developer:done" label:"agent:qa:accepted" label:"agent:security:accepted" label:"agent:devops:done"`.
- **Colunas:** nada muda. A label nunca move coluna. QA → Security → DevOps
  monta a RC com o par aceito → CTO move para `In Review` → humano move para
  `Deploy`. `In Review`, `Deploy`, `Backlog` e `Blocked` continuam humanos.
- **Retroativo:** o plugin aplica a label uma vez nas tasks já vinculadas,
  abertas, em `Ready` ou `Working` sem pessoa. Nunca em `Backlog`, `Blocked`,
  `In Review` nem nas colunas de deploy.
- **Erro de classificação:** remova a label e adicione `agent:design-ux`, ou
  `agent:design-ux:prototype-rejected`. O plugin não recoloca uma label removida
  por pessoa.

## Como aplicar a transição

Faça a troca em **uma única chamada**, para nunca deixar a issue com zero ou
duas labels de estágio:

```bash
# lê as labels atuais, troca o estágio e grava a lista inteira de uma vez
labels=$(gh api repos/<OWNER>/<repo>/issues/<n> --jq '[.labels[].name]')
next=$(jq -c --arg drop 'agent:developer' --arg add 'agent:qa' \
  '[.[] | select(. != $drop)] + [$add] | unique' <<<"$labels")
gh api -X PUT repos/<OWNER>/<repo>/issues/<n>/labels --input - <<<"{\"labels\":$next}"
```

Depois da troca:

1. comente na issue a evidência da etapa (para o Developer, o bloco
   `DELIVERY_PROOF:`; para validadores, o parecer);
2. encerre o próprio run no orquestrador normalmente (`done`), **sem** reatribuir
   a task, sem criar task de entrega para o CTO e sem mover coluna;
3. o plugin reatribui a mesma task ao próximo agente e o acorda.

## Espera externa = impedimento (agents-brain-community#591)

Regra do dono (Kim, 22/12/2026): tudo o que depende de algo externo vai para
impedimento no orquestrador e no GitHub, sem travar a fila.

- Externo é qualquer coisa fora do alcance do agent na rodada: outra empresa, o
  dono ou outra pessoa, credencial, liberação de API, outra task/fila, outro
  repositório ou agent de destino não despachável.
- O agent marca a própria task como **`blocked` no orquestrador**, com o
  bloqueador descrito (o que falta, de quem, como conferir). O plugin leva o
  card para a coluna **`Blocked`** do Project #1 (transição `blocked → Blocked`
  a partir de `Ready`, `Working` e `Deploy HLG`). O agent não move o card.
- Task `blocked` não ocupa vaga da fila e não é religada sozinha a cada rodada.
  Proibido: rodada vazia esperando, devolver a task a outro agent só para
  esperar, ou deixar a task em `in_progress`/`todo` aguardando.
- Fim do bloqueio: quem resolveu move o card de `Blocked` para `Ready`; o plugin
  reativa a task e acorda o agent dono.
- Isso não autoriza labels `agent:*:blocked` (continuam proibidas) nem mexer
  em card que outra pessoa pôs em `Blocked`.

### Nada a esperar = não fica `blocked` (agents-brain-community#663)

`blocked` é só para quem ainda espera algo. Task cujo trabalho acabou, ou cuja
pendência já mora em outra task, é encerrada pelo dono dela na mesma rodada:

- **Pendência em outra task:** se o que falta (prevenção, decisão, fornecedor)
  já está registrado numa task-mãe ou de causa raiz, a filha conclui como
  `done` com link para ela. Quem fica `blocked` é a task-mãe.
- **Task substituída:** quem cria a task substituta (nova versão, novo escopo,
  mesmo objetivo) cancela a antiga como `cancelled`, com link para a nova,
  preservando o histórico. Para issue externa já vinculada vale a regra
  **Uma task por issue** de `shared-operations-agent-handoff-governance`.
- **Execução de rotina:** execução `blocked` de rotina arquivada, ou de rotina
  que já gerou execução posterior concluída, vira `cancelled`. O orquestrador
  deve fazer isso sozinho (correção no fork: issue 374 do repositório do
  orquestrador); até lá, o agent
  dono da execução nova cancela a antiga ao concluir.

## Espera de pipeline: disparar, agendar monitor e sair (agents-brain-community#651)

Medido em 27/12/2026: 71% do tempo das rodadas do DevOps (814 de 1150 min, de
24 a 27/12) era espera dentro da rodada (`sleep`, `gh run watch`, laços de
`gh run view`), com 18 estouros de 30 min. Com execução única no servidor,
essa espera segura a vaga de todos os agentes.

- CI, deploy, publicação no Packagist/npm e health de URL **não são espera
  externa**: são o pipeline do próprio agent. Não vão para `blocked`.
- Fluxo: dispare (merge, tag, push, `workflow_dispatch`) e anote o run/versão
  esperado → agende o monitor da task (`PATCH /api/issues/{id}` com
  `executionPolicy.monitor` = `nextCheckAt` 5 a 15 min à frente,
  `kind: external_service`, `serviceName` = workflow, `externalRef` = URL do
  run, `maxAttempts`) → **encerre a rodada** com a task `in_progress`.
- No despertar `issue_monitor_due`: confira **uma vez** (`gh run view`,
  `gh pr checks` sem `--watch`, uma leitura do Packagist/npm/URL). Terminou:
  siga o rito. Não terminou: reagende o monitor e saia. Falhou: trate a falha.
- Proibido dentro da rodada: `sleep` acima de 20 s, `gh run watch`,
  `gh pr checks --watch`, laço de polling (`for`/`while`/`until` com `sleep`).
  Build, typecheck, lint e testes continuam só no CI.
- Agrupe: vários merges do mesmo repositório antes de um único deploy; uma
  leva/RC por repositório.
- Não conflita com #639: este monitor é para espera curta de pipeline, nunca
  para esperar a janela de produção.

## Máquina de estados do board — fonte única (fork do orquestrador #348)

As regras de coluna, teto, admissão e hand-on/hand-off do board **não** são
mais inferidas em vários pontos: uma função pura decide tudo a partir do estado
lido (coluna, labels, execução vinculada, configuração) e uma camada separada
aplica. O código fica no fork do orquestrador, em
`packages/plugins/plugin-github-issues/src/board-machine.ts` (`BOARD_RULES`,
`decideBoard`, `checkInvariants`), com um teste nomeado por regra
(`tests/board-machine-rules.spec.ts`), os desvios históricos
(`board-machine-history.spec.ts`) e a simulação do board inteiro
(`board-machine-simulation.spec.ts`). A máquina roda em `boardMachine.mode:
"enforce"` na configuração do conector; `"shadow"` é o rollback (só log).

| Regra | O que a máquina garante |
| --- | --- |
| R01 | Board andando = colunas do GitHub `Ready → Working → In Review`; métrica interna nunca é resultado. |
| R02 | Uma execução por issue; falha reabre a mesma. |
| R03 | Só o plugin atribui; `Working` não é fila: atribuído aguardando fica `Ready`. |
| R04 | Hand-on de todo worker, exceto DevOps, move para `Working` (nunca captura task humana, `Backlog`, `Blocked` ou coluna humana). |
| R05 | Uma vez em `Working`, fica até `In Review` (exceção: R17). |
| R06 | Pipeline Design/UX → Developer → DBA (só com mudança de banco) → QA → Security → DevOps; rejeição volta ao Developer limpando os gates seguintes. |
| R07 | Gates completos acordam o DevOps na mesma rodada; hand-off do DevOps sem `devops:production` vai para `In Review`, nunca `Done`. |
| R08 | Teto de simultâneas (campo do Project, hoje 5) contando as execuções de agente na coluna `Working`; Deploy, SysAdmin e card de pessoa sem task de agente viva (R15) fora do teto; abaixo do teto, repõe (ordem de 29/12). |
| R09 | Prioridade SysAdmin > CTO > DevOps; governança antes do resto, salvo servidor fora; blocos por módulo. |
| R10 | `Backlog`, `Blocked` e colunas humanas intocáveis; `In Review` nunca reroteado nem devolvido a `Ready`. |
| R11 | Regra de publicação vigente vem da configuração, com expiração explícita. |
| R12 | `Deploy` só DevOps; produção → `Done`. |
| R13 | Cota estourada para sem girar e retoma a mesma execução. |
| R14 | Issue nova nasce em `Backlog`; auto-add nunca reseta coluna. |
| R15 | Task humana em `Working` capturada: parar e avisar o dono. |
| R16 | Agente só com o GitHub App da organização; login pessoal é desvio. |
| R17 | Task `in_review` estacionada no próprio estágio (monitor futuro, sem run, sem dono humano) não ocupa vaga e sai de `Working` para `Ready`. |

Uso pelos agentes:

- Esta tabela e o código são a fonte. Texto de papel ou skill que descreva
  teto, coluna ou admissão de outro jeito está errado: aponte para cá e
  corrija pelo fluxo de release, não acrescente regra paralela.
- Mudança de regra de board = PR no fork alterando `BOARD_RULES`, o teste
  nomeado e a simulação, nunca patch no plugin rodando.
- Desvio no board é invariante quebrado com a regra nomeada: cada ciclo o
  plugin registra `board-machine` com as violações de `checkInvariants`
  (ex.: `R08-ceiling-counts-whole-working-column`). Ao relatar desvio, cite a
  regra.

## Mecanismo único de roteamento

O plugin GitHub do orquestrador (`naming.orchestrator.github_plugin`) é o **único** mecanismo de roteamento
(`<OWNER>/agents-brain-community#319`). A entrada também é dele: a issue em `Ready`
vira task do orquestrador com o agente default (Developer), sem label semeada por
script. O antigo `agent-flow-sync.mjs` (one-shot, `FLOW_DRY_RUN=true` por
padrão, sem agendamento) foi aposentado. Não recrie script, workflow ou rotina
paralela de roteamento: o que faltar vira correção no plugin do fork
(`fork-plugins/packages/plugins`), configurável e visível no painel.

## Quando o plugin não roteia

Se a task não chegar ao próximo agente (health do plugin com aviso, label com
nome desconhecido, agente pausado), o agente **não** devolve a task ao CTO
para roteamento. Registre `NEXT_ACTION` na issue com a label aplicada e o
aviso observado. O CTO atua só como exceção (falha do plugin, conflito,
bloqueio), não como etapa da esteira.

## Configuração exigida no plugin (board)

A configuração do plugin é exclusiva do board (humano). Para este fluxo:

- `routing.agentLabelPrefix`: `agent:`;
- `routing.labelsWake`: `true` e `runMode`: `symphony_compatible` (label
  reatribui, reabre a rodada concluída e acorda o agente);
- `routing.reviewerAgent`: **vazio**. Um reviewer (por exemplo `Manager`/`CTO`)
  vira estágio de revisão de toda task importada e faz a task voltar ao CTO ao
  final de cada etapa — exatamente o gargalo que este fluxo remove.
  Esvaziar o campo só vale para os handoffs seguintes: as tasks que já
  receberam a etapa continuam com ela (abertas e fechadas, que podem
  reabrir). Limpe cada uma com `executionPolicy: null` e confira por
  readback. Task em `in_review` com a etapa ativa volta para `in_progress`
  nessa limpeza: restaure o status anterior (agents-brain-community#511);
- `routing.rules`: `project_column Deploy HLG → DevOps` (homologação) e
  `project_column Deploy → DevOps` (produção, autorização humana);
- `routing.rules` de repositório (vêm antes do design-first; label de estágio
  sem sufixo, como `agent:qa`, continua movendo a task): `<OWNER>/api-* →
  Developer` (API e todos os módulos de backend pulam o Design/UX, dono
  2026-12-18) e as regras exatas dos repositórios do CTO (`agents-brain-community`, fork do
  orquestrador, C3PO, TeamPass). `*` é curinga no nome do repositório (não
  cruza `/`), então repositório novo `api-*` já entra sem configurar; regra
  exata vence a com curinga. `ui-*` e `app-*` seguem o design-first (Design/UX
  antes do Developer);
- `reopenStatuses`: `Deploy HLG` e `Deploy`; `project.columns` inclui
  `Deploy HLG`, para task ainda sem link importar direto para o DevOps;
- regra de coluna de status reopen vence label de estágio antiga: mover para
  `Deploy HLG`/`Deploy` ativa/reabre a task e acorda o DevOps mesmo se a label
  ainda for de outro papel, e task já parada na coluna dispara quando a regra
  entra na configuração, sem duplicar em sync repetido.
