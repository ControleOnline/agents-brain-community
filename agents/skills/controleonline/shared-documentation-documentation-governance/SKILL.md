# Documentation Governance

## Overview

Governanca da documentacao tecnica e de tutorial no ecossistema.

## Trilhas

- `agent:marketing-assistant` — ajuda pratica para cliente final (MediaWiki / Central de Ajuda)
- `agent:technical-documenter` — wiki tecnica/negocio por projeto (GitHub Wiki + `docs/technical/`)

## Fila compartilhada (sem ProjectV2)

Ambas as trilhas usam `agents/skills/controleonline/shared-operations-issue-queue-discovery/SKILL.md`:

- sem ProjectV2;
- uma issue por execucao;
- org inteira se o prompt nao restringir;
- labels `agent:<papel>` (qualquer status) e `agent:<papel>:done`.

## Autonomia dos documentadores

Os documentadores sao **autonomos**: nao esperam o CTO nem outro agente
para comecar e nao dependem de task criada por terceiros.

1. **Fonte de trabalho = producao.** Em cada rodada o documentador verifica o
   que entrou em producao e ainda nao esta documentado: releases e tags
   recentes, RCs promovidas para a branch de producao, publicacoes recentes e issues
   `Done`/`closed` sem `agent:<papel>:done`. As labels de solicitacao
   `agent:<papel>` continuam valendo como pedido explicito e tem precedencia.
   So documenta o que esta comprovadamente em producao; o que ainda esta na
   branch de integracao, na de homologacao ou em RC nao publicada fica fora.
   **Pre-requisito de Design/UX:** so entra issue publicada que ja tenha
   `agent:design-ux:accepted`. Design/UX revisam
   depois da publicacao, de forma autonoma; sem as duas aprovacoes (ou com
   ajuste pedido por eles) a issue espera, inclusive com pedido `agent:<papel>`.
2. **Cria a propria task de execucao** de documentacao, ligada a issue/release
   de origem, antes de editar qualquer pagina (uma task por entrega documentada;
   reutiliza a task aberta se ja existir para a mesma origem).
3. **Documenta** seguindo a skill do papel e
   `agents/skills/controleonline/shared-documentation-rich-layout/SKILL.md`.
4. **Conclui a documentacao** ao terminar: comenta na issue de origem com os links
   e o checklist de entrega preenchido, e troca `agent:technical-documenter` por
   `agent:technical-documenter:done` na mesma chamada. **Nao** envia a task ao CTO.
   O plugin acorda o Manager para o fechamento quando a task também está em producao
   (`agent:devops:production`).

## Fechamento pelo Manager

O CTO **nao** revisa documentacao no dia a dia e nao cria tasks documentais. O
fechamento e do **Manager** (`agent:manager`), que lê os comentarios da issue e
decide (ver `shared-github-label-routing`, secao **Fechamento**):

- **Sem retrabalho relevante:** `agent:manager:finished` e a issue e fechada.
- **Com retrabalho:** `agent:manager:improvement-suggested` com relatorio de melhoria
  em ingles na propria issue; a issue fica aberta até a rotina mensal do CTO.

- O Manager nao reescreve a pagina nem devolve a task ao documentador; a melhoria
  entra no relatorio.
- Dado sensivel exposto em pagina é removido pelo documentador ou pelo dono, nunca
  por publicacao da melhoria.
- O fechamento documental nao bloqueia `Done` nem publicacao de produto.

## Technical Documenter

O `technical-documenter` **cria e atualiza** a wiki tecnica dos repositorios afetados pela tarefa.

- **Nao aprova** e **nao recusa** tarefas.
- Labels: `agent:technical-documenter` / `agent:technical-documenter:done`.
- Issues `closed` sem `:done` tambem sao elegiveis, desde que tenham `agent:design-ux:accepted`.
- Multi-repo: documentar todos os afetados; links cruzados preferiveis.
- Navegacao humana: Home da wiki por categoria + `AGENTS.md` como ponte.
- A wiki de cada repositorio fica versionada como submodulo `docs/wiki` (`<repo>.wiki.git`, branch padrao da wiki); documentacao vai sempre para a wiki e o ponteiro do submodulo e atualizado na branch da task. Substitui a regra antiga de nao usar submodulo `docs/wiki`. Padrao completo: `agents/skills/controleonline/shared-repository-repository-standard/SKILL.md`.

## Assistente de Marketing

O `marketing-assistant` **cria e atualiza** documentacao **publica** para cliente final.

- **Nao aprova** e **nao recusa** tarefas.
- Labels: `agent:marketing-assistant` / `agent:marketing-assistant:done`.
- Destino: MediaWiki `<HELP_CENTER_URL>` (`documentation.help_center_url`) via **API** (`api.php`).
- Credenciais de runtime: referencia no Google Drive (`wiki.json` com `host`, `user`, `password`) — nunca versionar no Git.
- Nao versionar paginas `.wiki` nem imagens publicas no Git.
- E-mail para a lista geral da empresa (`naming.services.all_staff_email`) so apos publicacao validada, com links publicos.

As labels `marketing-assistant:accepted` / `marketing-assistant:rejected` **nao** fazem parte deste fluxo.

## Layout rico

Toda pagina documental segue
`agents/skills/controleonline/shared-documentation-rich-layout/SKILL.md`
(Mermaid, carrossel/galerias, kit de layout, PDF, acessibilidade e mobile).

## Seguranca

Toda publicacao documental deve obedecer `agents/skills/controleonline/shared-security-security-guardrails/SKILL.md`.

## Fonte completa

Detalhes operacionais por papel ficam em `agents/skills/controleonline/by-role-<role>-README/SKILL.md` e nos `agents/roles/*/agent.md` correspondentes.

## Handoff apos dual-gate / publish (anti-furo)

Para **nao furar** a documentacao no caminho ate `Done`/branch de producao:

1. **DevOps** (publish homologacao → producao): ao mover filhas de produto para `Done`, se ainda nao houver `:done` documental, **aplica** `agent:technical-documenter` e/ou `agent:marketing-assistant` (solicitacao). Nunca inventa `:done`. Ver `master-publication.md`.
2. **CTO** (P7 higiene): `Done`/`closed` sem o par `agent:qa:accepted` + `agent:security:accepted` → reabre; com o par, aplica labels de solicitacao documental ausentes. Design/UX nao sao gate de `Done`. Ver `agents/roles/cto/agent.md` e checklist do README do CTO.
3. Documentadores processam a fila por `agent:<papel>` (ou `closed` sem `:done`) conforme `issue-queue-discovery.md`, alem da varredura autonoma de producao (secao **Autonomia dos documentadores**), sempre com o pre-requisito `agent:design-ux:accepted`.
4. Ao concluir, a task de execucao segue para o **fechamento pelo Manager** (`agent:manager`).
