# agents-brain-community

Repositório de orquestração dos agents, skills e workers do ecossistema (org em `owner.value` de `config/ecosystem.config.resolved.json`).

## Estrutura

```
agents/
├── roles/          # definição canônica de cada papel
└── skills/         # biblioteca de skills
    ├── shared/     # regras transversais (github, documentation, security, quality, operations)
    ├── by-role/    # skills por papel
    └── runners/    # mapas de runtime

workers/            # execução (scripts, runners, automações)
├── automate/
├── automation/
├── src/
└── scripts/
```

## Entradas principais

- `agents/skills/controleonline/README/SKILL.md` — mapa da biblioteca
- `agents/skills/controleonline/shared-README/SKILL.md` — políticas compartilhadas
- `agents/skills/controleonline/by-role-<role>-README/SKILL.md` — orientação por agent
- `agents/roles/*/agent.md` — entradas canônicas
- `AGENTS.md` — regras operacionais centrais

## Nota

Este repositório é a fonte canônica. A execução ocorre diretamente pelo orquestrador usando `agents/roles/*/agent.md`.

## Configuracao do fork (obrigatoria)

Leia **`config/ecosystem.config.resolved.json`** antes de executar agents ou workers (gere com `npm run config:resolve`). A estrutura versionada fica em `config/ecosystem.config.json` e os valores em Secrets do GitHub, uma por campo. Veja `config/README.md`.
