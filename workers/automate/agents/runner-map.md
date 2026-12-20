# Runner Map

Este arquivo existe para eliminar ambiguidade entre o runtime atual do `agents-brain-community`, o runner gerencial de mutacoes no GitHub e os workflows historicos que ainda permanecem no repositorio.

## Cadeia oficial atual

Hoje a execucao operacional oficial do ecossistema combina duas trilhas complementares:

- os agents pares no ChatGPT executam a trilha normal por papel, incluindo descoberta, implementacao, revisao tecnica e handoff;
- o `GitHub Manager Runner` executa a trilha oficial de mutacoes remotas no GitHub e de manutencao recorrente dentro do proprio GitHub.

## Referencias por papel

### Developer

- workflow desativado: `.github/workflows/developer-runner.yml`
- entry point de runtime: `workers/src/developer-runner.js`
- logica final atual: `workers/automate/scripts/developer-pr-dispatch.mjs`
- criterio de captura: issue aberta de membro da equipe sem PR pendente de decisao por `QA` e `Security`, com prioridade em `Ready`

### Quality Assurance

- workflow desativado: `.github/workflows/qa-runner.yml`
- aprovação oficial: agent QA do orquestrador, revisando o código nos SHAs revisados e lendo no GitHub Actions o resultado dos testes desses SHAs (sem rodar testes, build ou lint no servidor do orquestrador), decidindo por labels/comentário na issue
- runners GitHub de QA e `qa-project-review.mjs` são legados, não são fonte de decisão e não podem aprovar/reprovar; o preview legado falha fechado para qualquer modo de escrita
- GitHub Actions/checks são suplementares e nunca bloqueiam nem substituem a aprovação local

### Security

- workflow desativado: `.github/workflows/security-runner.yml`
- entry point de runtime: `workers/src/security-runner.js`
- logica final atual: `workers/automate/scripts/pr-label-review-runner.mjs`
- papel atual: registrar `agent:security:accepted` ou `agent:security:rejected` em PR do developer

### CTO

- workflow desativado: `.github/workflows/cto-runner.yml`
- entry point de runtime: `workers/src/cto-runner.js`
- logica final de supervisao: `workers/automate/scripts/cto-project-supervisor.mjs`
- logica final de aprovacao exclusiva: `workers/automate/scripts/cto-pr-finalizer.mjs`
- papel atual: aprovar PR pronta para a branch de homologacao e mover a task para `In Review`

### DevOps

- workflow desativado: `.github/workflows/devops-runner.yml`
- entry point de runtime: `workers/src/devops-runner.js`
- papel atual: fila propria de deploy, sem aprovar PR de task do fluxo normal

### GitHub Manager

- workflow ativo: `.github/workflows/github-operations.yml`
- logica final: `workers/automate/scripts/github-operations.mjs`
- papel: manutencao gerencial, correcoes de coluna, labels e mutacoes autorizadas no GitHub

## Regra de auditoria

Ao revisar funcionamento, incidentes, ownership ou backlog do ecossistema:

1. confirme primeiro qual runner e script realmente implementam o papel ou a mutacao exigida hoje
2. trate os workflows YAML por papel apenas como trilha historica, salvo reativacao explicita e documentada
3. trate `agent-project-dispatch.mjs`, `qa-project-review.mjs` e `security-project-review.mjs` como fora da trilha atual quando nao forem o caminho real do entry point
4. somente o runner de `CTO` pode aprovar PR e mover a task para `In Review`
