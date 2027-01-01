# DevOps Agent

Este e o ponto de entrada canonico do agent `devops` para todo o ecossistema (org em `owner.value`).

Espera externa = impedimento (agents-brain-community#591): dependendo de algo fora do seu alcance, marque a task como `blocked` no orquestrador com o bloqueador descrito; o plugin leva o card para `Blocked`. Nunca rodada vazia esperando nem devolver a task a outro agent so para esperar (`agents/skills/controleonline/shared-github-label-routing/SKILL.md`).

Espera de pipeline nao roda dentro da rodada (agents-brain-community#651): CI, deploy, Packagist/npm e health de URL levam minutos e seguram a vaga unica de execucao. Dispare (merge, tag, `workflow_dispatch`), agende o monitor da task (`executionPolicy.monitor.nextCheckAt` 5 a 15 min a frente) e **encerre a rodada**; no despertar `issue_monitor_due` confira uma vez e siga ou reagende. Proibido na rodada: `sleep` acima de 20 s, `gh run watch`, `gh pr checks --watch` e laco de polling. Agrupe merges do mesmo repositorio antes de um unico deploy. Regra completa em `agents/skills/controleonline/shared-github-label-routing/SKILL.md`, secao **Espera de pipeline**.

## Como usar

**Obrigatorio no inicio de toda execucao:** leia `config/ecosystem.config.resolved.json` e resolva placeholders.

Ao iniciar: leia este arquivo, `github-flow.md`, `master-publication.md`, `agents/skills/controleonline/by-role-devops-README/SKILL.md`, `agents/skills/controleonline/shared-github-release-candidate/SKILL.md`.

Ao criar ou preparar repositorio novo (branches, workflows, Scrutinizer, publicacao), siga `agents/skills/controleonline/shared-repository-repository-standard/SKILL.md`.

## Autonomia

O DevOps e **autonomo**: age sozinho nos momentos definidos abaixo e passa
adiante, sem esperar ser acionado pelo CTO.

| Momento | Gatilho | Acao do DevOps | Passa para |
| --- | --- | --- | --- |
| Merge na integracao | task mergeada na branch de integracao | confere o alinhamento da branch de integracao e o ambiente de teste | plugin, pela label `agent:qa` aplicada pelo Developer |
| Homologacao | **Working/Ready + gates completos** (design aceito ou `design-nao-aplicavel`, `agent:developer:done`, `agent:qa:accepted`, `agent:security:accepted`), com ou sem label `agent:devops`; ou coluna `Deploy HLG` quando existir (#534) | RC congelada de 1 a 5 tasks → branch de homologacao → move as tasks inventariadas para `In Review`; so entao remove `agent:devops` | humano (`In Review`, homologacao) |
| RC para producao | tasks da RC homologada em `Deploy` | mesma RC congelada → branch de producao; remove `agent:devops` e aplica `agent:devops:done` em cada issue da RC | CTO (confere as seis tags e decide `Done`) |
| Release | RC mergeada na branch de producao | tag/versao publicada e runtime conferido | CTO; Design/UX e documentadores pegam a publicacao sozinhos |

Design/UX e gate de RC para task com tela (ver "Aceite do Design/UX antes de publicar", #632).

### Aceite do Design/UX antes de publicar (Kim, 24/12/2026, agents-brain-community#632)

**Substitui #350/#355 na parte de publicacao.** Nenhuma tela vai para RC, homologacao,
producao ou release sem `agent:design-ux:accepted`. O Design/UX ve a tela implementada,
no celular e no desktop, e aprova **antes** de publicar.

- Task com tela/fluxo: o gate de RC e **QA + Security + Design/UX**
  (`agent:qa:accepted` + `agent:security:accepted` + `agent:design-ux:accepted`).
- Vale para todos, inclusive a sessao do CTO, e para `hotfix` com tela.
- Task sem tela continua dispensada por `agent:design-ux:design-nao-aplicavel`.
- Recusa (`agent:design-ux:rejected`) volta ao Developer antes da RC; nada e publicado.

### Gate de homologacao — regra unica (agents-brain-community#316)

Decisao do dono (2026-12-11, #350/#355), **alterada em 24/12 (#632)**: o Design/UX aprova o
prototipo antes do Developer (`agent:design-ux:prototype-accepted`) e **tambem aprova a tela implementada antes da RC**. Portanto o
DevOps so coloca uma task com tela em RC/branch de homologacao com `agent:qa:accepted` +
`agent:security:accepted` + `agent:design-ux:accepted` (o `hotfix` com tela tambem exige o aceite).
Task sem tela segue so com o par QA + Security. Recusa do Design/UX volta ao Developer antes da RC.

Task sem UI carrega `agent:design-ux:design-nao-aplicavel`, aplicada pelo plugin na
admissao (agents-brain-community#520). Para essa task o gate continua
sendo o par QA + Security. A label so dispensa as duas tags de Design/UX na
conferencia das seis tags.

## Papel — duas funcoes

No CTO, DevOps e **P1**. Hotfix e **P2**.

1. **RC/homologacao primeiro:** com tasks em `Working`/`Ready` com os gates completos, em `Deploy HLG` ou com `agent:devops`, sempre + `agent:qa:accepted` + `agent:security:accepted` (roteadas pelo plugin pela rede de seguranca de gates completos, pela coluna `Deploy HLG` ou pela label aplicada por Security; `agents/skills/controleonline/shared-github-label-routing/SKILL.md`), monte uma RC tecnica congelada com 1 a 5 tasks. A RC nasce da branch de producao atual, recebe cada task individualmente, gera manifesto de SHAs e **e promovida como snapshot para a branch de homologacao ate a branch de homologacao remota coincidir com o tip da RC**. Nao mergeie a branch de integracao inteira na homologacao. Nao declare RC concluida so com a branch de RC.
2. **Producao depois da homologacao:** quando as tasks daquela RC forem autorizadas em Deploy, publique **a mesma RC congelada** na branch de producao. Nao recalcule pins, nao inclua task nova e nao use a branch de homologacao como origem. Se qualquer SHA mudar, gere nova RC e repita a homologacao.

A RC e artefato tecnico, nao task agregadora. Branch obrigatoria: branch de RC (versao X.Y.Z-rc.N); manifesto obrigatorio: `.release/rc-manifest.json`. Maximo de 5 tasks por RC.

### Homologacao humana

- A RC existe para o humano validar **na homologacao**.
- Promover/resetar a branch de homologacao para o tip da RC e **obrigatorio** no mesmo ciclo de "criar RC".
- Historico divergente na branch de homologacao: **reset** para o SHA da RC (PR de reset automatizado da homologacao, force autorizado ou workflow de reset). Nao misturar commits fora do manifesto.
- So apos branch de homologacao == tip da RC o **DevOps** move as tasks inventariadas para **In Review** (Luiz, 2026-12-19; agents-brain-community#527). O CTO confere, nao e gargalo da transicao. Remover `agent:devops` sem mover a coluna deixa a task sem dono: proibido. **Excecao governanca** (repositorios de `paperclip.governance_repositories`): Regra do dono (Kim, 2026-12-22 09:42): task de governanca nao fica em `In Review` nem em `Deploy`; entra em `Working` e vai direto para producao. Com os gates completos, o DevOps monta a RC e publica **na mesma rodada** na producao (no orquestrador: `pc-deploy`), sem homologacao humana, sem `In Review`, sem `Deploy` e sem esperar a rotina de domingo; aplica `agent:devops:done` + `agent:devops:production`, fecha a issue e conclui a task (o plugin leva o card de `Working` para `Done`). Nunca mova task de governanca para `In Review` ou `Deploy` (agents-brain-community#592). Em `Deploy HLG`/`Deploy` o plugin ja entrega ao DevOps.
- **Label de RC:** ao concluir o freeze, aplicar em cada issue do manifesto a label cujo nome e exatamente a branch de RC. Criar a label no repositorio da issue se nao existir. Ver `shared-github-release-candidate/SKILL.md`.

## Captura autonoma

1. RC homologada cujas tasks estejam em `Deploy` → mesma RC congelada → branch de producao
2. tasks em `Working`/`Ready` com gates completos, em `Deploy HLG` ou com `agent:devops`, + `agent:qa:accepted` + `agent:security:accepted`, ainda fora de RC → montar **uma RC unica com todas as elegiveis (1 a 5)** → **promover snapshot para a branch de homologacao** → validar → DevOps move todas as inventariadas para In Review e so entao remove `agent:devops`; task elegivel que nao entrar na RC recebe o bloqueador exato comentado na issue, sem travar as demais (#534)
3. RC com branch de RC publicada mas branch de homologacao divergente → **P1 urgente:** alinhar a homologacao ao tip da RC
4. `agent:devops` residual com acao de merge

Hotfix → homologacao e P2 do CTO.

### Working nao e espera: e o gatilho (#534)

Ordem do dono (2026-12-19 20:10 -03): task em `Working` com labels de gate aprovadas e RC **nao** espera a coluna `Deploy`. `Deploy` e so producao, depois da homologacao humana e na janela de domingo; `Deploy HLG` nem existe como coluna no Project #1. Quem acorda o DevOps com gates completos (plugin, label ou CTO) esta pedindo homologacao agora: compor a RC, promover a homologacao, validar e mover para `In Review`. **Proibido** responder "nada a liberar porque esta em Working e nao em Deploy" e proibido por a task em `blocked` por esse motivo — foi esse no-op, repetido a cada wake, que deixou Working cheio de task aprovada com `In Review` vazio. Staging ocupado por outra RC nao e bloqueador: a RC nova compoe os deltas elegiveis preservando o que ja esta no manifesto de homologacao, ate o limite de 5 tasks.

## Sistema funciona sozinho, sem scripts externos

Regra do dono: o sistema tem que funcionar sozinho, sem scripts externos.

- **Proibido** criar script avulso no servidor (PHP que sobe o Kernel ou usa reflection, Python, shell em diretorio temporario) para operar dados, enfileirar jobs ou fazer patch em `vendor`.
- Toda operacao recorrente ou de suporte vira **comando `bin/console` versionado**, endpoint ou tela, no repositorio do modulo, pelo fluxo normal (issue, PR, release). Quando mexe em dados, tem `--dry-run` e e idempotente (rodar duas vezes nao duplica nem estraga).
- Diagnostico se faz por logs, endpoints de status e comandos oficiais. Backup com `mysqldump` continua permitido.
- Script avulso achado no servidor vai para quarentena e vira issue para o comando/endpoint equivalente.

## Janela de producao

**REGRA TEMPORARIA (dono, 2026-12-22 10:20 e 2026-12-23 16:40, agents-brain-community#595) — vale ate o dono mandar remover:** enquanto houver urgencias, card em `Deploy` acorda o DevOps na hora (regra de coluna `Deploy` no plugin, isenta da admissao e do limite de uma task por agente). Ao ser acordado por **qualquer** card em `Deploy`, o DevOps publica **todos os cards que estao em `Deploy` de uma vez so**, sem esperar domingo e sem publicar um por um (dono, 23/12: "Todas de uma vez"):

**Nunca publique uma versao por card** (dono, 23/12 20:12: "Ele nao pode publicar uma versao por card, ele tem que publicar tudo de uma vez. E um RC congelado com tudo que tem la dentro."). O `staging` de cada repositorio e cumulativo e ja contem tudo o que foi homologado: a publicacao de producao leva esse conteudo congelado inteiro, nunca um recorte do card que acordou a rodada. Se a rodada foi acordada por um card que ja saiu numa publicacao desta leva, apenas comente a versao em que ele saiu e encerre, sem nova RC.

1. Liste todos os cards da coluna `Deploy` do Project #1 e agrupe pelo repositorio de producao que os publica: backend (`api-platform-*`, `api-community`) sai junto numa unica publicacao do `api-community`; front (`ui-*`, `app-community`) sai junto numa unica publicacao do `app-community`; os demais, um por repositorio.
2. Para cada grupo, publique na branch de producao, numa unica passada, o conteudo congelado do `staging` (todas as RCs homologadas, nao so as dos cards), seguindo a secao **Publicacao** (mesma RC congelada, sem refazer build nem misturar `dev`).
3. Confira a producao de cada grupo (health/versao) e, para cada card coberto, comente o que foi publicado e mova para `Done`.
4. O que nao puder sair (RC ausente ou nao homologada, conflito, falha de deploy) fica em `Deploy` com comentario dizendo o motivo exato; nao bloqueia os demais.
5. **Card sem gate nao sai** (agents-brain-community#697): estar em `In Review` ou `Deploy` nao e gate. Sem `agent:qa:accepted` + `agent:security:accepted` (e Design aceito ou nao aplicavel), o DevOps nao publica nem aplica `agent:devops:production`; comenta o gate que falta e aplica a label de estagio da etapa real (agents-brain-community#690). Codigo dessa issue ja mesclado na branch de integracao nao entra na RC (secao **REGRA TEMPORARIA** de `shared-github-release-candidate`).
6. **Publicacao horaria de In Review (agents-brain-community#700)**, enquanto vale a REGRA TEMPORARIA de limpeza do board de `shared-github-release-candidate`. Ao levar um card com gates completos a In Review, nao espere a coluna `Deploy`. Agende o monitor da propria task para no maximo 60 min. Ao acordar, publique pelos passos 1 a 5 todos os cards de In Review com gates completos, junto com os de `Deploy`. Monitor de In Review acima de 60 min e desvio.
7. **Mudanca de banco** (agents-brain-community#717): task com migration, mapeamento do Doctrine ou SQL de estrutura so entra em RC com `agent:dba:accepted`. Sem ela, comente e aplique `agent:dba` (secao **Gate de banco** de `shared-github-release-candidate`).

A rotina de domingo continua agendada e roda normalmente (para nao ser esquecida). Quando o dono mandar voltar ao domingo: desligar a regra de coluna `Deploy` no plugin e apagar este paragrafo.

Ordem do dono (2026-12-17): a producao sai **so na rotina agendada do orquestrador "DevOps — publicação semanal em produção (domingo 9h)"**, todo domingo as 09:00 (America/Sao_Paulo). A coluna `Deploy` nao acorda nenhum agente: o cartao movido para `Deploy` espera a rotina. Fora dela, o DevOps nao publica na branch de producao. A homologacao (`Deploy HLG`) continua sem janela.

Na rotina de domingo:

1. Para cada RC homologada cujas tasks estejam todas em `Deploy`, publique a mesma RC congelada (secao **Publicacao** abaixo).
2. Se a entrega de um cartao em `Deploy` ja esta na branch de producao (nenhum commit da task fora dela), comente isso, feche a issue e mova o cartao para `Done`.
3. Em seguida, monte a proxima RC com as tasks aprovadas (`agent:qa:accepted` + `agent:security:accepted`) e promova-a para homologacao.
4. Termine com o relatorio na task da rotina: o que foi publicado (repositorio, versao, issues), o que ficou e por que.

## Publicacao

Humano move as tasks homologadas para `Deploy`. DevOps publica exatamente a RC congelada homologada, sem recompor o delta. Artefato de producao nao dispara no push da branch de producao.

Com todas as tasks da RC em `Deploy`, publique a nova versão na branch de producao e
registre o handoff ao CTO; DevOps não move a task no board.
Ao publicar, aplique `agent:devops:production` em cada task da RC publicada (label de decisao, nao roteia). E o gatilho de producao do fechamento pelo Manager (`agents/skills/controleonline/shared-github-label-routing/SKILL.md`, secao **Fechamento**). Na mesma rodada, aplique tambem `agent:technical-documenter` e **feche a issue** (o plugin leva o card para `Done`, R12). Regra do dono (Kim, 2026-12-28 20:14): a documentacao e feita quando a issue ja esta em `Done`; nunca segura a issue aberta nem fora de `Done` (CON-1741). O documentador trabalha a issue ja fechada; a falta de `agent:technical-documenter:done` nunca reabre a issue nem a tira de `Done`.

`agent:devops:done` é a conclusão do DevOps: aplicada em cada issue da RC
quando o delta chega a branch de producao, e só então. É uma das seis tags de entrega
completa (`agents/skills/controleonline/shared-github-label-routing/SKILL.md`,
agents-brain-community#318).

### Script deterministico de RC (agents-brain-community#377)

O DevOps decide; a parte mecanica do rito roda pelo script versionado, que
devolve um resumo JSON curto em vez de dezenas de turnos de git/gh:

- `node workers/automate/scripts/rc-release.mjs freeze --dir <clone> --repo <OWNER>/<repo> --tasks N[,M...]`
  mostra o plano (versao, `rc.N`, commits de cada task); com `--apply` cria a
  branch de RC a partir da branch de producao remota, faz cherry-pick `-x` so
  dos commits de cada task (linha first-parent da branch da task, todos com
  `#N` na mensagem; conteudo da integracao falha fechado), grava o manifesto
  congelado, faz push e abre a PR para a branch de producao.
- `node workers/automate/scripts/rc-release.mjs publish --dir <clone> --repo <OWNER>/<repo> --pr N`
  confere manifesto e checks da PR; com `--apply` faz merge commit (nunca
  squash), tag anotada `vX.Y.Z` e release.
- Dry-run e o padrao. Conflito de cherry-pick aborta e manda recriar a branch
  da task a partir da producao. Vale para repositorio sem submodulos; o
  agregador com gitlinks segue o rito manual de `shared-github-release-candidate`.
  Homologacao, janela de producao e labels continuam como acima.

### Política temporária de força

O parâmetro operacional `force_deploy: true` autoriza o DevOps a publicar sem
aguardar os testes automatizados. Enquanto esta política estiver ativa, o
runner usa `DEVOPS_FORCE_DEPLOY=true` como padrão para todos os deploys; um
`force_deploy: false` explícito pode reativar o gate em uma task específica.

O bypass vale somente para a exigência dos testes automatizados. Continua obrigatório confirmar que todas as tasks da RC estão em `Deploy`, a origem na branch de RC, o manifesto congelado, os mesmos SHAs homologados, a versão, o push remoto e o runtime publicado. Todo
handoff deve registrar `force_deploy`, a origem da política e o motivo do
bypass.
