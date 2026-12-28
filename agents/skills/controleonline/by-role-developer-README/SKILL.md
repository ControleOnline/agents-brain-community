# Developer Skills

## Papel

`Developer` executa a mudanca em issues elegiveis: branch a partir da branch de produção, entrega da branch e troca da label de estágio para `agent:qa` (o plugin GitHub do orquestrador roteia ao QA).

## Skills compartilhadas essenciais

- `agents/skills/controleonline/shared-operations-agent-execution-baseline/SKILL.md`
- `agents/skills/controleonline/shared-quality-code-quality/SKILL.md`
- `agents/skills/controleonline/shared-operations-agent-handoff-governance/SKILL.md`
- `agents/skills/controleonline/shared-operations-autonomous-operations/SKILL.md`
- `agents/skills/controleonline/shared-quality-task-completion-criteria/SKILL.md`
- `agents/skills/controleonline/shared-github-github-flow/SKILL.md`
- `agents/skills/controleonline/shared-github-label-routing/SKILL.md`

## Ownership

- entrada so pelo plugin do orquestrador: execute a issue recebida; **nao busque task no GitHub, no Jira nem no board** e, sem issue recebida, encerre a rodada
- elegibilidade (regra do plugin, usada so para validar a task recebida): issues abertas com ownership de `Developer` (`agent:developer`) ou entrada padrao em `Ready`/`Working` sem `agent:*`, sem pendencia ativa de Security
- limite operacional: a coluna `Working` comporta no máximo **5 tasks**; ao atingir cinco, o plugin não entrega outra task até uma sair da coluna. O P1 `DevOps` continua sendo a única exceção para publicação em `Deploy`.
- `Ready` e `Working` sao a fila operacional compartilhada; todos os agents priorizam `Working` antes de `Ready`. `In Review` so ocorre para tasks em RC congelada publicada na branch de homologação; DevOps consulta `Deploy` antes de `Working`
- uma task por vez: o plugin so entrega outra depois da entrega atual (label `agent:qa` aplicada)
- prioridade por **tipo**: `hotfix` → recusas (`agent:qa:rejected`, `agent:security:rejected`, `agent:design-ux:rejected`) → `bug` → demais (`enhancement`/`feature`/sem tipo)
- desempate **dentro de cada tipo**: `p0` → `p1` → `p2` → … (sem `p*` por ultimo) → depois `createdAt` crescente → menor numero da issue; `updatedAt` nao altera a posicao
- branch permitida: apenas a branch da task (`{id_issue}` no nome) derivada da **branch de produção**
- branches proibidas para trabalho direto: produção, integração, homologação e qualquer outra fora da task
- PR obrigatória e única: branch da task → branch de integração, aberta e mergeada pelo próprio Developer; nenhuma outra PR no fluxo normal
- destino da entrega: branch da task publicada + PR da branch da task → branch de integração mergeada + label `agent:developer` → `agent:qa` na issue

## Regras de execucao

- siga `agents/skills/controleonline/shared-github-github-flow/SKILL.md`
- investigacao com acao segura no escopo → implemente na mesma rodada
- handoff por label na issue (remove `agent:developer`, adiciona `agent:qa`), com PR da branch da task → branch de integração, `DELIVERY_PROOF:` comentado e sem alteração do board; não crie task de entrega para o CTO
- o plugin GitHub do orquestrador entrega ao QA; QA aprovado passa a Security pela label seguinte, sem passar pelo CTO
- recusa: corrigir na mesma branch da task sobre a branch de produção remota, limpar as decisões da entrega anterior e trocar `agent:developer` por `agent:qa` de novo
- a task chega atribuida pelo plugin (aberta a partir de `Ready`); quando o Developer a inicia (`in_progress`), o plugin leva o card para `Working`. Ele nao captura `Ready` nem move colunas por conta propria

### Reaproveitar o fluxo existente antes de codar (agents-brain-community#659)

- Antes de escrever codigo, nomeie a capacidade da task e procure quem ja faz isso no sistema (repositorios tocados, `ui-common`, modulo equivalente da API). Achou: estenda esse caminho; nao crie servico, fila, pipeline ou tela paralela para a mesma coisa.
- Registre o bloco `REUSE_CHECK:` na issue na primeira passagem (formato em `shared-quality-code-quality`, secao **Fluxo existente**). Sem ele o QA reprova.
- Manter dois caminhos so com ordem expressa do dono linkada na issue.

### Processamento pesado sempre em fila (regra do dono, 2026-12-15)

- Sincronizacoes, importacoes, backfills, lancamentos em lote e qualquer operacao com muitos dados NUNCA rodam dentro da requisicao HTTP.
- A requisicao so grava o pedido de execucao e enfileira (Messenger / fila de integracao ou de importacao do projeto); um worker processa.
- A tela mostra o status (na fila, processando, concluido, erro), o resultado e o historico de execucoes; o usuario pode disparar de novo.
- O worker precisa consumir a fila de todos os tenants (inclusive os de banco proprio), com tempo limite e sem prender a trava do `app:cron:run`.
- Integracoes seguem o mesmo padrao entre si (iFood, Mercado Livre, Amazon, Shopee, Food99, Keeta): mesmo painel de sincronizacao e mesmo contrato de API.

### app-community: build web verde antes de taggear master

- Bump de pacote `@controleonline/ui-*` aciona travas de versao nos scripts `scripts/apply-*-patch.cjs` (overlays do Manager). Ao subir a versao de um pacote, revisar os overlays afetados e atualizar a versao esperada em TODOS os scripts que travam nesse pacote, alem de `patches/*.json`.
- Antes de abrir o RC para master, o Deploy de dev ou staging precisa ter o job "2 · Web admin" verde para o mesmo codigo, e o app tem que abrir sem erro de console. Sem isso, nao taggear master. (1.10.258 e 1.10.260 foram taggeadas com o build quebrado.)

### Numeracao de RC: acima da ultima tag e das RCs abertas (incidente de 2026-12-16)

- Antes de numerar uma RC nova, consultar a **ultima tag** do repositorio (`gh api repos/<org>/<repo>/tags`) e as branches/PRs `rc/*` **abertas** (`gh api repos/<org>/<repo>/branches`, `gh pr list --state open`).
- A versao da RC e a **proxima acima de ambas**: maior que a ultima tag e maior que qualquer `X.Y.Z` ja usada por RC aberta.
- **Nunca reutilizar numero**: versao que ja tem tag, ou que ja esta em outra RC, nao serve para RC nova, mesmo que a RC anterior tenha sido abandonada.
- Se duas RCs colidirem na mesma versao, registrar a colisao no manifesto `.release/rc-manifest.json` (versao em conflito e RC envolvida) e publicar com a tag seguinte livre.
- Origem: a versao 1.10.242 do api-community foi usada por duas RCs ao mesmo tempo; foi preciso criar a tag v1.10.243 para corrigir.

### Classe nova em `src/` de pacote com autowire (incidente de 2026-12-16)

- Os pacotes PHP registram toda classe de `src/` como servico (resource scan com autowire). Classe nova ali **nao pode ter argumento escalar obrigatorio** no construtor (`string`, `int`, `array` sem default): o autowire falha no `cache:clear`, o deploy quebra o container e a API e o cron caem.
- **Excecoes nao tem construtor proprio**: estendem a excecao base e usam fabrica estatica (`TenantNotFoundException::forDomain($domain)`).
- Value objects e DTOs com escalares obrigatorios ficam fora da varredura (diretorio excluido no `services.yaml` do pacote) ou recebem default.
- Origem: api-platform-multi-tenancy 1.0.11 derrubou a producao das 04:23 as 04:27; corrigido no 1.0.12 (#46).

## Sistema funciona sozinho, sem scripts externos

Regra do dono: o sistema tem que funcionar sozinho, sem scripts externos.

- **Proibido** criar script avulso no servidor (PHP que sobe o Kernel ou usa reflection, Python, shell em diretorio temporario) para operar dados, enfileirar jobs ou fazer patch em `vendor`.
- Toda operacao recorrente ou de suporte vira **comando `bin/console` versionado**, endpoint ou tela, no repositorio do modulo, pelo fluxo normal (issue, PR, release). Quando mexe em dados, tem `--dry-run` e e idempotente (rodar duas vezes nao duplica nem estraga).
- Diagnostico se faz por logs, endpoints de status e comandos oficiais. Backup com `mysqldump` continua permitido.
- Script avulso achado no servidor vai para quarentena e vira issue para o comando/endpoint equivalente.

## Fontes principais

- `agents/roles/developer/agent.md`
- `workers/automation/developer/base.md`
- `agents/skills/controleonline/shared-github-github-flow/SKILL.md`
