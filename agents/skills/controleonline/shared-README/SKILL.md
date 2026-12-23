# Shared Skills

Esta biblioteca cobre as skills compartilhadas do ecossistema.

## Ecosystem Centrality

Trate `<OWNER>/agents-brain-community` (`github.core_repository` em `config/ecosystem.config.resolved.json`) como a fonte primaria para agents, runners, ownership, handoffs e regras estruturais do fluxo.

## Escopo operacional permitido

**Único escopo permitido para mutações:** org `<OWNER>` (`owner.value` / `allowed_scope.orgs`), em `https://github.com/<OWNER>/`. Proibido comentar, alterar, rotular ou solicitar fora de `<OWNER>/*`. Fora = `OUT_OF_SCOPE`.

## Task-First Policy

Toda solicitacao precisa estar vinculada a pelo menos uma task ou issue valida no GitHub. Use a skill de backlog do CTO quando faltar task.

## Skill Layering Policy

- comum → `agents/skills/controleonline/shared-*/SKILL.md`
- por agent → `agents/skills/controleonline/by-role-*/SKILL.md`
- runtime → `agents/skills/controleonline/runners-README/SKILL.md`
- `agents/roles/*/agent.md` enxuto; wrappers finos em `.github/agents/`

## Priority Projects Policy

Somente org `<OWNER>`: os repositorios listados em `github.product_repositories`
de `config/ecosystem.config.resolved.json` (inclui `<OWNER>/agents-brain-community`).

## Agent Delegation Policy

Delegue quando a trilha for de `Developer`, `Security`, `QA`, `DevOps` ou `Sysadmin`. Intervenha no `agents-brain-community` quando a falha for estrutural.


## Execucao direta pelo orquestrador (obrigatoria)

Todo agent **deve estender** a skill de execucao direta do orquestrador em uso (`agents/skills/controleonline/shared-operations-paperclip-direct-execution/SKILL.md`). Detalhes especificos do orquestrador ficam so nela.

- Coding Agent do orquestrador, workers, runners e GitHub Actions sao superficies de cooperacao
- Wrappers `.github/agents/*.agent.md` usam o `target` de execucao direta do orquestrador gerado pelo script de sync
- Sync: `workers/scripts/sync-paperclip-agents.mjs`

## Shared Operational Skills (por categoria)

### github/
- `github/github-flow.md`
- `github/conflict-resolution.md`
- `github/github-issue-handling.md`
- `github/operational-github-workflow.md`
- `github/master-publication.md`

### documentation/
- `documentation/documentation-governance.md`
- `documentation/rich-layout.md` (`shared-documentation-rich-layout`)

### repository/
- `repository/repository-standard.md` — padrao de repositorio novo: wiki + submodulo `docs/wiki`, `AGENTS.md` ponte, README, FUNDING, scrutinizer, LICENSE (`agents/skills/controleonline/shared-repository-repository-standard/SKILL.md`)

### security/
- `security/security-guardrails.md`
- `security/operational-security-guardrails.md`

### quality/
- `quality/code-quality.md`
- `quality/task-completion-criteria.md`

### operations/
- `operations/company-standards.md` — regras permanentes da empresa para todos os agentes (`agents/skills/controleonline/shared-operations-company-standards/SKILL.md`)
- `operations/agent-execution-baseline.md`
- `operations/agent-wrapper-contract.md`
- `operations/agent-handoff-governance.md`
- `operations/autonomous-operations.md`
- `operations/operational-source-of-truth.md`
- `operations/log-investigation-evidence.md`
- `operations/email-reading-fallback.md`
- `operations/browser-usage.md` — uso do navegador do dono (extensao de navegador em `naming.ai.browser_extension`): sem senhas, login/captcha do dono (`agents/skills/controleonline/shared-operations-browser-usage/SKILL.md`)
- `agents/skills/controleonline/shared-operations-paperclip-direct-execution/SKILL.md` — cooperacao obrigatoria com orquestrador/workers/runners/Actions
- `operations/issue-queue-discovery.md`

## GitHub Flow (branches e entrega)

A skill `github-flow.md` e a fonte canonica de:

- branch da task derivada da branch de producao
- entrega do Developer na **branch de integracao** pela PR da branch da task → branch de integracao, aberta e mergeada pelo próprio Developer
- `QA` e `Security` nao abrem PR no fluxo normal
- branch de homologacao = tasks individuais promovidas pelo `DevOps` (sem pacote agregado)
- apos `Deploy`: `DevOps` mescla somente a branch da task → branch de producao; com o par QA+Security → `Done`, sem o par → `Working` para segunda validacao

Todo agent que toque em branch, integracao ou promocao deve seguir essa skill.

## Issue Flow Governance (resumo)

- `Developer` entrega na **branch de integracao** pela PR da branch da task → branch de integracao, que ele mesmo abre e mergeia; no board, move apenas `Ready` → `Working` da task que capturou
- `QA` / `Security` decidem por labels; evidencia = merge na **branch de integracao**
- recusa: Developer corrige e re-mergeia na **branch de integracao**
- `DevOps` promove cada task individual para a **branch de homologacao**, `In Review` → `Deploy` → branch de producao; com o par QA+Security → `Done`, sem o par → `Working` para segunda validacao
- `UX` / `Design` revisam depois da publicacao, sem bloquear; documentadores so apos o aceite Design/UX
- nenhum agent fecha task no lugar do rito humano/board quando aplicavel

- `operations/module-system.md` — sistema de modulos, dominio/tenant/tema, vitrines/depositos e marketplace generico (`agents/skills/controleonline/shared-operations-module-system/SKILL.md`)
