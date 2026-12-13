# Roteamento por labels (plugin Paperclip)

## Overview

Fonte canônica de **como uma task passa de um agente para o próximo**
(ControleOnline/agents-mcp#307).

O próprio agente que termina a etapa grava o próximo estágio **na issue do
GitHub, via label**. O plugin de sincronia do Paperclip
(`paperclip.github-issues`, em `ControleOnline/paperclip`,
`packages/plugins/plugin-github-issues`) lê essa label e entrega a mesma task
Paperclip ao agente certo, reabrindo-a e acordando-o.

- O roteamento **não** passa pelo Manager/CTO.
- O roteamento **não** usa a coluna Status do Project #1 nem assignee, **exceto** as colunas de deploy: `Deploy HLG` aciona o DevOps para staging e `Deploy` aciona o DevOps para produção (abaixo).
- Nenhum agente cria "task de entrega para o CTO" só para que alguém encaminhe.
- Só o plugin troca o responsável da task no Paperclip.

## Labels de estágio e labels de decisão

| Tipo | Formato | Efeito no plugin |
| --- | --- | --- |
| Estágio | `agent:<url-key>` (ex.: `agent:qa`) | roteia a task para o agente com esse url key, nome ou role |
| Decisão | `agent:<papel>:accepted`, `agent:<papel>:rejected`, `agent:<papel>:done` | **não** roteia; é evidência/histórico |

Regra de ouro: **a issue tem no máximo uma label de estágio por vez.** Ao
concluir, o agente remove a própria label de estágio e adiciona a próxima na
mesma operação. Se duas labels de estágio ficarem na issue, o plugin roteia
pela primeira que encontrar e o fluxo fica ambíguo.

## Mapa label → agente (Paperclip)

O plugin usa `routing.agentLabelPrefix = "agent:"` e resolve o restante pelo
url key do agente:

| Label de estágio | Agente Paperclip (url key) |
| --- | --- |
| `agent:developer` | Developer (`developer`) |
| `agent:qa` | QA (`qa`) |
| `agent:security` | Security (`security`) |
| `agent:devops` | DevOps (`devops`) |
| `agent:design-ux` | Design/UX (`design-ux`); `agent:design`/`agent:ux` legados também |
| `agent:cmo` | CMO (`cmo`) |
| `agent:marketing-manager` | Gerente de Marketing (`gerente-de-marketing`) |
| `agent:marketing-analyst` | Analista de Marketing (`analista-de-marketing`); `agent:marketing` legado também |
| `agent:technical-documenter` | Technical Documenter (`technical-documenter`) |
| `agent:tutorial-assistant` | Tutorial Assistant (`tutorial-assistant`) |
| `agent:sysadmin` | SysAdmin (`sysadmin`) |

## Máquina de estados (task comum)

| Agente termina | Resultado | Remove | Adiciona | Plugin entrega a |
| --- | --- | --- | --- | --- |
| (entrada) | issue em `Ready`/`Working` sem label de estágio | — | `agent:developer` (flow-sync) | Developer |
| Developer | entrega publicada (`DELIVERY_PROOF:`) | `agent:developer` | `agent:qa` | QA |
| QA | aprovado | `agent:qa` | `agent:qa:accepted` + `agent:security` | Security |
| QA | recusado | `agent:qa` | `agent:qa:rejected` + `agent:developer` | Developer |
| Security | aprovado | `agent:security` | `agent:security:accepted` + `agent:devops` | DevOps |
| Security | recusado | `agent:security` | `agent:security:rejected` + `agent:developer` | Developer |
| Developer | correção de recusa entregue | `agent:developer`, decisões da entrega anterior | `agent:qa` | QA |
| humano/board | move task aprovada para `Deploy HLG` | — | — (a coluna é o gatilho) | DevOps (RC → `staging`) |
| DevOps | RC congelada publicada em `staging` | `agent:devops` | — (task fica em `In Review` para o humano) | — |
| humano | move para `Deploy` | — | `agent:devops` | DevOps |
| DevOps | delta publicado em `master` | `agent:devops` | — (pré-publicação encerrada) | — |
| Design/UX | protótipo aprovado (design-first) | `agent:design-ux` | `agent:design-ux:prototype-accepted` + `agent:developer` | Developer |
| Design/UX | protótipo a revisar | — | `agent:design-ux:prototype-rejected` | Design/UX |
| Design/UX | ajuste pedido pós-publicação | `agent:design-ux` | `agent:design-ux:rejected` + `agent:developer` | Developer |

O dual-gate QA + Security continua obrigatório antes de RC/`staging`/`Deploy`:
ele é cumprido em sequência (QA → Security), e o DevOps só recebe a task com
`agent:qa:accepted` + `agent:security:accepted` na issue. Hotfix segue a
exceção já definida em `shared-github-github-flow/SKILL.md`.

Depois da publicação, Design/UX e documentadores continuam **autônomos**:
capturam sozinhos as issues publicadas (`shared-operations-issue-queue-discovery`,
template pós-publicação), sem depender do CTO nem de label de estágio. Só a
recusa deles usa o roteamento: o revisor aplica `agent:<papel>:rejected` +
`agent:developer`, e o plugin devolve a task ao Developer.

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
2. encerre o próprio run no Paperclip normalmente (`done`), **sem** reatribuir
   a task, sem criar task de entrega para o CTO e sem mover coluna;
3. o plugin reatribui a mesma task ao próximo agente e o acorda.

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
  final de cada etapa — exatamente o gargalo que este fluxo remove;
- `routing.rules`: `project_column Deploy HLG → DevOps` (staging) e
  `project_column Deploy → DevOps` (produção, autorização humana);
- `reopenStatuses`: `Deploy HLG` e `Deploy`; `project.columns` inclui
  `Deploy HLG`, para task ainda sem link importar direto para o DevOps;
- regra de coluna de status reopen vence label de estágio antiga: mover para
  `Deploy HLG`/`Deploy` ativa/reabre a task e acorda o DevOps mesmo se a label
  ainda for de outro papel, e task já parada na coluna dispara quando a regra
  entra na configuração, sem duplicar em sync repetido.
