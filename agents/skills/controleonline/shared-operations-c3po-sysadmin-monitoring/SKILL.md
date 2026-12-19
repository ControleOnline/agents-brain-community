# C3PO Monitora, SysAdmin Corrige

## Overview

Regra perene da Controle Online (decisao do dono em 2026-12-13, brain#394;
estendida em 2026-12-19 para webhooks iFood/99, api-platform-integration#390).
Quem avisa problema de servidor/integracao e o **C3PO** (monitor-service).
Quem corrige e o **SysAdmin**. Alertar o Luiz nao substitui a task do SysAdmin:
o Luiz so recebe bloqueador humano exato ou decisao dele.

## Regra

1. **Deteccao**: o C3PO checa servicos e tambem o **recebimento dos webhooks
   iFood e 99Food** (`GET /webhook/health/ifood` e `/webhook/health/99food` em
   producao, registro de ultimo recebimento por integracao). Ausencia de
   recebimento alem do limiar configuravel por webhook (padrao iFood 900s,
   99Food 86400s) e falha, mesmo com o endpoint respondendo.
2. **Task deduplicada**: ausencia/falha detectada cria **uma** task do SysAdmin
   no Paperclip da Controle Online (status todo, prioridade alta, atribuida ao
   SysAdmin), com evidencia: servico/webhook, erro, desde quando, ultimo
   recebimento, limiar e frequencia de checagem. Enquanto durar o incidente,
   nenhuma task duplicada e nenhum spam de alerta.
3. **Acorda e acompanha**: a task atribuida acorda o SysAdmin pelo plugin
   (governanca: SysAdmin tem prioridade total). O C3PO acompanha o incidente;
   se nao resolver no prazo configuravel (`MONITOR_INCIDENT_ESCALATE_SECONDS`,
   padrao 1800s), escala uma unica vez na propria task.
4. **Correcao**: o SysAdmin investiga a causa raiz (endpoint, autenticacao/
   token, fila/cron/consumer, registro do webhook no marketplace, servidor) e
   corrige pelo fluxo normal (task -> dev -> RC staging -> master -> deploy ->
   prova em producao). Healthcheck de webhook (ex.: KEEPALIVE do iFood) deve
   responder rapido, sem consulta lenta no caminho quente e sem enfraquecer a
   verificacao de assinatura.
5. **Recuperacao**: quando voltar, o C3PO comenta na task o relatorio do
   periodo fora/ausente (inicio, fim, duracao) e fecha a task. Incidente sem
   relatorio de recuperacao nao esta encerrado.
6. **Escalada humana**: so bloqueador humano exato (quem faz o que, onde) ou
   decisao do dono vai para o Luiz. Silencio do C3PO diante de falha conhecida
   e falha critica de governanca (brain#394): vira task de governanca para o
   CTO corrigir o monitoramento, nao um aviso solto.
7. **Independencia**: se o incidente for o proprio Paperclip fora do ar, a
   escalada nao pode depender dele: registrar localmente, avisar por canal
   externo configurado e criar/atualizar a task por caminho independente
   (ex.: issue GitHub `agent:sysadmin`).

## Quality Bar

- Nenhuma falha conhecida fica so em log/e-mail: ou vira task SysAdmin
  deduplicada, ou o defeito do monitoramento vira task de governanca.
- Prova de funcionamento e comportamento real ponta a ponta (detectar, criar
  task, escalar sem spam, recuperar, relatar e fechar), nao texto de regra.
- Sem segredos nem dados de clientes em task, log ou relatorio.
