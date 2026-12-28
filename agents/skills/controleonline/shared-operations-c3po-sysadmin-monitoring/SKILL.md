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
   no orquestrador da empresa (status todo, prioridade alta, atribuida ao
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
   relatorio de recuperacao nao esta encerrado. Se o C3PO nao fechou, o
   SysAdmin fecha como `done` assim que confirmar o servico de volta e
   registrar a causa raiz, com link para a task-mae da causa/prevencao
   (agents-brain-community#663). Incidente recuperado nunca fica `blocked`
   esperando a prevencao: ela mora so na task-mae.
6. **Escalada humana**: so bloqueador humano exato (quem faz o que, onde) ou
   decisao do dono vai para o Luiz. Silencio do C3PO diante de falha conhecida
   e falha critica de governanca (brain#394): vira task de governanca para o
   CTO corrigir o monitoramento, nao um aviso solto.
7. **Independencia**: se o incidente for o proprio orquestrador fora do ar, a
   escalada nao pode depender dele: registrar localmente, avisar por canal
   externo configurado e criar/atualizar a task por caminho independente
   (ex.: issue GitHub `agent:sysadmin`).

## Fonte dos servicos monitorados

Decisao do dono em 2026-12-19 (brain#542). Correcao em andamento:
api-monitor#63 (API) e app-monitor#20 (front).

1. **Servico so existe no banco do cliente.** O monitor nunca cadastra servico
   no proprio banco: nao ha tabela, campo, formulario nem tool de "servico
   avulso" do monitor. A lista de servicos vem sempre do banco do cliente
   configurado (registros de tenancy/servidor e suas colunas de
   monitoramento).
2. **O monitor guarda so** a configuracao da conexao com o banco do cliente e o
   estado das checagens/incidentes. Nunca o cadastro do servico.
3. **CRUD na fonte.** Editar, arrumar, monitorar ou remover servico grava direto
   no banco do cliente, pela conexao configurada, e a tela/API relê o valor da
   fonte depois de gravar (cache invalidado). Usuario do banco com permissao
   minima: leitura das tabelas usadas e escrita so nas colunas de
   monitoramento.
4. **Remover = tirar do monitoramento na fonte** (marcar como nao monitorado ou
   limpar a URL de health). Nunca apagar tenancy/servidor do cliente.
5. **Sem atalho local.** Nenhum agente recria cadastro local de servico para
   contornar limitacao. Coluna ou permissao faltando no banco do cliente e erro
   a corrigir na fonte/contrato (migration no pacote de multi-tenancy ou erro
   claro na tela), nunca fallback para o banco do monitor. Se o modelo do
   cliente nao permitir criar um servico, a limitacao vai para a issue, sem
   tabela nova no monitor.
6. **Legado local.** Dados de servico que ja existam no banco do monitor so saem
   com inventario (contagem por empresa, sem dado sensivel), backup exportado,
   mapeamento de cada linha para a fonte do cliente e decisao do dono sobre as
   orfas; so depois a migration de remocao, com rollback.

## Quality Bar

- Nenhuma falha conhecida fica so em log/e-mail: ou vira task SysAdmin
  deduplicada, ou o defeito do monitoramento vira task de governanca.
- Prova de funcionamento e comportamento real ponta a ponta (detectar, criar
  task, escalar sem spam, recuperar, relatar e fechar), nao texto de regra.
- Sem segredos nem dados de clientes em task, log ou relatorio.
- Nenhum servico nasce ou mora no banco do monitor; edicao e remocao sao
  provadas relendo o valor do banco do cliente.
