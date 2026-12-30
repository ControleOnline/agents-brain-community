# Issue Queue Discovery

Skill compartilhada pelos agents documentais (`technical-documenter`, `marketing-assistant`), de revisao (`qa`, `security`), `sysadmin` (modo `resolve`) e reutilizavel por outros papeis que precisem da mesma fila.

## Objetivo

Esta skill define o protocolo de descoberta e captura na fila para quando o prompt **não informar** qual tarefa deve ser executada.

- **Entrada de trabalho só pelo plugin do orquestrador.** Nenhum agent busca task por conta própria no GitHub, no Jira ou em qualquer board. Os plugins de entrada abrem a task (status/colunas que abrem, ex.: `Ready`) e a reabrem (status/colunas que reabrem, ex.: `Deploy`), por regra fixa e sem IA, e a atribuem ao agent da etapa.
- **Regra primordial:** o agent trabalha **diretamente na tarefa que recebeu** (`owner/repo#issue`, link, número ou escopo direto), validando a elegibilidade do papel, **sem buscar prioridade na fila**.
- **Sem tarefa recebida:** o agent encerra a rodada sem trabalho; não varre fila nem board. Falta de regra no plugin vira task para o CTO corrigir o plugin.
- Os templates de elegibilidade abaixo descrevem a **regra que o plugin aplica** ao abrir e rotear, e servem ao agent apenas para **validar** a task recebida.
- A fonte primaria da fila sao **issues + labels** (e estado open/closed).
- **QA e Security:** quando buscando na fila, podem selecionar e processar **varias** issues elegiveis na mesma execucao/rodada (cada uma com decisao e comentario completos).
- **Demais papeis** (Developer, DevOps, CTO board, Documentacao, etc.): selecionar **exatamente uma** issue elegivel por execucao quando buscando na fila, salvo prompt ou fonte canonica do papel que ordene o contrario.

## ProjectV2

- **Nao e proibido** usar GitHub Projects (ProjectV2).
- **Prefira nao usar** ProjectV2 quando labels e busca de issues bastarem (fila, elegibilidade, handoff).
- Use ProjectV2 quando for preciso: associar issue recem-criada ao board, ler status/coluna complementar, ou quando o prompt pedir explicitamente.
- Projeto operacional padrao da org: Project #1 (`<PROJECT_URL>`; `organization` `<OWNER>`, `number` `1`; valores em `project.*` de `config/ecosystem.config.resolved.json`).

## Associacao obrigatoria ao Project #1 (hands-on — todos os agents)

**Regra transversal e hands-on:** todo agent do ecossistema (CTO, Developer, QA, Security, DevOps, Sysadmin, documentadores e qualquer outro papel) e **obrigado** a manter **issues e PRs** no **Project #1**. Tudo e Project #1. Nao e opcional, nao e so do CTO e nao pode ser adiado para “depois”.

Sempre que um agent **criar** uma issue/task **ou** abrir/atuar em uma PR:

1. Antes de criar, pesquise a issue anterior e registre a busca (`shared-operations-agent-execution-baseline`, secao **Antes de criar issue**); so entao crie a issue no repositorio adequado, como sub-issue da original quando for parte dela (ou identifique a PR).
2. **Associe-a imediatamente** ao projeto `<PROJECT_URL>` (ProjectV2 da org, number `1`) — **na mesma hora**.
3. Defina o Status do item no board (`Ready` na entrada padrao, ou a coluna coerente com o estado real se ja houver ownership/etapa).
4. Aplique as labels `agent:*` necessarias.
5. **Label de página:** se a criação for a partir de erro/relato com URL ou tela identificável, aplique na mesma hora a label com o slug da página (ex.: `client-details`). Detalhe canônico: `agents/skills/controleonline/shared-github-github-issue-handling/SKILL.md` e `agents/skills/controleonline/by-role-cto-github-backlog-task-creation/SKILL.md`.

Regras adicionais (todos os agents):

- Issue ou PR **sem** item no Project #1 e desvio operacional: o agent que a criar, capturar ou mutar deve **associar na mesma rodada/hora**.
- **Todas** as PRs `open` do escopo entram nessa regra (nao so as “ja no board”).
- Falha de permissao/API ao associar **nao e silenciosa**: comente no item a falha objetiva e tente de novo quando houver permissao; nao deixe solto sem tentativa registrada.
- CTO em P6 (higiene) audita e corrige itens soltos, mas isso **nao dispensa** a obrigacao hands-on dos demais agents.

## Outras regras

- Nao processe mais de uma issue na mesma execucao **exceto QA e Security** (e salvo prompt ou fonte canonica do papel que ordene o contrario).
- O agent pode **criar labels** oficiais ausentes no repositorio (incluindo labels de página no formato kebab-case do path).


## Filtro obrigatorio de coluna GitHub (fail-closed)

Antes de qualquer candidata:

1. Leia o Status no GitHub Project #1.
2. Se for **`Blocked`** ou **`Backlog`**: descarte a issue GitHub. Nao comente, nao mova, nao valide, nao documente.
3. RC/Deploy so considera **In Review** / **Deploy** / **Done** conforme o rito. Nunca varre Blocked/Backlog.

## Proibicao: Blocked e Backlog

Issues GitHub com Status no Project #1 **`Blocked`** ou **`Backlog`** **nao sao candidatas** em nenhum template de elegibilidade (Developer, QA, Security, DevOps, documentacao, CTO). Esta regra nao descreve a inbox nem o status de tasks no orquestrador.

- Filtro obrigatorio antes de selecionar: se a coluna for `Blocked` ou `Backlog`, **descarte**.
- Nao mover item para fora de `Blocked`/`Backlog` sem ordem humana explicita na issue.
- Nao usar `Backlog` como fila de recuperacao automatica.

## Fila de recuperacao do orquestrador

O status `blocked` de uma task do orquestrador e independente da coluna GitHub
`Blocked`. Para o CTO, a inbox de bloqueadas do orquestrador (`/<company_prefix>/inbox/blocked`, chave `naming.orchestrator.company_prefix`) e fila de
recuperacao prioritária: diagnostique e retome/corrija tasks e execucoes
do orquestrador antes de capturar novo trabalho, com readback após cada mutacao.
Recuperar a task do orquestrador nao autoriza qualquer mutacao na issue GitHub que
esteja na coluna `Blocked`; nesse caso, limite a acao a recuperacao operacional
no orquestrador e aguarde a decisao humana sobre o board GitHub.

## Ownership de colunas por trilha

As colunas **`Ready`** e **`Working`** formam a fila operacional compartilhada
dos agents. Todos priorizam `Working` antes de `Ready`, respeitando o limite
atual lido no Project #1. O `DevOps` tem uma excecao de ordem: consulta
**`Deploy`** primeiro e, depois, `Working`.

Para todos os agentes: nenhum captura trabalho; o plugin de entrada atribui a task, respeitando o
limite configurado para a coluna `Working` no Project #1; neste ecossistema, esse limite é **5**.
Consulte primeiro as tasks em
`Working`; enquanto houver capacidade abaixo do limite lido, `Ready` continua
elegivel. Quando `Working` atingir o limite, o plugin nao atribui outra task de `Ready`
e nenhum agente move task adicional para `Working` ate uma task sair. O limite é
fail-closed: uma mutacao que produziria `6/5` deve ser recusada por worker,
scheduler, supervisor ou runner. Para o DevOps, `Deploy` vem antes de
`Working` e é a única exceção de fila: publique tasks prontas em `Deploy` sem
aumentar `Working`. Nunca altere o limite fora da configuração canônica.

## Fonte de verdade da fila

- Issues do GitHub na org `<OWNER>` (ou escopo restrito pelo prompt).
- Labels oficiais do papel + estado da issue + comentarios.
- ProjectV2 como complemento (board), nao como unico criterio quando labels bastam.

## Descoberta

1. Se o prompt definir `owner/repo` + numero da issue (ou a tarefa a ser executada) → trabalhe **diretamente nela** (validando a elegibilidade do papel), sem varredura de fila.
2. **Somente se o prompt NAO definir qual tarefa deve ser executada**:
   - busque issues em **todos** os repositorios da org `<OWNER>` (preferencialmente por label/estado);
   - se util, complemente com itens do Project #1;
   - filtre pelas regras de elegibilidade do papel;
   - **QA/Security:** pode escolher **varias** elegiveis (ordenar por prioridade e `updated`); demais papeis: escolha **exatamente uma**;
   - aplique primeiro as prioridades funcionais definidas pelo pipeline e pelo papel;
   - dentro da mesma prioridade, selecione a issue elegivel mais antiga por `createdAt` crescente;
   - em empate de `createdAt`, selecione o menor numero da issue;
   - nunca use `updatedAt` para reposicionar trabalho: comentarios, labels ou atividade recente nao fazem uma task ultrapassar outra mais antiga da mesma prioridade.

## Template de elegibilidade — `Developer`

Regra que o plugin aplica para entregar task ao `Developer`; o Developer usa o template so para validar a task recebida, **uma por vez**. Ele nao captura task no GitHub/Project #1 e o CTO nao encaminha trabalho de Developer.

Fonte primaria:

- issues `open` na org `<OWNER>`;
- labels de ownership/estado;
- Project #1 como complemento para coluna/status (`Ready` e `Working`).

Candidata se **qualquer** for verdadeira:

1. possui `agent:developer`;
2. esta em `Ready` sem nenhum `agent:*` (entrada padrao do fluxo);
3. esta em `Working` sem nenhum `agent:*`, quando nao houver evidencia de ownership humano exclusivo;
4. possui `agent:qa:rejected`, `agent:security:rejected` ou `agent:design-ux:rejected` e ainda precisa de correcao pelo Developer (ajuste de Design/UX volta a issue para `Ready`).

Nao candidata se houver decisao/revisao ativa que ainda pertenca a `QA`, `Security` ou `DevOps` (por exemplo, aguardando aceite/recusa com `agent:qa`, `agent:security` ou pacote de RC).

Ordem de prioridade do `Developer` (por **tipo**):

1. `hotfix`
2. `agent:qa:rejected`, `agent:security:rejected` ou `agent:design-ux:rejected`
3. `bug`
4. demais tipos (`enhancement`, `feature` ou sem tipo)

**Desempate dentro de cada linha de tipo** (nesta ordem):

1. labels de prioridade `p0`, `p1`, `p2`, … (menor número = maior prioridade; issue **sem** label `p*` depois das que têm)
2. `createdAt` crescente (mais antiga)
3. menor numero da issue

`updatedAt` nao altera a posicao. `p*` **nao** e faixa entre `bug` e demais — so desempate em cada tipo. Labels `p0`/`p1`/`p2`/… podem ser criadas pelo agent quando ausentes. Se nenhuma issue elegivel existir, registre o criterio de busca e pare com bloqueio objetivo.

## Template de elegibilidade — papeis documentais

| Label | Significado |
| --- | --- |
| `agent:<papel>` | Solicitacao/marcacao para o papel (**qualquer status**) |
| `agent:<papel>:done` | Trabalho deste papel ja concluido nesta issue |

Pre-requisito obrigatorio: issue **publicada** com `agent:design-ux:accepted`. Sem ela, nao e candidata.

Cumprido o pre-requisito, candidata se **qualquer** for verdadeira:

- possui `agent:<papel>`;
- esta `closed` e **nao** possui `agent:<papel>:done`;
- esta aberta com `agent:devops:production` e **nao** possui `agent:<papel>:done` (legado: issue publicada deve estar fechada desde a producao, CON-1741; aberta assim e desvio a fechar, nunca motivo para segurar a issue).

A documentacao e feita com a issue ja em `Done` e fechada (regra do dono, Kim, 2026-12-28): o documentador nunca reabre, move ou mantem aberta a issue.

Papeis: `technical-documenter`, `marketing-assistant`.

## Template de elegibilidade — papeis pos-publicacao (`ux`, `design`)

Autonomos, por labels, **depois da publicacao**; nao bloqueiam RC, homologacao, `Deploy`, branch de producao nem `Done`. Uma issue por rodada.

Candidata quando a entrega esta **publicada** (issue `Done`/`closed`, RC promovida para a branch de producao, release ou tag) e ainda **nao** possui `agent:<papel>:accepted`. Fica fora enquanto houver `agent:<papel>:rejected` aguardando nova publicacao.

- Aprovado: `agent:<papel>:accepted` (remove `agent:<papel>` e `:rejected` anterior).
- Ajuste: comentario objetivo + `agent:<papel>:rejected`; a task volta para `todo` (issue reaberta e em `Ready`) para o Developer. A publicacao feita nao e desfeita.

Com `agent:design-ux:accepted` a issue fica liberada para os documentadores.

Conclusao documental: comentar + `agent:<papel>:done` + remover `agent:<papel>`; o fechamento e do Manager (plugin, quando houver `agent:devops:production`), nao do CTO para revisao. Sem `accepted`/`rejected`. Os documentadores tambem descobrem trabalho de forma autonoma na producao (ver `shared-documentation-documentation-governance`, **Autonomia dos documentadores**).

## Template de elegibilidade — papeis de revisao (`qa`, `security`)

Estes papeis **nao alteram codigo**, branches, PRs nem arquivos de produto. So analisam e **notificam por labels + comentarios**.

| Label | Significado |
| --- | --- |
| `agent:qa` / `agent:security` | Solicitacao explicita de revisao (**qualquer status**) |
| `agent:qa:accepted` / `agent:security:accepted` | Revisao aprovada; trabalho daquele papel **encerrado** nesta passagem |
| `agent:qa:rejected` / `agent:security:rejected` | Revisao recusada; trabalho daquele papel **encerrado** nesta passagem |

Candidata para o papel se **qualquer** for verdadeira:

1. possui `agent:<papel>` e **ainda nao** tem decisao final daquele papel (`:accepted` ou `:rejected`);
2. esta `closed` e **ainda nao** possui a aprovacao daquele papel (`agent:qa:accepted` ou `agent:security:accepted` respectivamente).

Notas:

- `rejected` **encerra** o trabalho do revisor naquela passagem (nao fica em loop infinito na mesma evidencia).
- Issue `closed` **sem** `agent:qa:accepted` **e** `agent:security:accepted` e ilegal no fluxo: o revisor que a capturar deve **reabrir** a issue antes ou durante a analise.
- Uma tarefa so pode permanecer `closed` com as **duas** aprovacoes: `agent:qa:accepted` **e** `agent:security:accepted`.

### Gate dual (fechamento)

| Estado da issue | Labels de aprovacao | Acao do revisor |
| --- | --- | --- |
| `closed` | falta `agent:qa:accepted` e/ou `agent:security:accepted` | **Reabrir** a issue, analisar, decidir por labels |
| `closed` | tem `agent:qa:accepted` **e** `agent:security:accepted` | Nao e candidata por fechamento indevido |
| `open` | tem `agent:qa` / `agent:security` sem decisao | Analisar e decidir |

### Conclusao da revisao

Ao **aprovar**:

1. Comente resumo objetivo + checklist atendido (quando couber).
2. Adicione `agent:qa:accepted` ou `agent:security:accepted`.
3. Remova `agent:qa` ou `agent:security` se presente.
4. Remova eventual `:rejected` anterior do **mesmo** papel se estiver reavaliando apos correcao.

Ao **recusar**:

1. Comente motivos objetivos + checklist nao atendido.
2. Adicione `agent:qa:rejected` ou `agent:security:rejected`.
3. Remova `agent:qa` ou `agent:security` se presente.
4. Garanta que a issue fique **open** (reabra se estiver closed) para o Developer atuar.

Em ambos os casos o trabalho **daquele agent** naquela passagem termina. Nao mexa em codigo.

## Template de elegibilidade — `DevOps`

Regra que o plugin aplica para entregar task ao `DevOps` (label `agent:devops`, reabertura por `Deploy`); o DevOps nao captura task sozinho. Alem do pipeline de **RC**, a task recebida pode ser handoff `agent:devops` (incluindo **PRs soltas** encaminhadas pela higiene do CTO).

Fonte primaria:

- issues `open` na org `<OWNER>` (ou escopo do prompt);
- labels `agent:devops`, estado de RC / dual-accepted / coluna Deploy;
- Project #1 como complemento (In Review, Deploy, Ready/Working);
- PRs abertas vinculadas a issues com `agent:devops` (ou mencionadas no handoff).

Candidata se **qualquer** for verdadeira:

1. publicacao: task pai de RC (ou hotfix elegivel) na coluna **`Deploy`** — a coluna e a autorizacao humana explicita para publicar na branch de producao;
2. RC aberto: desvio corrigivel de board/freeze/homologacao (pai/filhas fora de alinhamento);
3. montagem de RC: existe dual-accepted (`agent:qa:accepted` + `agent:security:accepted`) limpo e **nenhum** RC aberto;
4. handoff DevOps: issue com label **`agent:devops`** **ou** **qualquer** PR `open` marcada/encaminhada para DevOps (label `agent:devops`, vinculo a issue `agent:devops`, ou PR solta sem handoff apos higiene). Se a PR **nao** estiver no Project #1, **associar na mesma hora** antes ou junto da decisao.

Nao candidata se a acao pertencer exclusivamente a Developer/QA/Security sem handoff DevOps, ou se nao houver delta publicavel/acao operacional objetiva para o DevOps.

Ordem de prioridade do `DevOps` (uma issue/acao por execucao, salvo fonte canonica que permita lote no mesmo RC):

1. `hotfix` / publicacao em **`Deploy`** (acao executavel)
2. RC aberto (alinhar board, freeze, homologacao, promocao quando aplicavel)
3. montar novo RC (dual-accepted limpo, sem RC aberto)
4. **PRs/issues com `agent:devops`** (PRs soltas no board ou encaminhadas pela higiene) — a **PR** e objeto de trabalho, nao so a issue

Dentro do mesmo nivel, selecione a candidata mais antiga por `createdAt` crescente; em empate, menor numero (issue ou PR). `updatedAt` nao altera a posicao.

Ao capturar handoff `agent:devops` / PR solta:

1. leia issue (se houver) + **PR** + comentarios de handoff;
2. se so existir a PR sem issue, trate a PR diretamente (ou use a task criada pela higiene CTO);
3. **decida** com acao objetiva: merge no fluxo permitido, alinhar branches/labels/board, ou **fechar** a PR com justificativa;
4. atualize labels/Status no Project #1; remova ou conclua o handoff `agent:devops` quando a decisao estiver executada e documentada;
5. nao deixe a PR/issue sem comentario de evidencias.

## Output minimo da descoberta

- criterio usado (prompt explicito vs busca org; se usou ProjectV2)
- issue escolhida (`owner/repo#n`)
- labels e estado (`open`/`closed`) no momento da captura
- se reabriu a issue (sim/nao)
- se a issue foi associada ao Project #1 (ao criar)
