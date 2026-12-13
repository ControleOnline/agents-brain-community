# Branch de integracao e branch de homologacao (RC congelada)

## Regra geral

- Developer integra somente a branch da task na branch de integracao.
- DevOps monta uma branch de RC (versao X.Y.Z-rc.N) a partir da branch de producao atual.
- A RC recebe individualmente de 1 a 5 tasks com os quatro accepts.
- Depois do manifesto e freeze, o snapshot da RC e promovido para a branch de homologacao.
- A branch de homologação é o ambiente da **composição congelada**, não branch de trabalho.
- Depois da autorizacao humana em `Deploy`, DevOps promove a **mesma RC** para a branch de producao.
- Homologacao -> producao, integracao -> homologacao e branches agregadoras manuais sao proibidos.

Fonte: `shared-github-github-flow` + `shared-github-release-candidate`.

## Invalidacao

Qualquer commit, task, gitlink, SHA ou versao diferente do manifesto apos o freeze invalida a RC. Nao conserte a RC homologada em lugar: crie `rc.N+1`, gere novo manifesto e rode novamente os testes de composicao.

## Gates

A RC so congela com:
- 1 a 5 tasks;
- quatro accepts em cada task;
- base da branch de producao registrada;
- SHAs completos de todos os repositorios/submodulos afetados;
- build da composicao;
- browser/smoke aplicavel;
- API/Postman aplicavel;
- regressao dos bugs cobertos;
- ausencia de mudanca fora do manifesto.

## Ownership

Developer nao publica nas branches de homologacao/producao. DevOps cria/promove RC. CTO controla board. Humano autoriza Deploy.
