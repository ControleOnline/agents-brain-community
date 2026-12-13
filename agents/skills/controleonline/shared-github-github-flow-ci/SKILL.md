# GitHub Flow — CI

Este arquivo e apenas um complemento historico de CI. Ele **nao substitui** o
rito de Release Candidate definido em `shared-github-github-flow/SKILL.md` e
`shared-github-release-candidate/SKILL.md`.

## Regra atual

- `dev` recebe merges por task a partir de `task-{id}`.
- `staging` recebe somente RC congelada `rc/X.Y.Z-rc.N`.
- `master` recebe somente a mesma RC homologada em `Deploy`.
- `Security` e o gate ativo antes da revalidacao do CTO.
- RC exige o par `agent:qa:accepted` + `agent:security:accepted`. `Design/UX` revisam depois da publicacao, de forma autonoma, e nao bloqueiam a publicacao. Regra unica do gate de staging: secao "Gate de staging — regra unica (agents-mcp#316)" em `shared-github-github-flow/SKILL.md` e `agents/roles/devops/agent.md`.
- Hotfix tambem precisa de RC congelada antes de master.
