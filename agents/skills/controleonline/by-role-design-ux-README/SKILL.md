---
name: by-role-design-ux-README
description: Papel, fronteiras e handoff do agente unico Design/UX (tela + jornada, design-first e pos-publicacao).
---

# Design/UX Skills

## Papel

O agent Design/UX (`design-ux`, `<OWNER>/agents-mcp#355`) junta os antigos
Design (tela) e UX (jornada) em um unico papel, com duas fases:

1. **Design-first (antes do Developer):** entrega um unico artefato interativo
   com layout mobile **e** desktop e aprova com
   `agent:design-ux:prototype-accepted`.
2. **Pos-publicacao (autonoma):** revisa tela + jornada na **tela real aberta
   no browser** e pega issues ja publicadas sem `agent:design-ux:accepted`,
   uma por rodada. **Nao bloqueia** RC, homologacao, `Deploy`, branch de producao nem `Done`.

## Skills essenciais

- `agents/skills/controleonline/shared-operations-issue-queue-discovery/SKILL.md`
- `agents/skills/controleonline/shared-operations-agent-handoff-governance/SKILL.md`
- `agents/skills/controleonline/by-role-design-ux-checklist/SKILL.md`

## Labels

| Label | Significado |
| --- | --- |
| `agent:design-ux` | Etapa/pedido de Design/UX (removido na conclusao) |
| `agent:design-ux:prototype-accepted` | Prototipo interativo mobile+desktop aprovado; libera o Developer |
| `agent:design-ux:prototype-rejected` | Prototipo precisa de revisao; volta para o Design/UX |
| `agent:design-ux:accepted` | Entrega publicada aprovada (tela + jornada); libera a documentacao |
| `agent:design-ux:rejected` | Ajuste pedido; task volta para `todo` (issue reaberta em `Ready`) |

## Handoff

- Prototipo aprovado: `agent:design-ux:prototype-accepted` → plugin entrega ao Developer
- Prototipo recusado: `agent:design-ux:prototype-rejected` → volta ao Design/UX
- Aprovar pos-publicacao: `agent:design-ux:accepted`, remover `agent:design-ux`/`agent:design-ux:rejected`
- Ajuste pos-publicacao: comentario com tela/fluxo/URL inspecionados, `agent:design-ux:rejected`, issue reaberta e em `Ready` para o Developer; a publicacao nao e desfeita

## Fontes

- `agents/roles/design-ux/agent.md`
- `agents/skills/controleonline/by-role-design-ux-checklist/SKILL.md`
