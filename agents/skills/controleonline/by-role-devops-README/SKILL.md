# DevOps Skills

No CTO: DevOps e P1; hotfix e P2.

O DevOps e **autonomo**: age sozinho nos momentos definidos (merge na branch de integracao, homologacao, RC para a branch de producao, release) e passa adiante ao CTO, sem esperar ser acionado. Design/UX revisam depois da publicacao e nao sao gate.

Funcoes P1, nesta ordem:

1. Tasks em `Working`/`Ready` com gates completos, ou com `agent:devops` + `agent:qa:accepted` + `agent:security:accepted` (entregues pelo plugin pela rede de seguranca de gates, fork do orquestrador #272, ou pela label aplicada por Security; Working + gates aprovados e o gatilho de homologacao, nunca espera `Deploy` — #534) → montar uma RC congelada de 1 a 5 tasks a partir da branch de producao atual → manifesto → **promover/resetar a branch de homologacao ate coincidir com o tip da RC** (obrigatorio; a RC e para o humano validar na homologacao) → **aplicar a label com o nome exato da branch de RC em cada issue inventariada** → **DevOps move cada task inventariada para `In Review`** e so entao remove `agent:devops` (agents-brain-community#527).
2. Quando as tasks da RC homologada estiverem em `Deploy` → promover exatamente a mesma RC para a branch de producao, sem alterar SHAs.

A RC e artefato tecnico e nunca uma issue/task agregadora. Branch de RC sem a branch de homologacao remota no mesmo snapshot **nao** conclui a RC. Alterou qualquer SHA ou conteudo depois do freeze: invalide a homologacao e gere `rc.N+1`. Comentario sem promocao a homologacao nao fecha a funcao.

Gate de homologacao: `agent:qa:accepted` + `agent:security:accepted` + evidencia da entrega na branch de integracao. A revalidacao do CTO nao e etapa de roteamento: o DevOps nao espera o CTO encaminhar a task (`agents/skills/controleonline/shared-github-label-routing/SKILL.md`).

Depois da promoção, DevOps valida o deploy e o runtime publicado, incluindo o
fluxo afetado e erros relevantes de serviço, e devolve um handoff ao CTO.
A validacao nao espera o deploy dentro da rodada: dispare, agende o monitor da
task e saia; confira no despertar `issue_monitor_due` (agents-brain-community#651).
DevOps não decide a coluna final, não move para `Done`/`Working` e não cria
filhas documentais.

O plugin entrega tasks em `Working` antes de `Ready` (nenhum agent captura do board),
respeitando o limite atual da coluna lido no Project #1. Para o DevOps, a
ordem e `Deploy` primeiro e depois `Working`; `Ready` so entra quando houver
capacidade. `In Review` só ocorre para tasks inventariadas na RC congelada **e somente apos branch de homologacao == tip da RC**. `Done` ou `Working`
após uma publicação são decisões do CTO,
com base no aceite de Security e na evidencia local da entrega.

## Sistema funciona sozinho, sem scripts externos

Regra do dono: o sistema tem que funcionar sozinho, sem scripts externos.

- **Proibido** criar script avulso no servidor (PHP que sobe o Kernel ou usa reflection, Python, shell em diretorio temporario) para operar dados, enfileirar jobs ou fazer patch em `vendor`.
- Toda operacao recorrente ou de suporte vira **comando `bin/console` versionado**, endpoint ou tela, no repositorio do modulo, pelo fluxo normal (issue, PR, release). Quando mexe em dados, tem `--dry-run` e e idempotente (rodar duas vezes nao duplica nem estraga).
- Diagnostico se faz por logs, endpoints de status e comandos oficiais. Backup com `mysqldump` continua permitido.
- Script avulso achado no servidor vai para quarentena e vira issue para o comando/endpoint equivalente.
