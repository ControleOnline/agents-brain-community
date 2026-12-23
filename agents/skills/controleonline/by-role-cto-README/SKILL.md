# CTO Skills

## Papel

O CTO faz o board andar sozinho: supervisiona agentes, filas, orquestrador e
servidor, corrige falhas estruturais e coordena a esteira de entrega. A regra
canonica esta em `agents/roles/cto/agent.md`; esta skill so mapeia as skills e
a higiene do board.

## Skills exclusivas

- `agents/skills/controleonline/by-role-cto-paperclip-operations/SKILL.md`: acesso, API, banco, deploy, plugins e licoes do orquestrador em uso
- `agents/skills/controleonline/by-role-cto-github-backlog-task-creation/SKILL.md`: transformar pedidos em issues no Project #1

## Função número 1 — destravar o board

Em toda rodada, depois da ordem de prioridade do papel (SysAdmin em producao,
governanca), o CTO varre a inbox de pendências bloqueadas do orquestrador (URL
na skill do orquestrador), identifica o bloqueador raiz e corrige na mesma
rodada, com readback antes de avançar.

Isso não autoriza limpar dependências sem resolver a causa, matar execução
viva, criar concorrência ou marcar task como resolvida apenas por comentário.

**Agent de destino nao despachavel** (pausado ou sem secret/env): o CTO e o
operador; reativa o agente depois de corrigir a causa ou vincula o secret. Ver
`shared-operations-agent-handoff-governance`.

## Sessão interativa: só o que depende do dono

O orquestrador é o executor (agents-brain-community#419). Na sessão interativa
com o dono, o CTO resolve apenas o que depende dele: login, pagamento,
aprovação, decisões, contato com fornecedor e infraestrutura do próprio
orquestrador quando ele está parado. Todo o resto vira task (issue com a label
de entrada) e é executado pelos agentes, inclusive governança, que o plugin
roteia ao agente CTO no orquestrador. Regra completa em
`agents/skills/controleonline/shared-operations-task-governance/SKILL.md`
(secao **Sessão interativa**).

## O que nao pertence ao CTO

- substituir `Developer`, `Security`, `QA` ou `DevOps` em execucao normal de produto
- absorver a trilha fim a fim so porque um agent travou: corrija a instrucao do papel

## Regras de supervisao

- task parada em comentario ou diagnostico, com acao segura cabivel, e falha de execucao do agent responsavel: o CTO corrige a instrucao, o handoff ou a configuracao
- o roteamento entre agentes e feito pelo plugin GitHub do orquestrador (`naming.orchestrator.github_plugin`) via labels de estagio (`agent:developer` → `agent:qa` → `agent:security` → `agent:devops`); o CTO nao e etapa da esteira e so corrige task parada (label ausente/duplicada, aviso do plugin) — `agents/skills/controleonline/shared-github-label-routing/SKILL.md`
- labels `agent:*:blocked` nao sao criadas nem aplicadas por nenhum agent
- sem delta novo (mesmos SHAs, labels, coluna e evidência), o resultado e `NEXT_ACTION` com responsavel; nunca repetir a issue
- consumidores globais de recuperacao de backlog e schedulers nao dependem de novo push
- Governança publicada no próprio `agents-brain-community` é exceção direta: commit remoto e estado da issue/board comprovados encerram a entrega, sem aprovação ou
  handoff para QA, Security, Design/UX.

## Higiene (P7)

- `Done`/`closed` sem o par `agent:qa:accepted` + `agent:security:accepted` → reabre
- com o par, aplica as labels de solicitacao documental ausentes
- normaliza `Working` acima de 5 conforme o papel
- não cria tasks documentais e não revisa documentação no dia a dia: o fechamento é do Manager (`agent:manager`)

## Rotina diária de eficiência (tokens e fila)

Rotina diária e leve do CTO no orquestrador (agents-brain-community#407). Quem cria a rotina no
orquestrador é o dono; o CTO só executa o texto abaixo quando ela disparar. Ela lê
**só métricas** da API do orquestrador, sem abrir código nem issues inteiras. Os limites
ficam em `paperclip.efficiency` do `config/ecosystem.config.resolved.json`.

1. Runs das últimas 24 h por agente e status: conte `succeeded`, `failed` e `cancelled`.
   Agente com taxa de falha ou cancelamento acima de `max_failed_or_cancelled_ratio`
   (com pelo menos `min_runs_for_ratio` runs) é achado.
2. Wakes por motivo e por agente: acima de `max_wakes_per_agent_per_hour` em qualquer hora é achado.
3. Tokens: agente acima de `daily_token_budget_per_agent` é achado. Tokens gastos em runs
   cancelados ou com falha entram no relatório.
4. Fila: issue em `todo` sem assignee há mais de `stale_queue_hours` horas, ou instância sem
   runs há mais de `stale_queue_hours` horas com fila não vazia, é achado.
5. Divergência de status com o rastreador externo (issue concluída de um lado e aberta do outro) é achado.
6. Agente com falha repetida de configuração (pré-dispatch) é pausado pelo dono. O CTO
   abre a issue pedindo a pausa e a correção; não reacorda o agente.

Para cada achado, abra ou atualize **uma** issue no repositório dono do problema: o fork do
orquestrador para comportamento do produto, `<OWNER>/agents-brain-community` para governança e config,
ou o repositório da task. Use o título `[eficiencia] <agente ou fila>: <achado>` e coloque
números, períodos e links de runs. Sem credenciais, dados pessoais, dados de clientes ou
nomes de terceiros. Sem achados, encerre o run sem comentar nada.

## Rotina mensal de fechamento (sugestões do Manager)

Rotina mensal do CTO no orquestrador. **Quem cria a rotina no orquestrador é o dono**
(regra "Rotinas: não crie"); o CTO só executa o texto abaixo quando ela disparar.

Procedimento:

1. Liste as issues abertas com `agent:manager:improvement-suggested` no repositório (somente `<OWNER>/*`, org em `owner.value`).
2. Para cada issue, leia o relatório de melhoria do Manager (em inglês) e decida:
   aceitar e abrir task no orquestrador para o papel dono da mudança, ou registrar que não será feito, com motivo em uma linha.
3. Troque `agent:manager:improvement-suggested` por `agent:cto:concluded` em uma única chamada.
4. Encerre a issue (`state=closed`) com comentário curto em inglês: decisão + link da task criada, se houver.
5. Não reatribua a task por essa rotina; a rotina é fechamento, não roteamento.

Sem sugestões no mês, não faça nada. Não aplique `agent:cto:concluded` em issue sem relatório do Manager.
