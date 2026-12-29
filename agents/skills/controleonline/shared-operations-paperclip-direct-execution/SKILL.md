# Execucao direta pelo orquestrador

Esta skill transversal define o canal operacional atual do ecossistema: a
execucao direta pelo orquestrador (`naming.orchestrator.name` em
`config/ecosystem.config.resolved.json`).

## Regra central

O orquestrador executa os agents diretamente usando `agents/roles/*/agent.md` e as
skills deste repositorio. Nao existe delegacao para wrappers externos, assignee
tecnico, worker automatico de push ou outro executor paralelo.

## Como executar

1. Leia `config/ecosystem.config.resolved.json`.
2. Leia `agents/skills/controleonline/shared-operations-agent-execution-baseline/SKILL.md`.
3. Leia `agents/skills/controleonline/shared-operations-issue-queue-discovery/SKILL.md`.
4. Leia `agents/skills/controleonline/shared-operations-agent-handoff-governance/SKILL.md`.
5. Leia as skills do papel em `by-role-*`.
6. Leia `agents/skills/controleonline/shared-github-github-flow/SKILL.md` quando houver codigo, branch, RC ou publicacao.

## Mapeamento da governanca no orquestrador

Esta e a unica skill que descreve o orquestrador; a governanca do agents-brain-community e
generica e vale para qualquer sistema de execucao. Todos os agentes herdam esta
skill enquanto esse orquestrador for o sistema em uso.

- **Task de execucao** = issue do orquestrador. A task pai referencia a issue do
  GitHub (link `owner/repo#numero` no titulo e na descricao).
- **Criar task de execucao**: somente CTO e CEO criam issues no
  orquestrador. Os demais agentes nunca criam issues nem subtarefas no orquestrador.
- **Entrada de trabalho**: so os plugins do orquestrador (GitHub, Jira, Trello)
  abrem e reabrem issues, por regra fixa e sem IA (abertura por `Ready`,
  reabertura por `Deploy` ou comentario externo). Nenhum agente captura do
  board por conta propria; o CTO corrige o plugin quando faltar regra.
- **Issue sem label de estagio fica fora do board** (agents-brain-community#690):
  o plugin GitHub so adiciona ao Project (`project.autoAddLabelled`) a issue
  que ja tem label `agent:*`. Quem cria issue fora da esteira (sessao direta,
  rodada, achado) aplica a label de estagio da etapa real na criacao; codigo
  feito fora da esteira entra por PR com hand-off `agent:qa`, nunca por merge
  direto na branch de integracao. Regra em
  `shared-operations-task-governance`, secao **Sessão interativa**.
- **Uma task por issue** (agents-brain-community#539): cada issue do GitHub
  tem uma unica issue do orquestrador vinculada; o plugin GitHub reabre,
  reatribui ou reexecuta essa mesma issue (retry de run falho incluido) e
  nunca cria follow-up ou copia. Regra canonica em
  `agents/skills/controleonline/shared-operations-agent-handoff-governance/SKILL.md`.
- **Ordem de selecao**: SysAdmin corrigindo producao, depois governanca, depois
  as demais (mais facil primeiro, semelhantes agrupadas), conforme
  `agents/roles/cto/agent.md`.
- **Encaminhar etapa** = atribuir a issue do orquestrador ao agente da proxima etapa
  e comentar o que ele deve fazer. **Devolver ao CTO** = reatribuir a issue
  ao CTO com o comentario `DELIVERY_PROOF:` ou `NEXT_ACTION:`.
- **Uma por vez por executor**: a instancia esta configurada com uma execucao
  simultanea por agente e workspaces serializados; nunca atribua a um executor
  uma nova issue enquanto ele tiver outra em andamento.
- **Operacao e correcao do orquestrador** (acesso, fork, deploy, plugins, modelos):
  `agents/skills/controleonline/by-role-cto-paperclip-operations/SKILL.md`.
- **Encerrar**: o CTO marca a issue do orquestrador como `done` quando a issue
  do GitHub chegar a `Done`.
- **Documentadores**: cada um tem a propria rotina no orquestrador. Cada rodada
  abre uma issue do orquestrador atribuida ao documentador; ele captura no GitHub uma
  unica issue elegivel em producao, documenta, aplica `agent:<papel>:done` no
  GitHub, comenta o resultado e reatribui a issue da rodada ao CTO para
  revisao (o CTO aprova e marca `done`, ou devolve ao documentador). Nao
  cria outras issues no orquestrador.

## Conexao MCP OAuth com o orquestrador (401 recorrente)

Clientes MCP externos (Muse, conector do provedor principal de IA em
`naming.ai.external_mcp_connector`) acessam o endpoint MCP do orquestrador
(`<orchestrator_mcp_url>`, de `naming.orchestrator.mcp_url`) por OAuth. Agentes
executados pelo proprio orquestrador usam `PAPERCLIP_API_KEY` e nao dependem
desse fluxo.

Causa observada (auditoria 11/12/2026, `<OWNER>/agents-brain-community#312`):

- o desafio `WWW-Authenticate` do recurso e o
  `/.well-known/oauth-protected-resource` anunciam apenas
  os escopos `paperclip:read paperclip:write paperclip:configure`
  (identificadores da API do orquestrador), sem `offline_access`;
  cliente que pede so os escopos anunciados pode nao receber refresh token;
- o `token_endpoint` (`/mcp/oauth/token`, de `naming.orchestrator.oauth_token_url`) rejeita `grant_type=refresh_token`
  sem o parametro `resource` com `400 invalid_target` ("Client and matching
  resource are required"). A RFC 8707 torna `resource` opcional no refresh,
  entao cliente que o omite falha no refresh e passa a receber `401
  invalid_token` quando o access token expira.

Contorno / reconexao:

1. Reautorize o conector no cliente (Muse: refazer o login do servidor MCP;
   conector do provedor principal de IA: Settings > Connectors >
   <conector da empresa> > reconectar) com o
   usuario humano dono da conexao. Agente nao conclui OAuth por ninguem.
2. Na autorizacao, solicite `offline_access` junto dos escopos `paperclip:*`
   e envie `resource=<orchestrator_mcp_url>` tanto no
   authorize quanto em todo refresh.
3. Valide: `POST <orchestrator_mcp_url>` com o novo token deve deixar de responder
   `401`; repita apos o tempo de expiracao do access token.
4. Se o cliente nao permitir configurar escopo/resource, registre
   `NEXT_ACTION` para o servidor do orquestrador aceitar refresh sem `resource`
   (usando o recurso da concessao original) e anunciar `offline_access`.

Diagnostico rapido (sem credenciais):

```bash
curl -si -X POST <orchestrator_mcp_url> | grep -i www-authenticate
curl -s -X POST -d 'grant_type=refresh_token&refresh_token=x&client_id=x' \
  <orchestrator_oauth_token_url>   # invalid_target = exige resource
```

## Proibicoes

- Nao cite nem use outro coding agent como executor operacional.
- Nao reative workflow por `push` ou `schedule` como canal principal.
- Nao use assignee GitHub como ownership.
- Nao crie fila paralela fora de GitHub Project #1 + tasks do orquestrador.
- Nao trate comentario, diagnostico ou handoff sem mutacao verificavel como entrega.

## Output minimo

- superficie usada: `execucao direta pelo orquestrador`
- task da fila no formato `owner/repo#numero`
- branch, SHA, labels/coluna ou task do orquestrador alterada
- resultado: `DELIVERY_PROOF`, `DONE` ou `NEXT_ACTION`
