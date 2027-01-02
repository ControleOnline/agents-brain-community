# Configuracao do ecossistema (`agents-brain-community`)

**Obrigatorio:** antes de executar qualquer papel, leia `config/ecosystem.config.resolved.json` e use os campos `value` / `runners.defaults` para resolver placeholders. Se o arquivo nao existir, gere com `npm run config:resolve`.

O repositorio e generico e publico (agents-brain-community#561): nenhum valor especifico da empresa fica versionado. `config/ecosystem.config.json` guarda so a **estrutura**; cada campo especifico cita a **sua propria Secret do GitHub** (uma Secret por campo, nunca o JSON inteiro numa Secret). Valores genericos (limites, regras, crons, modelos) continuam literais.

## Arquivos

| Arquivo | Versionado | Uso |
|---------|------------|-----|
| `ecosystem.config.json` | sim | Estrutura canonica; campo especifico = `${SECRET}` |
| `ecosystem.env.example` | sim | Modelo `SECRET=` com todas as Secrets (gerado por `node scripts/ecosystem-config.mjs env-example`) |
| `ecosystem.config.schema.json` | sim | Schema JSON |
| `ecosystem.env` | **nao** (`.gitignore`) | Valores locais do servidor, `SECRET=valor`, permissao 600 |
| `ecosystem.config.resolved.json` | **nao** (`.gitignore`) | Estrutura com os valores resolvidos; e o que os agentes leem |

## Sintaxe dos campos

| No JSON | Resolve para |
|---------|--------------|
| `"${NOME}"` | texto da Secret `NOME` |
| `"${NOME:list}"` | lista; a Secret guarda os itens separados por virgula |
| `"${NOME:number}"` | numero |
| sufixo `?` (ex.: `"${NOME:list?}"`) | campo opcional; vazio e valido |

Sem valor, o campo resolve vazio (`""`, `[]` ou `null`) e quem depende dele falha fechado (`defaultOwner()` e `defaultCoreRepository()` lancam erro). Nao existe valor real de fallback no codigo.

## De onde vem o valor

O loader (`workers/automate/common/ecosystem-config.mjs`) procura cada Secret nesta ordem:

1. `process.env.NOME` — Secret exportada pelo nome no passo do workflow (`NOME: ${{ secrets.NOME }}`) ou variavel do host;
2. arquivo local `config/ecosystem.env` (ou o caminho em `ECOSYSTEM_ENV_FILE`).

No Actions, exporte so as Secrets que o passo usa. `${{ toJSON(secrets) }}` e barrado pelo GitHub (run fica `action_required` sem jobs).

As Secrets ficam no repositorio de governanca (nivel repo). Secrets do GitHub sao so de escrita: a fonte dos valores no servidor e o `config/ecosystem.env` local (copia de seguranca no cofre de credenciais); `push-secrets` replica esse arquivo para o GitHub. Nenhuma Secret existente da org cobria estes campos, alem do `GH_TOKEN`, que continua o token dos workflows; os nomes reaproveitam o `env` que o proprio JSON ja declarava (`OWNER`, `PROJECT_URL`, `PAPERCLIP_COMPANY_ID`, ...).

## Comandos

| Comando | Faz |
|---------|-----|
| `npm run config:resolve` | Gera `ecosystem.config.resolved.json` (rode depois de cada `git pull` no clone que os agentes leem) |
| `npm run config:check` | Lista Secrets obrigatorias sem valor (so nomes) e falha se faltar alguma |
| `node scripts/ecosystem-config.mjs fields` | Tabela campo -> Secret abaixo |
| `node scripts/ecosystem-config.mjs push-secrets --repo <OWNER>/agents-brain-community` | Grava cada Secret no GitHub a partir do ambiente/arquivo local (valor via stdin, nunca em log) |
| `node scripts/ecosystem-config.mjs extract <json-antigo>` | Migracao: converte um `ecosystem.config.json` antigo com valores no formato `SECRET=valor` |

O bloco `env:` do workflow de verificacao e gerado por `node scripts/ecosystem-config.mjs workflow-env` (um teste confere que lista todas as Secrets). O workflow `.github/workflows/ecosystem-config-check.yml` prova no Actions que cada Secret declarada existe e que o loader resolve a org (imprime so nomes). Os workflows que chamam `defaultOwner()`/`defaultCoreRepository()` exportam `OWNER` e `AGENTS_MCP_REPOSITORY` das Secrets no proprio passo.

## Mapa campo -> Secret

Gerado de `config/ecosystem.config.json` (`node scripts/ecosystem-config.mjs fields`). Sem valores.

| Secret | Tipo | Campo(s) |
|--------|------|----------|
| `OWNER` | string | `owner.value`, `runners.defaults.OWNER`, `naming.company.github_org` |
| `AGENTS_MCP_REPOSITORY` | string | `github.core_repository.value`, `runners.defaults.AGENTS_MCP_REPOSITORY`, `runners.defaults.CTO_CORE_REPOSITORY`, `runners.defaults.TECHNICAL_LEAD_CORE_REPOSITORY` |
| `PRODUCT_REPOSITORIES` | list | `github.product_repositories.value` |
| `PROJECT_URL` | string | `project.url.value` |
| `PROJECT_ORG` | string | `project.org.value`, `runners.defaults.PROJECT_ORG`, `runners.defaults.QA_PROJECT_ORG`, `runners.defaults.DEVOPS_PROJECT_ORG` |
| `PROJECT_NUMBER` | number | `project.number.value`, `runners.defaults.PROJECT_NUMBER`, `runners.defaults.QA_PROJECT_NUMBER`, `runners.defaults.DEVOPS_PROJECT_NUMBER` |
| `HELP_CENTER_URL` | string | `documentation.help_center_url.value` |
| `HELP_CENTER_HOST` | string | `documentation.help_center_host.value` |
| `TEAM_EMAIL` | string | `documentation.team_email.value` |
| `BRAND_MANUAL_PAGE` | string | `documentation.brand_manual_page.value` |
| `DOC_EXTRA_CONTEXT` | list (opcional) | `documentation.extra_context_sources.value` |
| `PAPERCLIP_COMPANY_ID` | string | `paperclip.company_id.value` |
| `PAPERCLIP_BASE_URL` | string | `paperclip.base_url.value` |
| `PAPERCLIP_SERVER_HOST` | string | `paperclip.server.host` |
| `PAPERCLIP_DATA_DIR` | string | `paperclip.server.data_dir` |
| `PAPERCLIP_SERVICE` | string | `paperclip.server.service` |
| `PAPERCLIP_PROJECTS_DIR` | string | `paperclip.server.projects_dir` |
| `PAPERCLIP_CREDENTIALS_DRIVE_FOLDER_URL` | string | `paperclip.credentials.drive_folder_url` |
| `PAPERCLIP_CREDENTIALS_DRIVE_CANDIDATE_FILES` | list | `paperclip.credentials.drive_candidate_files` |
| `PAPERCLIP_SSH_HOST_FILE` | string | `paperclip.credentials.ssh_host_file` |
| `PAPERCLIP_SSH_PRIVATE_KEY_FILE` | string | `paperclip.credentials.ssh_private_key_file` |
| `AGENT_MODELS_DEFAULT_EXECUTABLE` | string | `paperclip.agent_models.default.env.CLAUDE_CODE_EXECUTABLE` |
| `AGENT_MODELS_FALLBACK_COMMAND` | string | `paperclip.agent_models.primary_fallback.adapterConfig.command` |
| `GOVERNANCE_REPOSITORIES` | list | `paperclip.governance_repositories.value` |
| `ALLOWED_SCOPE_ORGS` | list | `allowed_scope.orgs` |
| `COMPANY_NAME` | string | `naming.company.name` |
| `COMPANY_SITE_URL` | string | `naming.company.site_url` |
| `COMPANY_DEVELOPER_CHAT_URL` | string | `naming.company.developer_chat_url` |
| `COMPANY_FUNDING_GITHUB` | string | `naming.company.funding_github` |
| `ORCHESTRATOR_NAME` | string | `naming.orchestrator.name` |
| `ORCHESTRATOR_FORK_REPOSITORY` | string | `naming.orchestrator.fork_repository` |
| `ORCHESTRATOR_GITHUB_PLUGIN` | string | `naming.orchestrator.github_plugin` |
| `ORCHESTRATOR_MCP_URL` | string | `naming.orchestrator.mcp_url` |
| `ORCHESTRATOR_OAUTH_TOKEN_URL` | string | `naming.orchestrator.oauth_token_url` |
| `ORCHESTRATOR_UPSTREAM_REPOSITORY` | string | `naming.orchestrator.upstream_repository` |
| `ORCHESTRATOR_COMPANY_PREFIX` | string | `naming.orchestrator.company_prefix` |
| `AI_PRIMARY_PROVIDER` | string | `naming.ai.primary_provider` |
| `AI_PRIMARY_CLI` | string | `naming.ai.primary_cli` |
| `AI_PRIMARY_SETTINGS_FILE` | string | `naming.ai.primary_settings_file` |
| `AI_BROWSER_EXTENSION` | string | `naming.ai.browser_extension` |
| `AI_EXTERNAL_MCP_CONNECTOR` | string | `naming.ai.external_mcp_connector` |
| `AI_CLICKABLE_ARTIFACT` | string | `naming.ai.clickable_artifact` |
| `AI_FREE_PROVIDERS` | list | `naming.ai.free_providers` |
| `CREDENTIALS_VAULT_NAME` | string | `naming.services.credentials_vault.name` |
| `CREDENTIALS_VAULT_URL` | string | `naming.services.credentials_vault.url` |
| `MONITOR_NAME` | string | `naming.services.monitor.name` |
| `MONITOR_HOST` | string | `naming.services.monitor.host` |
| `INTERNAL_WIKI_HOST` | string | `naming.services.internal_wiki_host` |
| `SHARED_SERVICES_HOST` | string | `naming.services.shared_services_host` |
| `PRODUCT_MCP_URL` | string | `naming.services.product_mcp.url` |
| `PRODUCT_MCP_COMPOSER_PACKAGE` | string | `naming.services.product_mcp.composer_package` |
| `STAGING_APP_URL` | string | `naming.services.staging_app_url` |
| `DEV_APP_URL` | string | `naming.services.dev_app_url` |
| `CODE_QUALITY_BASE_URL` | string | `naming.services.code_quality_base_url` |
| `ALL_STAFF_EMAIL` | string | `naming.services.all_staff_email` |
| `SYSTEM_SENDER_EMAIL` | string | `naming.services.system_sender_email` |
| `SCREEN_SMOKE_REPOSITORY` | string | `naming.services.screen_smoke.repository` |
| `SCREEN_SMOKE_TEST_USER_VAULT_ITEM` | number | `naming.services.screen_smoke.test_user_vault_item` |
| `COMPOSER_VENDOR` | string | `naming.packages.composer_vendor` |
| `NPM_SCOPE` | string | `naming.packages.npm_scope` |
| `INFRA_PROVIDER` | string | `infrastructure.provider` |
| `INFRA_OWNER_TENANCY` | string | `infrastructure.ssh_gateway.tenancy`, `infrastructure.tenancies.owner.tenancy` |
| `INFRA_SSH_GATEWAY_REGION` | string | `infrastructure.ssh_gateway.region` |
| `INFRA_SSH_GATEWAY_SHAPE` | string | `infrastructure.ssh_gateway.shape` |
| `SSH_GATEWAY_HOST` | string | `infrastructure.ssh_gateway.host`, `environments_api.host` |
| `INFRA_SSH_GATEWAY_ALLOWED_SOURCES` | list | `infrastructure.ssh_gateway.allowed_sources` |
| `INFRA_SSH_GATEWAY_ACCOUNT` | string | `infrastructure.ssh_gateway.account` |
| `INFRA_COMPANY_TENANCY` | string | `infrastructure.targets.orchestrator.tenancy`, `infrastructure.tenancies.company.tenancy` |
| `INFRA_ORCHESTRATOR_REGION` | string | `infrastructure.targets.orchestrator.region` |
| `INFRA_ORCHESTRATOR_SHAPE` | string | `infrastructure.targets.orchestrator.shape` |
| `INFRA_ORCHESTRATOR_OCPUS` | number | `infrastructure.targets.orchestrator.ocpus` |
| `INFRA_ORCHESTRATOR_MEMORY_GB` | number | `infrastructure.targets.orchestrator.memory_gb` |
| `INFRA_ORCHESTRATOR_DATABASE` | string | `infrastructure.targets.orchestrator.database` |
| `INFRA_ORCHESTRATOR_ACCOUNT` | string | `infrastructure.targets.orchestrator.account` |
| `INFRA_COMPANY_TENANCY_HOSTS` | list | `infrastructure.tenancies.company.hosts` |
| `INFRA_OWNER_TENANCY_HOSTS` | list | `infrastructure.tenancies.owner.hosts` |
| `API_STAGING_DOMAIN` | string | `environments_api.staging.domain` |
| `API_STAGING_APP_DIR` | string | `environments_api.staging.app_dir` |
| `API_STAGING_WEBSOCKET_PORT` | number | `environments_api.staging.websocket_port` |
| `API_DEV_DOMAIN` | string | `environments_api.dev.domain` |
| `API_DEV_APP_DIR` | string | `environments_api.dev.app_dir` |
| `API_DEV_WEBSOCKET_PORT` | number | `environments_api.dev.websocket_port` |

### Onde cada grupo e usado

| Grupo | Quem le |
|-------|---------|
| `OWNER`, `AGENTS_MCP_REPOSITORY` | workers (`defaultOwner`, `defaultCoreRepository`, `ownerRepositoryPattern`) e os workflows `integration-source-gate`, `reset-aggregate-branches`, `apply-github-governance`, `github-operations`; todos os papeis (placeholders `<OWNER>`) |
| `PROJECT_*`, `PRODUCT_REPOSITORIES`, `ALLOWED_SCOPE_ORGS`, `GOVERNANCE_REPOSITORIES` | papeis e skills de fila, escopo e roteamento (baseline, CTO, DevOps, issue-queue-discovery) |
| `HELP_CENTER_*`, `TEAM_EMAIL`, `BRAND_MANUAL_PAGE`, `DOC_EXTRA_CONTEXT` | Documentadores, Design/UX, Marketing |
| `PAPERCLIP_*`, `AGENT_MODELS_*` | CTO (`by-role-cto-paperclip-operations`) e sync de agentes |
| `COMPANY_*`, `ORCHESTRATOR_*`, `AI_*`, servicos (`CREDENTIALS_VAULT_*`, `MONITOR_*`, `*_HOST`, `*_URL`, `*_EMAIL`), `SCREEN_SMOKE_*`, `COMPOSER_VENDOR`, `NPM_SCOPE` | bloco `naming`, citado por chave em todos os textos |
| `INFRA_*`, `SSH_GATEWAY_HOST`, `API_*` | SysAdmin (`by-role-sysadmin-server-provisioning`) e DevOps |

### Rotacao

O JSON versionado ate a 0.3.81 nunca teve token, senha ou chave: so nomes, hosts, URLs e referencias. Nao ha credencial a rotacionar por esta migracao. O historico do git continua com esses valores nao secretos; links de acesso controlado (pasta de credenciais) dependem da permissao da conta, nao do link.

## Placeholders

| Placeholder | Campo / env |
|-------------|-------------|
| `<OWNER>` / `<env.OWNER>` | `owner.value` → `OWNER`, `PROJECT_ORG`, … |
| `<OWNER>/agents-brain-community` | `github.core_repository.value` → `AGENTS_MCP_REPOSITORY` |
| `<PROJECT_URL>` | `project.url.value` → `PROJECT_URL` |
| `<PROJECT_NUMBER>` | `project.number.value` → `PROJECT_NUMBER` |
| `<HELP_CENTER_URL>` | `documentation.help_center_url.value` |
| `<HELP_CENTER_HOST>` | `documentation.help_center_host.value` |
| `<TEAM_EMAIL>` | `documentation.team_email.value` |
| `<BRAND_MANUAL_PAGE>` | `documentation.brand_manual_page.value` (página na wiki de ajuda) |
| `<DOC_EXTRA_CONTEXT>` | `documentation.extra_context_sources.value` (opcional: fontes extras de contexto do Documentador, como listas de tarefas de clientes; fica vazio no repositório público) |

## Ambientes e smoke de tela

Os textos citam "o ambiente de dev", "o ambiente de staging", "a wiki de ajuda" e "o site
institucional". Os endereços ficam aqui: `naming.services.dev_app_url`,
`naming.services.staging_app_url`, `documentation.help_center_url` e
`naming.company.site_url`. O smoke de tela usa `naming.services.screen_smoke`
(runner, pasta dos specs, item do usuário de teste no cofre de credenciais e nomes das
variáveis). Usuário e senha de teste nunca entram nos textos nem nesta configuração.

## Orquestrador (`paperclip`)

Os endpoints do orquestrador, o ID da empresa, os caminhos do servidor e as
referências de credenciais usadas pelo CTO ficam no bloco `paperclip`, cada um
na sua Secret; tokens, senhas e chaves permanecem no runtime ou nas referências
autorizadas de credenciais.

## Nomes concretos (`naming`)

Os textos do repositório (`agents/`, `AGENTS.md`, READMEs, `workers/**/*.md`)
são genéricos e open source: não citam nomes de provedor ou modelo de IA, do
orquestrador, da empresa, de produtos, domínios ou pessoas. Eles citam o papel
(o orquestrador, o provedor principal de IA, a empresa) ou a chave desta
configuração. Os nomes concretos ficam somente nas Secrets do bloco `naming`:

| Chave | Conteúdo |
|-------|----------|
| `naming.company` | Nome da empresa e org GitHub |
| `naming.orchestrator` | Nome do orquestrador, fork, plugin GitHub e endpoints MCP |
| `naming.ai` | Provedor principal de IA, CLI, extensão de navegador, conector MCP externo e provedores gratuitos |
| `naming.services` | Cofre de credenciais, monitor, wikis, hosts e serviço de qualidade de código |
| `naming.packages` | Vendor Composer e escopo npm da organização |

O modelo de cada agente fica em `paperclip.agent_models`.

Nomes de branch não entram nos textos nem nesta configuração: os textos citam
somente o papel da branch (branch da empresa, de integração, de homologação, de
produção, da task, de RC). Os nomes reais ficam apenas no código e nos
workflows que executam as operações git.

## Limite operacional

`runners.defaults.DEVELOPER_WORKING_LIMIT` está definido como **5** e é um teto
absoluto para `Working`. Com cinco tasks, a seleção de novas tasks e qualquer
mutação que tente colocar uma sexta task em `Working` devem ser recusadas. A
única exceção é o P1 `DevOps` processar `Deploy`, sem aumentar `Working`.

O dispatcher lê o valor canônico a cada execução e falha fechado quando ele
está ausente ou inválido. Não use override de ambiente ou do projeto para
alterar esse limite sem mudar a configuração versionada.

## Fork checklist

1. `cp config/ecosystem.env.example config/ecosystem.env && chmod 600 config/ecosystem.env` e preencher os valores do fork.
2. `npm run config:check` (nenhuma Secret obrigatoria faltando) e `npm run config:resolve`.
3. `node scripts/ecosystem-config.mjs push-secrets --repo <OWNER>/agents-brain-community` e rodar o workflow `Ecosystem config secrets`.
4. Nunca gravar valor real em `config/ecosystem.config.json` nem `GITHUB_TOKEN` em qualquer arquivo.

`config/board.json` e excecao: o plugin do orquestrador le o arquivo direto do GitHub, sem acesso a Secrets. Ele so traz colunas, regras e nomes curtos de repositorios da org, sem segredo nem dado pessoal.

## Board declarativo (`board.json`)

`config/board.json` e a fonte unica do board: colunas e semantica, quem move
cada coluna, limites, repositorios e admissao. Os plugins do orquestrador leem
este arquivo do repositorio de governanca e derivam dele o mapeamento de
colunas; a configuracao manual do painel vira so override visivel, com aviso
quando diverge.

| Semantica | Significado | Efeito no plugin |
|-----------|-------------|------------------|
| `backlog` | Ideia ainda nao liberada | nao abre task; com `backlogPromotion` ligado, o plugin promove um pacote (sub-issues) para a primeira `queue` quando `queue`, `in_progress` e `review` estao vazias e nenhum agente executa |
| `queue` | Fila operacional (`Ready`) | abre task para o agente de entrega |
| `in_progress` | Em execucao (`Working`, teto `limit`) | abre task; com responsavel humano, fica com ele |
| `review` | Em homologacao (`In Review`) | nao abre task |
| `deploy` | Autorizacao humana de publicar (`Deploy`) | reabre a task para a publicacao |
| `blocked` | Controle humano | nao abre task |
| `done` | Concluido | nao abre task |

`repositories: "owner"` cobre todos os repositorios de `owner.value`; uma lista
restringe. `admission` segue a ordem de prioridade do board (uma task aberta
por agente, labels de prioridade e agente exclusivo de pane geral). O agente
exclusivo so segura a admissao enquanto tem task `in_progress` com run ativo
(`exclusive_agent_busy`); fora disso, o motivo de espera e o teto de `Working`
(`working_limit`).
Mudou o board? Altere este arquivo pelo fluxo de release; nunca so no painel.
