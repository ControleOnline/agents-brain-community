# Agent Handoff Governance

## Overview

Use esta skill para padronizar tags, transicao de etapa, handoff tecnico e desvio operacional entre agents.

Regra transversal: leia `delivery-proof-contract.md`. Comentário, diagnóstico,
handoff textual ou commit apenas local não são entrega.

## Workflow

1. confirme a tag `agent:*` esperada para a etapa atual
2. nunca atribua a task a pessoas, bots ou fallbacks tecnicos; assignee nao faz parte do fluxo
3. agentes nao fecham tasks fora do rito de colunas; humanos controlam `closed` quando aplicavel
4. se a task estiver em `Ready` ou `Working` sem `agent:*`, a entrada padrao e `Developer`
5. fluxo tecnico padrao (sequencial, roteado por labels pelo plugin GitHub do orquestrador; `agents/skills/controleonline/shared-github-label-routing/SKILL.md`):
   - o CTO **nao** e etapa de roteamento: nenhuma etapa devolve a task ao CTO para que ele encaminhe a proxima; cada agente grava o proximo estagio na issue e o plugin GitHub do orquestrador (`naming.orchestrator.github_plugin`) entrega a mesma task ao agente da label
   - a issue tem no maximo **uma** label de estagio (`agent:<papel>`) por vez; labels `agent:<papel>:accepted|rejected|done` sao decisoes e nao roteiam
   - `Developer` e autonomo: pega sozinho a proxima task dele, uma por vez, implementa na branch da task (criada da branch de producao), **merge na branch de integracao**, task em `Working`, e troca `agent:developer` por `agent:qa`
   - `DBA` entra so quando ha mudanca de banco (agents-brain-community#717), entre o Developer e o QA: corrige a migration e as entidades na branch da task, registra `agent:dba:accepted` e troca `agent:dba` por `agent:qa`, ou registra `agent:dba:rejected` com a proposta pronta e troca por `agent:developer`
   - `QA` registra `agent:qa:accepted` e troca `agent:qa` por `agent:security`, ou registra `agent:qa:rejected` e troca por `agent:developer`
   - `Security` registra `agent:security:accepted` e troca `agent:security` por `agent:devops`, ou registra `agent:security:rejected` e troca por `agent:developer`
   - rejeicao de QA ou Security: o plugin entrega ao `Developer`, que corrige e reinicia a esteira por `agent:qa`
   - `DevOps` e autonomo nos momentos definidos (merge na branch de integracao, homologacao, RC para a branch de producao, release): com `agent:devops` + o par aceito — ou com a task aprovada movida para a coluna **`Deploy HLG`**, gatilho equivalente que acorda o DevOps pelo plugin — cria/congela RC de 1 a 5 tasks, promove exatamente o manifesto para a branch de homologacao, move somente as tasks inventariadas para **`In Review`**, so entao remove `agent:devops` e registra o handoff (agents-brain-community#527)
   - humano move a task/RC homologada para **`Deploy`**; a mudança é a autorização explícita de publicação
   - item em **`Deploy`** publica a **mesma RC congelada** na branch de producao; com Security aceito move para **`Done`**, sem Security/evidencia move para **`Working`** para segunda rodada de validação
   - `Design/UX`: fora da esteira e **sem bloquear a publicacao**. Autonomos, por labels, pegam issues publicadas sem `agent:design-ux:accepted`; aprovam com a label `:accepted` ou, se precisar de ajuste, comentam, aplicam `:rejected` e voltam a task para `todo` (issue reaberta em `Ready`) para o Developer
   - documentacao: fora da esteira do CTO. O `technical-documenter` e o `marketing-assistant` capturam sozinhos, a cada rodada, **uma** issue publicada que ja tenha `agent:design-ux:accepted` (sem o `:done` do proprio papel), documentam, aplicam `agent:<papel>:done`; o plugin acorda o Manager quando a task também está em producao (`agent:devops:production`) e o Manager faz o fechamento (`agent:manager:finished` ou `agent:manager:improvement-suggested`), sem devolver a task ao documentador e sem passar pelo CTO; so os documentadores marcam `:done`
6. **Pulo de etapa ja concluida:** se o passo ja estiver feito (evidencia no GitHub), pule, avance e comente a justificativa. Security ainda registra aceite/recusa da propria etapa.
7. qualquer etapa pode abrir task paralela de infraestrutura com `agent:sysadmin`; nunca substitui a tarefa-mae
8. quando o `Sysadmin` concluir a paralela, comenta na mae e aplica o handoff cabivel
9. cada agent so troca a tag da propria proxima etapa quando sua etapa estiver concluida (ou pulada com evidencia)
10. RC e artefato tecnico obrigatorio para homologacao/In Review. Nao criar task pai `RC X.Y.Z-rc.N`; congele o manifesto da branch de RC e nunca inclua task depois do freeze sem `rc.N+1`.
11. nao faca handoff sem evidencia concreta
12. o handoff só é válido com mutação verificável: commit/ref remoto e merge
    para entrega de código, decisão de label para validação, ou merge + coluna
    para DevOps/board;
13. se a tentativa falhar após correção objetiva, nao aplique labels GitHub
    `agent:<papel>:blocked` nem mova a issue no GitHub Project #1 para `Blocked`;
    ambos sao estados humanos e a issue/board ficam somente-leitura para agents.
    Registre `NEXT_ACTION` com responsavel, tentativa e evidencia. Se a task de
    execucao do orquestrador receber `status=blocked` pelo fluxo operacional, ela
    passa para a inbox de recuperacao do orquestrador e deve ser priorizada pelo
    CTO; esse status nao bloqueia nem altera o item no GitHub.
14. não repita a mesma issue sem SHA/label/coluna/evidência novos.
15. **Hand-on/hand-off de coluna (dono, 2026-12-19; fork do orquestrador #280):** todo worker
    exceto `DevOps`, ao receber a task pelo plugin e comecar a executar
    (hand-on), move a issue para **`Working`** — de `Ready`, `Deploy HLG` ou
    `Deploy` (rejeicao/retrabalho volta para `Working`). Nunca puxa de
    `Backlog`, `Blocked` nem `In Review`: sao colunas humanas/aprovacao e so
    mudam pela mao humana ou pelo hand-off do DevOps. No hand-off, labels de
    etapa e coluna mudam **juntos**, na mesma mutacao do plugin.
    `DevOps` nao trabalha em `Ready`/`Working` e nunca move para `Working`:
    gates completos (`agent:qa:accepted` + `agent:security:accepted` +
    `agent:devops`) acordam o DevOps pelo plugin; o hand-off dele, apos
    RC/staging/validacao, move para **`In Review`**; `Deploy` aprovado pelo
    humano publica em producao e move para **`Done`**. A admissao ordena por
    prioridade (SysAdmin > CTO > DevOps > Security > QA > Developer >
    Design/UX > documentadores) sem serializar os agentes: cada um segura a
    propria task, trabalho morto (`in_progress` sem execucao viva) nao trava
    ninguem, e o sync acorda agente idle com fila (dispatch).

## Uma task por issue (agents-brain-community#539)

Regra canonica do dono (2026-12-19): **uma issue externa (GitHub, Jira ou
Trello) = uma unica task de execucao no orquestrador**, para toda a vida da
issue.

1. **Vinculo unico.** A task de execucao e criada uma vez, quando a issue entra
   pelo plugin. A chave issue → task e unica e idempotente (empresa + origem do
   plugin + id externo), garantida no banco por constraint, nao so no codigo.
   Sync, retry ou reabertura repetidos que batem na constraint resolvem para a
   task existente.
2. **Reabrir, nunca duplicar.** Execucao que falhou (cota, erro de servico,
   timeout, run interrompido), nova etapa da esteira, rejeicao, reabertura por
   coluna ou comentario: sempre **na mesma task** (retry, reabertura ou
   reatribuicao). Nunca se abre task de "follow-up", "continuacao", "retry" ou
   copia para a mesma issue.
3. **Nenhum agente cria task para issue ja vinculada.** Nem o plugin, nem o
   CTO, nem o Manager. Complemento do dono entra como comentario na mesma
   issue/task.
4. **Uma execucao por task por vez.** Retry so depois de o run anterior
   terminar; nunca dois runs ativos para a mesma task.
5. **Duplicada ativa e defeito de governanca.** Achou duas tasks abertas para a
   mesma issue: mantenha a mais antiga (a vinculada), traga para ela o que a
   outra tinha de util (comentario com referencia e evidencias), encerre a
   duplicada como cancelada apontando para a original, **preservando o
   historico** (nada de apagar) e sem fechar a issue externa indevidamente,
   e abra/atualize a correcao na raiz do plugin
   no fork do orquestrador. Encerrar a duplicada sem corrigir a causa nao
   resolve.

## Agent de destino nao despachavel

A esteira sequencial depende de encaminhar cada etapa ao papel responsavel.
Quando esse papel **nao pode ser despachado**, a etapa nao e executavel e isso
nao e defeito da task nem do sistema de execucao.

Antes de encaminhar uma etapa, confirme que o agent de destino esta despachavel:

```
GET /api/companies/{companyId}/agents
```

Leia `status` e `pauseReason` do papel de destino. `status=paused` com
`pauseReason=manual` e **decisao humana ativa**.

Duas causas de indisponibilidade sao de primeira classe e tem dono humano:

1. **Pausa manual** (`status=paused`, `pauseReason=manual`). Agents **nao**
   despausam nenhum agent, **nao** reatribuem a etapa a outro papel e **nao**
   executam a etapa no lugar do papel pausado. Pausa manual e intervencao do
   operador e deve ser respeitada.
2. **Bindings de secret/env ausentes.** Quando o sistema de execucao encerra a task filha
   com a mensagem *"stopped before dispatching the adapter because required
   secret/env bindings are missing"*, existe um **bloqueador real**: o adapter
   do papel nao tem as credenciais necessarias. Somente o operador humano (ou o
   CTO com acesso de board) pode vincular o secret.

Nesses dois casos:

- **Nao** trate a coercao para `blocked` como inconsistencia de control-plane e
  **nao** force `PATCH {"status":"todo"}` na task filha: o sistema de execucao esta
  aplicando uma precondicao real e vai recoagir para `blocked`.
- **Nao** crie nova task filha para o mesmo papel enquanto ele estiver
  indisponivel; a nova task bloqueia na hora e duplica a fila. Mantenha
  exatamente **uma** filha por etapa e reutilize a existente.
- Registre na filha bloqueada: papel, `id` do agent, `status`/`pauseReason`, a
  mensagem exata do sistema de execucao e a acao humana necessaria. Encerre com
  `NEXT_ACTION` nomeando o operador/CTO como responsavel.

O CTO e o operador do board: nenhum agent fica pausado. Ele corrige a causa,
reativa o agent ou vincula o secret faltante, e a etapa volta a andar. Os demais
agents so registram o `NEXT_ACTION` para o CTO.

**Nao conclua indisponibilidade a partir de `adapterConfig` vazio.** As rotas
`GET /api/agents/{id}` e `GET /api/companies/{companyId}/agents` **redigem**
`adapterConfig` (incluindo `env`) de agents que nao sejam o proprio; somente
`GET /api/agents/me` devolve o valor real. `adapterConfig: {}` de outro agent e
redacao, nunca evidencia de binding ausente. A evidencia valida e a mensagem de
falha de dispatch do proprio sistema de execucao na task filha.

## Gate obrigatorio de entrega local

Se o agent alterou qualquer arquivo, submodulo, gitlink ou configuracao local, o handoff so pode ser feito depois de entregar o trabalho e registrar evidencia verificavel. Nao e permitido deixar mudanca local solta, commit apenas local ou resultado dependente de um checkout que nao foi publicado.

Antes do handoff, o agent deve:

1. inventariar todos os projetos principais e submodulos afetados;
2. publicar cada mudanca no branch remoto previsto pelo fluxo (branch da task, de integracao, de homologacao ou de producao, conforme o papel), incluindo primeiro o commit do submodulo e depois o gitlink do projeto pai;
3. confirmar, para cada projeto principal e submodulo afetado, o estado da branch de producao remota com `git fetch` direcionado, `git rev-list --count origin/<producao>..HEAD` e `git rev-list --count HEAD..origin/<producao>`, alem de confirmar ausencia de alteracoes staged, unstaged ou untracked;
4. quando o checkout precisar permanecer em uma branch de task ou integracao para a proxima etapa, registrar branch, SHA, remote ref e motivo no handoff, sem tratar isso como alinhamento a branch de producao remota;
5. bloquear o handoff e registrar a pendencia se qualquer alteracao local nao puder ser publicada ou se algum projeto/submodulo afetado nao puder ser comprovadamente verificado.

O handoff deve declarar separadamente: (a) o que foi publicado, (b) o estado de cada projeto principal e submodulo em relacao a branch de producao remota, e (c) qualquer excecao de branch exigida pelo fluxo. `git status` isolado, commit local ou branch local nao sao evidencia de entrega.

## Output Contract

- tag operacional atual
- proxima tag / coluna
- evidencia do handoff, bloqueio ou pulo
- se houve devolucao, por que

O comentário de conclusão deve conter `DELIVERY_PROOF:` com a ação, refs/IDs e
estado pós-ação.

## Quality Bar

- nao retenha task na fila errada
- nao use assignee como ownership
- nao trate conflito de merge como detalhe
- nao mova tarefa por aproximacao textual
- nao crie task pai de RC nem altere RC congelada
- nao refaca passo ja evidenciado; documente o pulo
