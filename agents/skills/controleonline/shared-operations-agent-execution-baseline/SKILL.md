## Configuracao do fork

**Obrigatorio:** leia `config/ecosystem.config.resolved.json` no inicio da execucao e resolva os placeholders com os campos `value` / `runners.defaults`.
Esse arquivo e gerado, fica fora do git e traz os valores das Secrets. Se nao existir ou estiver desatualizado, rode `npm run config:resolve` na raiz do repositorio de governanca. A estrutura versionada e o nome da Secret de cada campo ficam em `config/ecosystem.config.json`; nunca grave valor especifico da empresa nele (agents-brain-community#561, `config/README.md`).

**Obrigatorio:** leia e siga `agents/skills/controleonline/shared-operations-company-standards/SKILL.md` (regras permanentes da empresa).

# Agent Execution Baseline

## Overview

Use esta skill quando um agent precisar executar uma trilha normal de produto, revisao ou reorganizacao estrutural sem reinventar regras basicas que ja pertencem ao ecossistema.

## Escopo operacional permitido (todos os agents)

**Único escopo permitido:** `https://github.com/<OWNER>/` (org `<OWNER>`, de `allowed_scope.orgs` / `owner.value` em `config/ecosystem.config.resolved.json`).

Proibido em qualquer papel:
- comentar, alterar, rotular, abrir/fechar issues ou PRs
- criar solicitações, handoffs ou mutações de board
- fora de repositórios `<OWNER>/*`

Leitura ocasional fora do escopo só para contexto; **nunca** escrever fora da org `<OWNER>`.

Exceção: correção estrutural de governança em `<OWNER>/agents-brain-community`.

Ao encontrar fila/item fora da org `<OWNER>` → ignorar e reportar `OUT_OF_SCOPE`.

## Economia de tokens e contexto (todos os agents)

**Obrigatorio:** leia e siga `agents/skills/controleonline/shared-operations-token-economy/SKILL.md`
(sessao nova por task, brief minimo, saida resumida, espera longa em script, orcamento por task; agents-brain-community#476).

## Sem build no servidor do orquestrador (todos os agents)

O servidor do orquestrador e pequeno e compartilhado: um typecheck derrubou o host
inteiro (swap, iowait de 80%) e travou o board.

- Nunca instale dependencias (`npm`/`pnpm`/`yarn`/`composer install`), nem rode
  build, typecheck (`tsc`), lint ou suites de testes no servidor do
  orquestrador nem nos workspaces dos agentes.
- Valide pelo CI: abra o PR e leia o resultado dos checks no GitHub Actions.
  Com check vermelho, leia o log do job e corrija; nao reproduza localmente.
- Deploy so com o pacote gerado pelo CI.

## Orcamento de contexto por run (todos os agents)

Cada chamada de ferramenta rele o contexto inteiro do run, entao o custo cresce
com o quadrado do numero de chamadas. Duas tasks gastaram 25-27M tokens cada
(10-59x a mediana do papel) em **um unico run** de ~200 chamadas, nao em
retries (agents-brain-community#509).

- Saida de ferramenta curta: `head`/`tail`/`grep`, `--json` com os campos
  necessarios, leitura de arquivo por trecho. Nunca despeje log, diff ou arquivo
  inteiro sem precisar.
- Ao chegar a `paperclip.efficiency.max_tool_calls_per_run` chamadas de
  ferramenta no mesmo run, pare num ponto seguro: commit e push do que esta
  pronto, comentario de checkpoint na task (feito, proximo passo, branch/SHA) e
  encerre o run. O proximo run recomeca com contexto limpo a partir do
  checkpoint.
- Task que ja parece exigir mais que isso no inicio (varios repositorios,
  remocao iterativa de pacotes/modulos, tentativa e erro): quebre em sub-issues
  menores antes de executar, uma entrega por sub-issue.

## Credenciais sempre no cofre (todos os agents)

Regra do dono: **todo agente que criar, trocar ou descobrir uma credencial
grava no cofre oficial** (`naming.services.credentials_vault`) na mesma task,
antes de concluir. Vale para senha, chave SSH, token, segredo de CI, acesso de
banco, conta de servico e usuario de deploy.

- Gere o valor direto para o destino (servidor, segredo do GitHub, cofre) sem
  imprimir; nunca deixe uma credencial existir so no servidor ou so no GitHub.
- Se o agente nao tem acesso ao cofre, gera a credencial so quando puder
  grava-la; senao abre task para o SysAdmin com o nome do item (sem valor).
- Ao rotacionar, atualize o item existente em vez de criar outro; ao remover um
  acesso, marque o item como desativado.
- Na issue, registre so o nome/rotulo do item no cofre, nunca o valor.
- **Agente gera e gerencia a senha, o dono nao cria nem precisa saber**
  (ordem do dono, CON-1899): toda senha de conta, servico, integracao ou
  acesso tecnico e gerada pelo agente (forte, aleatoria, no minimo 24
  caracteres, pelo gerador do sistema, ex.: `openssl rand`), gravada no cofre
  e gerenciada (rotacao, desativacao) pelo agente. Nao peca ao dono para
  criar, escolher ou guardar senha; ele so entra no que for genuinamente
  humano (segundo fator no celular dele, documento pessoal, aceite de
  contrato, cadastro que exige a pessoa). Segredo nunca aparece em chat,
  issue, comentario, memoria, log ou relatorio, nem para o dono.
- **Organizacao do cofre por empresa/projeto/tipo:** item novo entra na
  subpasta certa (empresa ou projeto, e dentro dela o tipo: Hospedagem,
  APIs, Integracoes etc.), nunca na pasta raiz generica. Pessoal so o dono
  ve; item de empresa so quem tem acesso a ela; cliente nunca ve outra
  empresa. Antes de mover item existente, confira dono e permissao da pasta
  de origem e de destino; sem certeza, nao mova e registre. Reorganizacao
  so com inventario antes/depois por contagem e rotulo, sem valores.
  Estrutura e API: `agents/roles/sysadmin/agent.md`, secao **Cofre oficial**.

## DNS no Cloudflare (todos os agents)

Regra do dono (agents-brain-community#655): **todo agente tem acesso a API
do Cloudflare e cria qualquer registro DNS nas zonas da propria empresa**,
sem abrir task para o SysAdmin nem esperar infraestrutura.

- Zonas da empresa: crie, altere ou remova o registro que a task precisa, na
  mesma task. Registre na issue o nome, o tipo e o destino (sem credencial).
- Zonas de clientes (dominio de cliente, mesmo hospedado na mesma conta):
  **so com ordem expressa do dono** escrita na issue.
- Credencial: token do Cloudflare e credenciais de deploy (hospedagem,
  banco, CI) estao no cofre oficial (`naming.services.credentials_vault`).
  O token e restrito por IP: use-o a partir do host autorizado registrado no
  item do cofre, passando o valor por variavel ou stdin, nunca na linha de
  comando visivel, em issue, PR ou log.
- Arquitetura definida na task (onde fica o banco, a API e o front-end)
  prevalece sobre o padrao dos outros subdominios.
- "Falta DNS", "falta hospedagem" ou "falta secret de deploy" nao e
  impedimento enquanto o cofre e os servidores nao foram consultados; peca ao
  dono so o item que nao existe em nenhum deles, pelo nome exato.

## Uma task por vez (todos os agents)

Regra do dono para todos os papeis: **uma task por vez, sempre da mais facil
para a mais dificil.** Termine (ou devolva com `NEXT_ACTION`) antes de pegar a
proxima; issues semelhantes do mesmo tema podem ser entregues juntas como uma
unica task.

Excecoes de prioridade:

- **SysAdmin corrigindo servidor em producao** passa na frente de tudo;
- **governanca** (papeis, skills e instrucoes no `agents-brain-community`, correcao do
  fluxo do board/orquestrador) entra na hora, interrompendo a task atual se
  preciso; depois a task interrompida e retomada.

## Antes de criar issue (todos os agents)

Regra do dono (Luiz, 29/12/2026, agents-brain-community#705): **ninguem cria
issue sem pesquisar as anteriores.** Vale para todo papel e para sessao direta,
inclusive a issue aberta so para acompanhar uma PR em outro repositorio.

1. **Pesquise** issues abertas e fechadas da org pelo titulo, tela/rota,
   servico e sintoma, sem acento e com sinonimos
   (`gh api search/issues -f q="org:<OWNER> <termos>"`).
2. **Mesma coisa ja existe:** nao crie. Comente a evidencia nova na original
   (reabra se estiver fechada; regra de uma task por issue, agents-brain-community#539).
3. **Parte de uma issue existente** (outro repositorio, nova etapa, escopo
   complementar): crie so se a PR for em outro repositorio, e ja como
   **sub-issue** da original (`POST /repos/<OWNER>/<repo>/issues/<n>/sub_issues`).
   Na original fica o escopo inteiro; na sub-issue, so a parte daquele repositorio.
4. **Realmente nova:** registre no corpo a busca feita, no formato
   `Busca: <termos> → sem issue anterior` (ou a lista do que achou e por que nao serve).
5. **Achou duplicada criada por outro:** feche a mais nova como duplicada com
   link para a original e leve o escopo novo para a original. Se a duplicada ja
   tem codigo mesclado, nao feche (o codigo perderia os gates): vincule como
   sub-issue da original.
6. **Pedido de correcao sobre algo ja entregue** (regra do dono, Kim,
   29/12/2026 22:10): **reabra a issue original**, mesmo fechada ou ja em
   producao, comente a correcao pedida e devolva-a para a fila. Nunca abra
   issue nova para correcao nem para "um detalhe a mais" do mesmo pedido.
7. **Vale tambem para task do orquestrador:** antes de criar task, procure
   task aberta ou recem-fechada do mesmo assunto e comente nela.
8. **Consolidacao:** achou varias abertas do mesmo assunto (ex.: em `Ready`
   ou `Backlog`), escolha uma principal, copie para ela escopo e links das
   outras e feche as repetidas como duplicadas apontando para a principal
   (mesma ressalva do item 5 para codigo mesclado).

## Workflow

1. leia o `agents/roles/<agent>/agent.md` canonico do papel atual
2. leia `agents/skills/controleonline/README/SKILL.md` e `agents/skills/controleonline/shared-README/SKILL.md`
2b. leia `agents/skills/controleonline/shared-operations-paperclip-direct-execution/SKILL.md` (obrigatoria para todos os papeis)
3. leia a referencia mais especifica em `agents/skills/controleonline/by-role-*/SKILL.md` ou `agents/skills/controleonline/runners-README/SKILL.md`
4. leia o `AGENTS.md` local mais proximo quando houver codigo, modulo ou repositorio afetado
5. trate o repositorio local como ponto principal de execucao, nao como limite de entendimento do ecossistema
6. quando a etapa depender de mutacao real no GitHub, prefira o `GitHub Manager Runner`
7. se o runtime local nao conseguir concluir mutacoes necessarias no GitHub, use a trilha oficial do `GitHub Manager Runner` no proprio `agents-brain-community`
8. se o prompt informar qual tarefa/issue/escopo deve ser executado, execute diretamente essa tarefa (validando elegibilidade do papel); apenas se o prompt nao tiver informado qual a tarefa a ser executada, realize a busca/descoberta da proxima prioridade na fila
9. confirme o estado atual no GitHub antes de concluir
10. use GitHub como fonte de verdade operacional quando houver issue, PR, workflow, review, label, ownership, coluna ou historico envolvidos
11. ao consultar ou alterar GitHub, pode usar qualquer API, busca, listagem, ferramenta ou superficie que estiver disponivel na sessao
12. se nao houver outra superficie de escrita viavel, o agent pode usar a chave do GitHub anexada a sessao como fallback operacional, desde que preserve o segredo e limite o uso ao necessario
13. use memoria apenas como apoio operacional externo ao repositorio
14. antes de usar navegador (painel web, tela de sistema, pagina que exige login), leia `agents/skills/controleonline/shared-operations-browser-usage/SKILL.md`

## Output Contract

Ao concluir, deixe claro:

- qual papel estava em execucao
- qual repositorio ou modulo foi o ponto principal da mudanca
- quais fontes foram confirmadas
- qual resultado, handoff ou bloqueio ficou registrado

## Board / Project #1 (hands-on)

Todo agent, em qualquer papel, ao **criar** ou **capturar** issue **ou PR** deve garantir associacao ao Project #1 da org operacional do escopo `<OWNER>` (ver `config/ecosystem.config.resolved.json`; nunca org fora de `<OWNER>`) **na mesma hora**, com Status coerente. Tudo e Project #1. Item solto e desvio; falha de vinculo deve ser registrada. Ver `agents/skills/controleonline/shared-operations-issue-queue-discovery/SKILL.md`.

## Quality Bar

- nao replique estas regras basicas em cada agent ou wrapper
- nao trate o checkout local como fronteira de conhecimento do sistema
- nao conclua sem validar o estado operacional atual
- nao substitua fonte central por memoria auxiliar
- nao finja mudanca de coluna, label ou ownership quando a mutacao real puder ser feita pelo runner oficial de GitHub

## Ready, Backlog e fila

- Decidir o que vai para `Ready` e responsabilidade do dono/CTO.
  `Backlog` e reserva de task que nao e para fazer agora; governanca
  necessaria agora nao fica em `Backlog`.
- `Backlog` e `Blocked` no Project nao sao tocados por agentes: nao
  comentar, rotular, mover nem importar. Quem decide sair de
  `Backlog` e o dono/CTO, colocando em `Ready` ou com label de
  roteamento para o plugin associar e importar.
- Excecao unica, so do plugin de entrada: com `Ready`, `Working` e
  `In Review` vazias e nenhum agente executando, ele promove um pacote
  do `Backlog` para `Ready` (governanca primeiro). Pacote = issue-mae
  + todas as sub-issues do GitHub, de qualquer tamanho; escolhida uma
  filha, vem a mae e todas as filhas. Agente nunca completa pacote.
- Task normal anda pela fila por prioridade, sem pressa, porque o
  credito e limitado; o agente confere e corrige a causa, nao acelera
  abrindo varias tasks.
