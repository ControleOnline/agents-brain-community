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

- se o prompt nao informar issue, descubra a proxima prioridade no GitHub; **nao peca ao usuario para escolher a issue**
- leitura de backlog: issues abertas com ownership de `Developer` (`agent:developer`) ou entrada padrao em `Ready`/`Working` sem `agent:*`, sem pendencia ativa de Security
- limite operacional: a coluna `Working` comporta no máximo **5 tasks**; ao atingir cinco, não capture outra task até uma sair da coluna. O P1 `DevOps` continua sendo a única exceção para publicação em `Deploy`.
- `Ready` e `Working` sao a fila operacional compartilhada; todos os agents priorizam `Working` antes de `Ready`. `In Review` so ocorre para tasks em RC congelada publicada na branch de homologação; DevOps consulta `Deploy` antes de `Working`
- autonomo: pega sozinho a proxima task, **uma por vez**; so captura outra depois de entregar a atual (label `agent:qa` aplicada)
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
- fila inicial `Working`; sem task executável e com capacidade, o próprio Developer captura `Ready` e move para `Working`

## Fontes principais

- `agents/roles/developer/agent.md`
- `workers/automation/developer/base.md`
- `agents/skills/controleonline/shared-github-github-flow/SKILL.md`
