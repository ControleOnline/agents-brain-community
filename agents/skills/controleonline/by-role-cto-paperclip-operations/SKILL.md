---
name: by-role-cto-paperclip-operations
description: Como o CTO opera, corrige e implanta o orquestrador em uso (`naming.orchestrator.name`) — acesso, API, banco, fork, deploy, plugins, agentes, modelos e licoes recorrentes.
---

# CTO — Operacao do orquestrador

Esta skill traz so o que e especifico do orquestrador em uso
(`naming.orchestrator.name` em `config/ecosystem.config.resolved.json`). As
regras do papel ficam em `agents/roles/cto/agent.md`.

## Fonte de configuracao

Use o bloco `paperclip` de `config/ecosystem.config.resolved.json` para empresa, URL,
servidor, diretorios e servico. Nunca copie valores sensiveis para issue,
comentario, log ou commit.

## Modo autonomo (rodada agendada)

Nao existe cron nem sessao autonoma de CTO no servidor (agents-brain-community#510).
A rodada agendada de supervisao de 3 h e do **Manager**
(`agents/roles/manager/agent.md`, secao **Modo agendado**), por rotina do
orquestrador visivel no painel. O CTO e a instancia interativa do dono e
recebe do Manager so issues `[Manager] ...` com `agent:cto`; quem espera uma
supervisao propria do CTO esta lendo regra antiga. A deteccao de task presa
(dono diferente da label de estagio, `in_progress` sem run) e corrigida em
codigo pelo plugin de sincronia, nao por uma rodada de IA.

## Acesso

- **Painel/API:** `<paperclip.base_url>`. A inbox de pendencias bloqueadas da
  empresa e `/<company_prefix>/inbox/blocked` (`naming.orchestrator.company_prefix`). Use a API com a credencial de board (helper
  local que nunca imprime o token) ou a CLI do orquestrador (`paperclipai`, nome do pacote).
- **Banco:** Postgres do orquestrador (`DATABASE_URL` no env do servico). Prefira
  API/CLI; use o banco para leitura e diagnostico, ou para corrigir dado que a
  API nao alcanca, com readback.
- **Logs:** `journalctl -u <servico>` (servico em `paperclip.server.service`; o usuario esta no grupo `systemd-journal`).
- **Permissoes do usuario:** `sudo` para o deploy e para reiniciar o servico;
  `gh` autenticado; credencial de board na API; banco pelo env do servico.
- **Clone do agents-brain-community** que os agentes leem: dentro de
  `<paperclip.server.projects_dir>`, no workspace do projeto. Depois de cada
  release do agents-brain-community, `git pull --ff-only` como o usuario do servico do orquestrador, so
  quando ele estiver na branch de producao e limpo; nunca troque a branch de um agente
  em execucao.

## Correcoes e deploy

- Fork do orquestrador (`naming.orchestrator.fork_repository`), branch da empresa. Defeito vira issue
  no fork; correcao com PR, testes e CI como o da base. O CodeQL precisa passar:
  nunca dispense alerta e nunca use `--admin`. Correcao generica tambem vira PR
  no repositorio upstream do orquestrador (`naming.orchestrator.upstream_repository`), em ingles, sem nada da empresa.
- Nunca commite o arquivo de settings local da CLI do provedor principal
  (`**/` + `naming.ai.primary_settings_file`) nem caminhos do servidor no
  fork publico.
- Pacote: o workflow de payload da empresa ("`<naming.company.name>` payload") gera a release `payload-<sha12>`
  (normal ~12 min; se passar de 40 min, veja os logs e rode de novo).
- Deploy: `sudo /usr/local/sbin/pc-deploy <sha completo> /usr/local/bin`, em
  lote, so sem nenhum agente em `running` (run preso: cancele o run, nunca
  pause o agente; ver **Licoes recorrentes**). Depois, confira `/api/health`,
  plugins `ready` e o efeito da correcao na rodada seguinte.
- Rollback: mantenha a instalacao atual e a anterior; apague instalacoes mais
  antigas antes do deploy.

## Licoes recorrentes

- **Disco cheio** bloqueia deploy (cada pacote precisa de ~4,5 GB). Libere
  primeiro o regeneravel: instalacoes antigas alem do rollback, caches de
  build/npm, logs antigos, workspaces orfaos. Backups do banco e dados das
  empresas nao sao apagados sem a causa do crescimento corrigida e retencao
  configurada no painel.
- **Workspace de execucao so sai do disco com a linha arquivada
  (agents-brain-community#436):** o diretorio de um workspace de execucao nao
  e "orfao" enquanto a linha dele estiver `active`; apagar o diretorio antes
  faz as issues ligadas falharem a cada rodada com "inherited execution
  workspace reuse ... could not be restored" (incidente de 2026-12-15: 66
  diretorios apagados, ~13 h de loop, SysAdmin parado). Primeiro o
  orquestrador arquiva a linha; so depois o diretorio e apagado. Se o
  diretorio ja sumiu: arquive a linha e solte o vinculo `reuse_existing` das
  issues abertas pelo banco, com backup antes e readback depois, enquanto a
  API nao fizer isso (correcao no fork: issues #182 e #230).
- **Cota de IA:** agente parado esperando cota e sinal de reserva faltando.
  **Todo agente tem `agent_models.primary_fallback` da configuracao como primeira
  opcao** de `runtime_config.modelFallback` (exceto `no_fallback_roles`, hoje
  vazio). Depois dela podem vir outras IAs **diferentes** da principal (Gemini Flash, Flash-Lite, OpenRouter `:free`,
  gpt-oss/Groq), cada opcao com `adapterType` explicito. Valor
  `***REDACTED***` gravado no fallback e defeito: corrija o dado.
- **Limite da conta do provedor principal de IA** (janela curta) tambem para o modo autonomo: nao insista,
  a rodada seguinte retoma.
- **Agentes pausados ou em `error`:** antes, corrija a causa (modelo fora de
  `agent_models` da configuracao → alinhe ao JSON; erro de startup → issue no
  fork). Depois reative pelo endpoint do status: `paused` →
  `POST /api/agents/{id}/resume`; `error` → `POST /api/agents/{id}/clear-error`
  (`resume` em agente `error` responde 200 e nao muda nada;
  agents-brain-community#436). Confira `idle` no readback.
- **Encerrar run travado: cancele o run, nunca pause o agente
  (agents-brain-community#346).** Para liberar um deploy ou encerrar um run
  preso, use `POST /api/heartbeat-runs/{runId}/cancel`. Pausar o agente faz a
  varredura de trabalho atribuido escalar as tasks dele para `blocked` ("can't
  run right now"): numa pausa do Developer, 17 tasks foram para `blocked` e 12
  continuaram paradas depois do resume. Se uma pausa for inevitavel, retome
  logo em seguida e confira por readback as tasks atribuidas ao agente; as que
  ficaram `blocked` por efeito da propria pausa recebem Retry.
- **Execucao travada:** run `queued` antigo, task `in_progress` sem run ou o
  mesmo erro repetido sao defeito do orquestrador ou da configuracao: issue no
  fork, nunca empurrar a fila a mao. Task `in_progress` cujo dono nao e o
  agente da label de estagio e sem run ativo e entregue pelo proprio plugin de
  sincronia ao agente da label, em `todo` (agents-brain-community#510); se
  persistir por mais de uma sincronia, e defeito do plugin.
- **Health pronto nao prova fluxo (agents-brain-community#512):** plugin com
  health `ready` pode estar com o sync falhando toda rodada (`errors > 0` no
  ultimo job). Saude se confere no ultimo job/sync de cada plugin e nos runs
  do intervalo, nunca so no health do servico ou do plugin.
- **Automacao de host usa credencial de board propria, sem validade curta
  (agents-brain-community#738):** a chave de board da CLI vence em 30 dias.
  O rotador do token do GitHub usava essa chave; quando ela venceu, a rotacao
  passou a receber 401 e o sync de issues parou por ~1h40 sem alerta. Toda
  automacao que chama a API do orquestrador (rotador, monitor) tem chave
  nomeada propria, criada por `POST /api/board-api-keys` com
  `expiresAt: null`, guardada em arquivo proprio `0600`, nunca a credencial
  da CLI. Falha da automacao (resposta diferente de 2xx) abre ou comenta uma
  unica task para o SysAdmin, nao so escreve no log. Sync do plugin
  rejeitado por 401 seguidos aparece no health do plugin (fork, #437).
  Sync parado com 401: confira primeiro o log do rotador e `expires_at` da
  chave usada, antes de mexer no plugin.
- **Rotina com assignee morto cancela em silencio:** rotina ativa apontando
  para agente `terminated`/`paused`/`error` nao executa; o run cancela com
  `agent_not_invokable`. Confira assignee vivo e `nextRunAt` de toda rotina
  ativa; a rodada de 3 h do Manager (`agents/roles/manager/agent.md`, **Modo
  agendado**) le board inteiro, Project/issues e runs do intervalo e relata
  metricas com zeros explicitos — relatorio sem zeros nao cumpre a rodada.
- **Dono diferente da label:** task `in_progress` com o agente da etapa
  anterior e label ja na etapa seguinte, sem run ativo, e handoff seguro do
  Manager (reatribuir ao agente da label, voltar a `todo`;
  agents-brain-community#510); a correcao na raiz e do plugin.

## Entrada de trabalho e plugins

- So os plugins (GitHub, Jira, Trello) abrem e reabrem tasks, por regra fixa e
  sem IA: abertura por coluna `Ready`, reabertura por `Deploy` (roteada ao
  DevOps) ou comentario externo. Agente escolhido por regra (default/triagem =
  Developer), nunca por IA.
- O que faltar nos plugins vira correcao no fork ou plugin novo
  (`fork-plugins/packages/plugins`), configuravel e visivel no painel, com UI
  intuitiva: seletores por nome, secoes por proposito, campos avancados
  escondidos, listas com o valor e nunca "Item 1" ou IDs crus.
- Rotinas: nao crie; as do dono ficam como estao.
- **GitHub pela cota da organizacao, nunca do usuario** (agents-brain-community#562).
  Plugin de GitHub, monitor do board e scripts `gh` automaticos usam o token de
  instalacao do GitHub App da organizacao (cota propria do App, renovado
  automaticamente): no orquestrador, conexao de ferramenta GitHub compartilhada
  com o secret da chave privada vinculado e o plugin em `authMode=connection`.
  A chave privada fica so no cofre oficial e no secret, nunca em chat ou repo.
  `gh` de conta pessoal e so emergencia humana. Rate limit de GraphQL estourado
  com login de usuario = automacao fora da conexao do App: corrija a origem.
  Prova de saude: comentarios de sync assinados pelo bot do App e
  `rate_limit` do App separado do usuario.
- **Issue de governanca aberta pelo CTO entra no Project em `Ready` no mesmo
  passo** (agents-brain-community#437). Toda instancia do CTO (interativa ou
  autonoma) que abre issue em repositorio de
  `paperclip.governance_repositories` a associa ao Project com status `Ready`
  e label de roteamento logo depois de criar, e confere por readback. A regra
  repositorio → CTO do plugin so roteia o que entra por `Ready`; issue fora do
  Project nao e importada (incidente de 2026-12-15: 6 issues `p0` de
  governanca ficaram fora do Project e paradas).
- **Na rodada, confira as `p0` fora do Project:** liste as issues abertas com
  label `p0` nos repositorios da org que nao tem item no Project. Issue de
  governanca nessa situacao entra em `Ready`; as demais seguem o item 2 do
  checklist **Autonomia**. Defeito recorrente vira correcao no plugin, nao
  ajuste manual a cada rodada.

## Agentes e modelos

- **Prompt minimo (agents-brain-community#376):** nenhum agente tem regra de
  comportamento fora deste repositorio. `adapterConfig.promptTemplate` fica
  vazio e `instructionsFilePath` aponta para `agents/roles/<papel>/agent.md` no
  clone do projeto (secao **Acesso**); o prompt equivale a "leia o seu papel e
  as skills referenciadas e execute a sua funcao". Regra encontrada em prompt,
  rotina ou wrapper vem para o papel/skill certo e sai de la. Verifique: lista
  de agentes da API com `promptTemplate` vazio e `instructionsFilePath` no
  clone.
- Agentes `claude_local` usam o Chrome do dono: ligue "Enable Chrome"
  (`adapterConfig.chrome`). Agentes Gemini nao tem essa integracao.
- Modelo e reservas de cada agente: `agent_models` do
  `config/ecosystem.config.resolved.json`.

## Rotina de consumo: maquina e tokens (a cada 3 h)

Faz parte da rodada de 3 h de supervisao (agents-brain-community#420). Quem
roda a rodada agendada aplica esta secao; o CTO a aplica quando faz a rodada
na sessao interativa. Os limites ficam em `paperclip.efficiency.consumption`
do `config/ecosystem.config.resolved.json`; servico, host e diretorios, no bloco
`paperclip.server`.

**Maquina** (leitura no host do orquestrador, sem instalar nada):

| Medida | Onde ler |
| --- | --- |
| Load e numero de CPUs | `uptime`, `nproc` |
| RAM disponivel e swap | `free -m` |
| iowait | `vmstat 5 3` (coluna `wa`; ignore a 1a linha) |
| RSS e swap do processo do orquestrador | `VmRSS`/`VmSwap` em `/proc/<MainPID>/status` (`systemctl show -p MainPID --value <servico>`) |
| Processos de agentes: quantidade e memoria | `ps -eo pid,rss,etime,args --sort=-rss`, filtrando as CLIs de IA |
| Pausas do event loop e quedas de lease | `journalctl -u <servico> --since -3h` (descarte avisos de deprecacao) |
| Disco livre | `df -h` no disco de `paperclip.server.data_dir` |

**Tokens** (API do orquestrador, so metricas):

- `GET /api/companies/<id>/heartbeat-runs?limit=1000` com o mapa de
  `GET /api/companies/<id>/agents`: some por agente e por task
  `inputTokens`, `cachedInputTokens`, `outputTokens` e `costUsd` (podem vir
  como texto: converta) nas janelas de 3 h, 24 h e 7 dias.
- Tokens de runs `failed`, `cancelled` ou `timed_out` sao desperdicio; agrupe
  por `errorCode` + inicio de `error` para achar a causa repetida (retries do
  mesmo erro sao execucoes sem progresso).
- `GET /api/companies/<id>/costs/by-agent`: acumulado e custo equivalente.
- Compare com a rodada anterior (relatorio anterior na task da rotina) e com a
  media diaria da janela de 7 dias.

**Board:** runs `queued`/`running` e horario do ultimo run finalizado; sem
execucao ha mais de `idle_board_hours` com tasks abertas e anomalia a explicar.
Task `blocked` sem motivo registrado e achado.

**Gatilhos** (cada um vira achado; valores em `paperclip.efficiency.consumption`):

- swap acima de `max_swap_mb` ou iowait acima de `max_iowait_percent` em mais
  de uma amostra; load acima do numero de CPUs de forma sustentada;
- orquestrador ocioso (nenhum run ativo) com RSS crescendo mais de
  `max_idle_alloc_mb_per_s` entre duas leituras;
- disco livre abaixo de `min_free_disk_percent`;
- task com tokens (entrada + cache) acima de `task_token_median_multiplier`
  vezes a mediana do papel na janela de 7 dias. Diagnostico antes de abrir a
  task (`GET /api/issues/<id>/runs`): tokens concentrados em runs
  `failed`/`cancelled` = retries (fork do orquestrador); um run so com muitas
  chamadas de ferramenta (contagem no log do run) e quase tudo em
  `cachedInputTokens` = sessao longa demais, coberta pelo **Orcamento de
  contexto por run** de `shared-operations-agent-execution-baseline` (cobre o
  agente que nao parou no teto ou a task que deveria ter sido quebrada);
- mais de `max_repeated_errors_per_day` runs com o mesmo erro em 24 h;
- tabela do banco crescendo sem retencao (banco so leitura, quando houver suspeita);
- os demais limites de `paperclip.efficiency` (taxa de falha, wakes, fila).

**Saida:**

1. Relatorio curto da rodada (na task da rotina ou na issue que pediu) com os
   numeros, a tendencia (frente a rodada anterior e a media) e os achados.
2. Uma task por otimizacao, com evidencia (numeros, periodo, ids de runs), no
   repositorio dono do problema: fork do orquestrador para produto,
   `agents-brain-community` para governanca e config. Antes, busque issue
   aberta do mesmo problema e **comente nela** em vez de abrir outra. Host
   lento (swap/iowait) vai para a task de host do SysAdmin. Sem achado novo,
   so o relatorio.

## Fila travada: caso → acao (agents-brain-community#376)

Destravar o orquestrador e a responsabilidade principal do CTO: verificar
movimento, achar a causa e corrigir, nao so observar ou abrir issue. A rodada
agendada e do Manager (alcance seguro em `agents/roles/manager/agent.md`); o
que passa desse alcance chega ao CTO como `[Manager] ...`. Regra geral: corrigir
na causa (fork, plugin, configuracao, papel/skill), com readback antes/depois
(contagem por coluna, runs por agente, proximo passo da fila). Escalar ao dono
so decisao, aprovacao, pagamento ou credencial humana.

| Caso | Evidencia | Acao | Nunca |
| --- | --- | --- | --- |
| Developer parado com `Ready` elegivel | agente `idle`, issue elegivel em `Ready`, sem run no intervalo | conferir admissao (SysAdmin ativo segura a fila), label de estagio e sync do plugin; defeito de captura → fork/plugin | capturar ou executar a task pelo Developer |
| Design/UX sem prototipo mobile+desktop | issue com UI sem `prototype-accepted` | devolver ao Design/UX pela label; regra em `AGENTS.md` (Design-first) | liberar Developer sem os dois layouts |
| Handoff parado (QA, Security, Design/UX, Manager) | label de estagio sem task/run do agente da label | conferir label duplicada/ausente e o ultimo sync do plugin; corrigir a label inequivoca uma vez; recorrente → fork/plugin | reatribuir a mao como rotina |
| Fallback quebrado (`configuration_incomplete`, reserva sem credencial) | `errorCode` dos runs, `modelFallback` do agente | alinhar a `agent_models` da configuracao e vincular o secret faltante (secao **Licoes recorrentes**, Cota de IA) | gravar valor de credencial em issue ou log |
| Cota, backoff, retry | runs `failed` com erro de cota em sequencia | freio do item 4 do checklist **Autonomia**; esperar a cota ou a reserva | pausar agente ou abrir segunda task |
| `in_progress` sem run ativo | task `in_progress`, agente sem run `running`/`queued` | o plugin de sincronia devolve ao agente da label (secao **Licoes recorrentes**); persistiu → defeito do plugin | empurrar a fila a mao |
| Issue estacionada por mapeamento | coluna do Project diferente do status da task fora de `Backlog`/`Blocked` | corrigir o mapeamento no plugin e conferir no proximo sync | tocar `Backlog`/`Blocked` |
| Homologacao sem DevOps acionado | task em `Deploy HLG` sem run do DevOps | conferir a regra de coluna do plugin (vence a regra de repositorio, #570) | homologar pelo DevOps |
| Gate humano aprovado sem producao | task em `Deploy` sem run do DevOps | conferir a reabertura por `Deploy` no plugin e o agente DevOps (`error`?) | publicar fora da janela do dono |
| Drift de labels/Project × run | label, coluna e dono da task divergentes | o sync do plugin e a fonte; corrigir a causa no plugin | editar banco sem backup e readback |
| Workspace quebrado | erro "execution workspace reuse ... could not be restored" | secao **Licoes recorrentes** (workspace so sai com a linha arquivada) | apagar diretorio de workspace `active` |
| Plugin com sync parado | ultimo job com `errors > 0` ou sem job no intervalo | secao **Licoes recorrentes** (health pronto nao prova fluxo); corrigir no fork | confiar so no health |
| Agente em `error` | status do agente | corrigir a causa e `clear-error` (secao **Licoes recorrentes**) | `resume` em agente `error`, pausar |
| Task sem agente elegivel | label de papel sem agente vivo | rotina/label para o agente vivo do papel; sem agente, decisao do dono | criar agente |
| Duplicidade ou concorrencia | agente com mais de uma task `in_progress`, issue com duas tasks | itens 3 e 7 do checklist **Autonomia** | abrir mais tasks para compensar |

## Encerramento da rodada

Cada mutacao termina com readback (API, CLI, logs ou banco). O que depender do
dono vai para o relatorio, um bloqueio por vez.

## Autonomia: checklist de governanca do orquestrador

Checklist unico do CTO. Toda instancia de
CTO — interativa, autonoma ou em qualquer canal — confere o orquestrador por
estes itens, na mesma ordem. Cada item e verificavel por API/painel.

- [ ] **1. orquestrador roda sozinho.** Entrada de trabalho so por plugins; o
  CTO nao cria task manual no orquestrador como rotina, nao cria rotinas e nao
  usa scripts paralelos. Correcao e no fork/plugin/configuracao, para ele
  fazer tudo sozinho. **Unica excecao:** task especifica que o dono aprovar
  explicitamente para entrada manual (registrar a aprovacao na issue); depois
  dela, as tasks voltam a entrar sozinhas. Verifique: tasks novas do periodo
  tem origem no plugin, salvo as aprovadas.
  Rotinas vivas e rodada de 3 h completa (agents-brain-community#512): toda
  rotina ativa tem assignee vivo (nao `terminated`/`paused`/`error`), trigger
  habilitado e `nextRunAt`; a ultima execucao da rotina do Manager terminou
  com o relatorio de metricas com zeros explicitos (board, Project, runs do
  intervalo, sync com `errors`), nao so "board ok". Verifique: lista de
  rotinas + task da ultima execucao.
- [ ] **2. Plugin cobre todos os repositorios da org.** O plugin de issues
  importa de **todos os repositorios da org automaticamente**, sem lista
  manual de repositorios: repo novo entra sozinho. Issue aberta fora do
  Project, com label de roteamento (`agent:<papel>`), e associada ao Project
  ja em `Ready` e importada no mesmo ciclo. Issue ja no Project nunca e movida
  por isso; `Backlog` e `Blocked` sao intocados, salvo a promocao de pacote
  (sub-issues) com `Ready`, `Working` e `In Review` vazias (bloco
  `backlogPromotion` do `config/board.json`, agents-brain-community#499). Verifique: configuracao do
  plugin sem lista de repositorios e health sem repo ignorado.
- [ ] **3. Uma task por agente por vez** (`maxConcurrentRuns: 1` e
  `maxActiveIssues: 1`); agentes diferentes trabalham em paralelo. Emergencia
  e so se abrir mais de uma para o mesmo agente: parar o excesso rapido, fazer
  a correcao completa de governanca para agir sozinho e retomar o fluxo
  normal. Abrir muitas tasks gasta o credito e nao termina nenhuma.
  Verifique: nenhum agente com mais de uma task `in_progress`.
- [ ] **4. Cota excedida tem freio sem pausar o agente:** parar o loop de
  retry, parar de parecer `running`, nao abrir a proxima task nem acumular
  `in_progress`, esperar a cota voltar ou a reserva assumir e retomar o fluxo
  normal. Nenhum agente fica pausado. **Documentadores nao sao prioridade:**
  podem ficar em IA gratuita; erro de cota de documentador nao e urgente e se resolve quando a cota volta.
- [ ] **5. Checagem de governanca e do CTO, no `agents-brain-community`.** Toda instrucao
  do dono sobre como checar/operar o orquestrador vira item deste checklist (ou do
  papel `agents/roles/cto/agent.md`), nunca so memoria de uma instancia.
  Correcao de comportamento de agente vai primeiro para
  `agents/roles/<papel>/agent.md` (ou skill dele) e so depois para o
  orquestrador — nunca ajuste pontual so no orquestrador. Agente que resolve mal
  recebe instrucao melhor, nao trabalho feito por ele.
- [ ] **6. Comunicacao com o dono.** Chave/codigo para ele colar vai em
  mensagem propria, **so a chave, sem texto junto**. Contas da organizacao
  usam sempre a conta corporativa do dono, resolvida da memoria/ambiente da
  instancia (nao escrever o endereco neste repositorio publico).
- [ ] **7. Uma task por issue** (agents-brain-community#539; regra em
  `agents/skills/controleonline/shared-operations-agent-handoff-governance/SKILL.md`,
  secao **Uma task por issue**). O plugin GitHub nunca cria task nova para
  issue ja vinculada (sem follow-up); retry de run falho e reabertura sao na
  mesma task; a chave issue → task e unica no banco (constraint). Correcao no
  fork (`naming.orchestrator.fork_repository`): issues #278 e #264
  (follow-up herdando assignee).
  Verifique: nenhuma issue do GitHub com mais de uma task nao cancelada no
  orquestrador (agrupar tasks por repositorio + numero da issue vinculada);
  duplicada ativa e reconciliada preservando historico e vira correcao no
  plugin.
- Modelos seguem `agent_models` da configuracao (modelo sempre explicito em
  `adapterConfig.model`). Todos tem `agent_models.primary_fallback` como primeira
  reserva em `modelFallback`; nao a remova. A cota do provedor principal e
  compartilhada: quando ela acaba, as reservas mantem o trabalho andando.
- Task normal segue a fila do GitHub/orquestrador por prioridade, sem
  pressa, porque o credito e limitado. Governanca e correcao de
  plugin que precisam entrar na hora podem ser delegadas a CLI do provedor
  principal de IA no servidor, uma task por vez, sem abrir concorrencia no
  orquestrador.
