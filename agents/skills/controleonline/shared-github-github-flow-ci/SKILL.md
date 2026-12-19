# GitHub Flow — CI

Este arquivo e apenas um complemento historico de CI. Ele **nao substitui** o
rito de Release Candidate definido em `shared-github-github-flow/SKILL.md` e
`shared-github-release-candidate/SKILL.md`.

## Regra atual

- A branch de integracao recebe merges por task a partir da branch da task.
- A branch de homologacao recebe somente RC congelada (branch de RC, versao `X.Y.Z-rc.N`).
- A branch de producao recebe somente a mesma RC homologada em `Deploy`.
- `Security` e o gate ativo antes da revalidacao do CTO.
- RC exige o par `agent:qa:accepted` + `agent:security:accepted`. `Design/UX` revisam depois da publicacao, de forma autonoma, e nao bloqueiam a publicacao. Regra unica do gate de homologacao: secao "Gate de homologacao — regra unica (agents-brain-community#316)" em `shared-github-github-flow/SKILL.md` e `agents/roles/devops/agent.md`.
- Hotfix tambem precisa de RC congelada antes da branch de producao.
