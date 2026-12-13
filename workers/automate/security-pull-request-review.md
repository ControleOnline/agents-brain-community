# Review Rules (Security)

## Escopo

No fluxo normal **nao ha PR do Developer**. A revisao de `Security` e sobre a task/issue e a evidencia mergeada na **branch de integracao**.

A branch de homologacao e exclusiva do RC do `DevOps`. Fonte: `agents/skills/controleonline/shared-github-github-flow/SKILL.md`.

## Quando a entrega estiver fora da politica, `Security` deve

- registrar `agent:security:rejected`
- comentar o desvio (branch incorreta, ausencia de merge na **branch de integracao**, etc.)
- orientar o `Developer` a corrigir na branch da task e refazer o **merge na branch de integracao**

## Restricoes

- `Security` nao finaliza task
- `Security` nao abre PR
- `Security` nao exige merge do Developer na branch de homologacao
