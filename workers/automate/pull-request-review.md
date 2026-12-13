# Review Rules (QA)

## Escopo

No fluxo normal **nao ha PR do Developer**. A revisao de `QA` e sobre a task/issue e a evidencia mergeada na **branch de integracao**.

A branch de homologacao e exclusiva do pacote RC do `DevOps`. Fonte: `agents/skills/controleonline/shared-github-github-flow/SKILL.md`.

## Quando a entrega estiver operacionalmente valida, `QA` deve

- aplicar o checklist canonico
- registrar `agent:qa:accepted` ou `agent:qa:rejected` na task
- comentar na issue com evidencia e motivo
- remover `agent:qa` apos a decisao

## Quando a entrega estiver fora da politica, `QA` deve

- registrar `agent:qa:rejected`
- comentar o desvio (branch incorreta, ausencia de merge na **branch de integracao**, etc.)
- orientar o `Developer` a corrigir na branch da task e refazer o **merge na branch de integracao**

## Restricoes

- `QA` nao finaliza task
- `QA` nao abre PR
- `QA` nao exige merge do Developer na branch de homologacao
