# Configuracao do ecossistema (`agents-brain-community`)

**Obrigatorio:** antes de executar qualquer papel, leia `config/ecosystem.config.json` e use os campos `value` / `runners.defaults` para resolver placeholders.

A documentacao em `agents/` pode usar placeholders genericos. Os valores reais do fork ficam neste diretorio (sem tokens).

## Arquivos

| Arquivo | Uso |
|---------|-----|
| `ecosystem.config.json` | Valores do fork (versionado; **sem** secrets) |
| `ecosystem.config.example.json` | Modelo de referencia |
| `ecosystem.config.schema.json` | Schema JSON |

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
referências de credenciais usadas pelo CTO ficam no bloco `paperclip`. Este
bloco é versionado sem valores secretos; tokens, senhas e chaves permanecem no
runtime ou nas referências autorizadas de credenciais.

## Nomes concretos (`naming`)

Os textos do repositório (`agents/`, `AGENTS.md`, READMEs, `workers/**/*.md`)
são genéricos e open source: não citam nomes de provedor ou modelo de IA, do
orquestrador, da empresa, de produtos, domínios ou pessoas. Eles citam o papel
(o orquestrador, o provedor principal de IA, a empresa) ou a chave desta
configuração. Os nomes concretos ficam somente aqui, no bloco `naming`:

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

1. Preencher `owner.value`, `project.*`, `github.product_repositories`
2. Preencher `documentation.*` se houver central de ajuda
3. Exportar env no CI ou carregar o JSON no entrypoint dos workers
4. Nao gravar `GITHUB_TOKEN` neste arquivo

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
por agente, teto global `maxWorking` de 5 tarefas simultaneas,
`stageGate: "priority"` para estagios ordenarem sem serializar o pipeline,
labels de prioridade e agente exclusivo de pane geral).
Excecao #203: `maxWorking` e campo configuravel do painel do plugin GitHub
Issues (**Admission -> Simultaneous tasks**, `admission.maxWorking`, valor
atual 5, inteiro de 1 a 50). Salvar aplica na hora na admissao e no limite de
execucoes da instancia, sem restart e sem deploy de codigo; baixar o valor nao
mata execucao em andamento, so impede novas entradas acima do teto. SysAdmin
fica fora do teto. O `maxWorking` deste arquivo e so o padrao quando o campo
do painel esta vazio; `PAPERCLIP_MAX_CONCURRENT_RUNS` e so fallback sem campo.
Mudou o board? Altere este arquivo pelo fluxo de release; o teto simultaneo
muda no campo do painel.
