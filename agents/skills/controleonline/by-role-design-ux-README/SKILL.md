---
name: by-role-design-ux-README
description: Papel, fronteiras e handoff do agente unico Design/UX (prototipo navegavel pelo Manual de marca, auto-aceite e pos-publicacao).
---

# Design/UX Skills

## Papel

O agent Design/UX (`design-ux`, `<OWNER>/agents-brain-community#355`) junta os antigos
Design (tela) e UX (jornada) em um unico papel, com duas fases:

1. **Design-first (antes do Developer):** entrega **so artefatos navegaveis**
   (prototipo HTML interativo com layout mobile **e** desktop), que nao precisam
   existir no app. Segue o **Manual de marca**, revisa o proprio artefato pelo
   checklist, anexa na issue as capturas do prototipo (desktop e celular) e
   aplica ele mesmo `agent:design-ux:prototype-accepted`. **Nao ha aprovacao do
   dono** nesta fase.
2. **Pos-publicacao (autonoma):** confere tela + jornada publicadas comparando com
   o prototipo aceito, a partir das capturas do smoke de tela que o QA anexou.
   **Nao bloqueia** RC, homologacao, `Deploy`, branch de producao nem `Done`.

A tela real e conferida pelo **QA**: depois do merge na branch de integracao e
do deploy automatico do ambiente de dev, o QA roda o smoke daquela tela e compara
com o prototipo aceito (`by-role-qa-README`).

## Manual de marca (obrigatorio)

- Pagina `<BRAND_MANUAL_PAGE>` na wiki de ajuda (`<HELP_CENTER_URL>`), com as
  subpaginas Componentes, Textos e tom de voz, Padroes de tela do ERP e Marca do
  cliente (tenant). Chave: `documentation.brand_manual_page`.
- Cores so por token do tema; marca do tenant prevalece; uma acao principal por
  tela; acoes raras recolhidas; textos em pt-BR com acento.
- Origem do inventario de marca: `<OWNER>/agents-brain-community#351`.

## Ver uma tela que ja existe

So quando precisa partir do estado atual (redesenho) ou conferir contexto. Tela
nova se trabalha **so no artefato**.

1. **Primeiro a wiki de ajuda:** o Documentador (`marketing-assistant`) mantem
   la a pagina de cada tela com captura atual.
2. **Navegador so se a wiki nao tiver a tela ou estiver desatualizada:** rode o
   smoke da tela contra o ambiente publicado de dev ou staging
   (`naming.services.screen_smoke`: `node smoke/run.cjs <tela>` com `BASE_URL`
   do ambiente e o usuario de teste do cofre de credenciais). Um navegador
   headless por vez, fechado ao terminar.
3. Nesse caso, **avise o Documentador**: abra uma issue ou marque
   `agent:marketing-assistant` na issue da tela, pedindo a atualizacao da pagina.

## Skills essenciais

- `agents/skills/controleonline/shared-operations-issue-queue-discovery/SKILL.md`
- `agents/skills/controleonline/shared-operations-agent-handoff-governance/SKILL.md`
- `agents/skills/controleonline/by-role-design-ux-checklist/SKILL.md`

## Labels

| Label | Significado |
| --- | --- |
| `agent:design-ux` | Etapa/pedido de Design/UX (removido na conclusao) |
| `agent:design-ux:prototype-accepted` | Prototipo navegavel mobile+desktop aceito **pelo proprio Design/UX** (checklist + Manual de marca + capturas na issue); libera o Developer |
| `agent:design-ux:prototype-rejected` | Prototipo precisa de revisao; volta para o Design/UX |
| `agent:design-ux:accepted` | Entrega publicada aprovada (tela + jornada); libera a documentacao |
| `agent:design-ux:rejected` | Ajuste pedido; task volta para `todo` (issue reaberta em `Ready`) |

## Handoff

- Prototipo aceito: comentario com link do artefato do Claude (`https://claude.ai/artifact/...`, publicado pela ferramenta `Artifact`), capturas desktop e celular do
  prototipo e checklist → `agent:design-ux:prototype-accepted` → plugin entrega ao Developer
- Prototipo recusado: `agent:design-ux:prototype-rejected` → volta ao Design/UX
- Aprovar pos-publicacao: `agent:design-ux:accepted`, remover `agent:design-ux`/`agent:design-ux:rejected`
- Ajuste pos-publicacao: comentario com tela/fluxo/captura inspecionados, `agent:design-ux:rejected`, issue reaberta e em `Ready` para o Developer; a publicacao nao e desfeita

## Fontes

- `agents/roles/design-ux/agent.md`
- `agents/skills/controleonline/by-role-design-ux-checklist/SKILL.md`
