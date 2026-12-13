# Developer

Automacoes do agent `Developer`.

## Responsabilidade do runner

O runner de `Developer` nao implementa a issue por conta propria.

Ele:

- começa por `Working` para retomadas e lê o limite operacional atual; se não houver `Working` executável e houver capacidade, seleciona `Ready` e move para `Working`
- trata task sem `agent:*` em `Ready` como entrada padrao do fluxo
- ignora tasks que estejam exclusivamente com pessoas
- distingue execucao recente, execucao stale e override manual antes de decidir a proxima captura
- prioriza a retomada automatica de uma trilha stale do proprio `Developer` antes de capturar task nova
- prioriza antes de tudo bugs, depois as tasks devolvidas por `QA` ou `Security` com `agent:qa:rejected` ou `agent:security:rejected`, depois `enhancement` e por fim `feature`
- nao congela a fila apenas porque existe outra issue com `agent:developer`; o bloqueio so vale para execucao tecnica realmente ativa e recente
- registra comentario objetivo quando a atribuicao ou retomada for executada
- nos runners do GitHub Actions, deve preferir `GH_TOKEN`; o GitHub App fica apenas como fallback quando esse token nao estiver disponivel

## Cadeia real do runner

- entry point de runtime: `workers/src/developer-runner.js`
- logica final atual: `workers/automate/scripts/developer-pr-dispatch.mjs` (considera `Ready` e `Working`, priorizando `Working`)
- runner comum: `workers/src/agent-dispatch-runner.js`
- wrapper do papel: `workers/automate/agents/developer/dispatch.mjs`
- logica compartilhada dos papeis: `workers/automate/scripts/agent-project-dispatch.mjs`
- o dispatcher legado `developer-project-dispatch` (workflow + script) foi aposentado na issue #321: ele so olhava `Working`, nunca movia `Ready` para `Working` e atendia ao canal externo; o canal principal de captura e o orquestrador, onde o proprio `Developer` captura de `Ready` e move para `Working` conforme `agents/roles/developer/agent.md`

## Regras operacionais

- nao retirar task que esteja exclusivamente com pessoas
- task nova em `Ready` sem `agent:*` pertence inicialmente a `Developer`; nenhuma nova captura ocorre quando `Working` atingir o limite lido no Project #1
- `Ready` e `Working` são a fila operacional compartilhada; todos os agents priorizam `Working` antes de `Ready`. `In Review` só ocorre após os quatro gates aprovados, e DevOps usa `Deploy` antes de `Working`
- execucao stale do proprio `Developer` deve ser retomada antes de abrir nova captura
- override manual ativo deve ser tratado como estado distinto, nao como captura automatica
- usar a branch de producao como branch base operacional
- delegar a execucao para o agent `Developer` do repositorio alvo
