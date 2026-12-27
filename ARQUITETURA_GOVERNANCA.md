# Arquitetura de Governança e Orquestração - ControleOnline

## Princípios Fundamentais

1. **Plugin orquestra, agente executa**
   - Plugin lê GitHub (sem IA, apenas API)
   - Plugin identifica trabalho elegível
   - Plugin aciona agente correto

2. **1 task por agente por vez**
   - Cada agente: máximo 1 execução simultânea
   - Plugin verifica disponibilidade antes de acionar
   - Fila: prioridade + createdAt crescente

3. **Labels: cada agente coloca SUA conclusão, plugin faz roteamento**
   - Design coloca: `agent:design-ux:prototype-accepted` (SUA conclusão)
   - Plugin lê e coloca: `agent:developer` (para rotear)
   - Developer coloca: `agent:developer:done` (SUA conclusão)
   - Plugin lê e coloca: `agent:qa` (para rotear)
   - QA coloca: `agent:qa:accepted` (SUA conclusão/aprovação)
   - Plugin lê e coloca: `agent:security` (para rotear)
   - Security coloca: `agent:security:accepted` (SUA conclusão/aprovação)
   - Plugin lê e coloca: `agent:devops` (para rotear)
   - DevOps coloca: `agent:devops:production` (publicou)
   - Plugin lê e acorda: Manager
   - Manager coloca: `agent:manager:improvement-suggested` ou `agent:manager:finished`

**REGRA OURO:** Agente NUNCA escreve label do próximo agente - apenas sua própria conclusão.
Plugin é o único que escreve rótulos de roteamento.

4. **CTO autônomo: destravador + supervisor**
   - Roda a cada 30 min (cron)
   - NÃO cria trabalho (plugin faz isso)
   - Destravaador: agentes pausados, tasks travadas, bloqueadores
   - Supervisor: saúde geral (orquestrador, servidor, agentes)

---

## Pipeline Automático (Plugin + Labels)

```
GitHub Ready Coluna
       ↓
   Plugin lê (API, sem IA)
       ↓
   repo == agents-mcp ?
   ├─ SIM  → Plugin escreve: agent:cto
   └─ NÃO  → Plugin escreve: agent:design-ux
       ↓
   CTO ou Design recebe task
   
   [Design/UX executa]
       ↓
   Design coloca: agent:design-ux:prototype-accepted (sua conclusão)
       ↓
   Plugin lê (API, sem IA) - sem IA, sem tokens
       ↓
   Developer disponível? (maxActiveIssues: 1)
   ├─ SIM  → Plugin escreve: agent:developer
   └─ NÃO  → Fila (próxima check)
       ↓
   [Developer implementa]
       ↓
   Developer coloca: agent:developer (sua conclusão)
       ↓
   Plugin lê - sem tokens
       ↓
   QA disponível?
   ├─ SIM  → Plugin escreve: agent:qa
   └─ NÃO  → Fila
       ↓
   [QA testa]
       ↓
   QA coloca: agent:qa:accepted (aprovação) OU agent:qa:rejected (rejeição)
       ↓
   Plugin lê - sem tokens
       ├─ Se :rejected → Plugin escreve: agent:developer (volta)
       └─ Se :accepted →
           ↓
   Security disponível?
   ├─ SIM  → Plugin escreve: agent:security
   └─ NÃO  → Fila
       ↓
   [Security valida]
       ↓
   Security coloca: agent:security:accepted OU agent:security:rejected
       ↓
   Plugin lê - sem tokens
       ├─ Se :rejected → Plugin escreve: agent:developer (volta)
       └─ Se :accepted →
           ↓
   DevOps disponível?
   ├─ SIM  → Plugin escreve: agent:devops
   └─ NÃO  → Fila
       ↓
   [DevOps cria RC congelada + promove para Staging]
       ↓
   DevOps coloca: agent:devops (staging publicada, homologada)
       ↓
   **BARREIRA HUMANA #1: In Review**
       ↓
   HUMANO move: Staging → In Review (aprova RC pronta)
       ↓
   **BARREIRA HUMANA #2: Deploy**
       ↓
   HUMANO move: In Review → Deploy (autoriza publicação em master)
       ↓
   ⏱️ JANELA DE PUBLICAÇÃO: Segundas 08:00
       (Plugin verifica, se houver Deploy + passou hora → acorda DevOps)
       (Humano pode forçar imediato a qualquer hora)
       ↓
   [DevOps publica mesma RC congelada em Production (master)]
       ↓
   DevOps coloca: agent:devops:production (publicado em master)
       ↓
   Plugin lê - sem tokens
       ↓
   Plugin acorda: Manager (cria task para Manager revisar)
       ↓
   [Manager revisa]
       ↓
   Manager coloca: agent:manager:finished OU agent:manager:improvement-suggested
       ├─ finished      → Plugin: fecha issue (Done)
       └─ improvement   → Plugin: deixa aberta, CTO verá na rotina mensal
           ↓
       [Rotina mensal do CTO: só se houver improvement-suggested]
           ├─ Aceita  → Cria task para responsável + agent:cto:concluded
           └─ Recusa  → agent:cto:concluded + fecha
```

---

## ⚠️ BARREIRAS HUMANAS (OBRIGATÓRIAS - Ninguém mexe)

### Coluna: In Review
- **O que é:** RC pronta em Staging, aguardando aprovação humana
- **Quem move:** Apenas HUMANO (Luiz ou designado)
- **Quando:** Após DevOps promover RC para Staging com sucesso
- **Verifica:** Smoke test, logs, funcionamento em Staging
- **Próximo passo:** Se OK → move para Deploy

### Coluna: Deploy
- **O que é:** RC aprovada em In Review, aguardando autorização de publicação
- **Quem move:** Apenas HUMANO (Luiz ou designado)
- **Quando:** Após humano validar In Review
- **Verifica:** Decisão final de publicar em Production
- **Próximo passo:** DevOps publica exata RC congelada em master

### Ninguém pode:
- ❌ Agente mexer em In Review ou Deploy
- ❌ Plugin escrever label que mude In Review/Deploy
- ❌ Agente publicar sem passar por In Review → Deploy
- ❌ Substituir verificação humana por automação

---

## Responsabilidades do Plugin GitHub

### Deve fazer (sem IA):

1. **Ler coluna Ready**
   - Listar issues em Ready
   - Identificar repositório (agents-mcp ou outro)
   - Rotear correto: CTO ou Design/UX

2. **Roteador de labels** (entre agentes)
   - `agent:design-ux:prototype-accepted` → Developer
   - `agent:developer` → QA
   - `agent:qa:accepted` → Security
   - `agent:security:accepted` → DevOps
   - `agent:devops:production` → Manager
   - `agent:manager:improvement-suggested` → CTO (apenas se houver)

3. **Verificar disponibilidade**
   - Agente já tem 1 task? (maxActiveIssues: 1)
   - Se SIM: fila
   - Se NÃO: aciona

4. **Deduplicação**
   - Nunca cria múltiplas tasks para mesma issue
   - Reutiliza issues existentes

5. **Feedback automático**
   - Rejeição de QA → volta para Developer
   - Rejeição de Security → volta para Developer
   - Sugestão de Manager → fica aberta para rotina mensal do CTO

### NÃO deve fazer:

- ❌ Gastar tokens de IA para decisões de roteamento
- ❌ Criar rotinas mensais (CTO executa manualmente quando houver `agent:manager:improvement-suggested`)
- ❌ Substituir agentes
- ❌ Fechar issues sem evidência de execução

---

## CTO Autônomo (a cada 30 min via cron)

### Ciclo de Supervisão

1. **Saúde do Orquestrador** (Paperclip)
   - Serviço rodando?
   - API respondendo?
   - Plugins prontos?

2. **Agentes**
   - Nenhum pausado/em error?
   - Nenhum com múltiplas tasks simultâneas?

3. **Filas**
   - Tasks travadas (mesmo erro repetido)?
   - Runs enfileirados presos?
   - Inbox de bloqueadores vazia?

4. **Destravamento**
   - Agente pausado → reativa (causa: instrução, config, fork)
   - Task travada → corrige causa (nunca contorno)
   - Bloqueador → registra NEXT_ACTION + responsável

5. **Relatório** (2-6 linhas PT-BR)
   - Status geral
   - O que corrigiu
   - O que depende de humano

### NÃO faz:

- ❌ Procurar trabalho no git (plugin faz isso)
- ❌ Gastar tokens criando rotinas (plugin orquestra)
- ❌ Substituir Developer/QA/Security/DevOps (apenas corrige instrução/config)
- ❌ Fechar issues manualmente (rota automática)

---

## Rotina Mensal do CTO

**Trigger:** Plugin identifica issues com `agent:manager:improvement-suggested` abertas

**Ação do CTO:** (executada manualmente OU via plugin quando houver)

1. Lista todas as issues com `agent:manager:improvement-suggested`
2. Para cada uma:
   - Lê relatório do Manager (English)
   - Decide: criar task (melhoria aceita) ou recusar (motivo 1 linha)
   - Coloca: `agent:cto:concluded`
   - Fecha: se recusou; deixa aberta: se criou task

3. Relatório final
   - Quantas revisadas
   - Quantas aceitas (com links)
   - Quantas recusadas (motivos)

---

## Fluxo de Implementação

### Curto Prazo (Hoje)
- ✅ CTO autônomo: Já rodando (30/30 min)
- ✅ Testes de governança: 102/102 passando
- ✅ PR #380: Governança Manager testada

### Médio Prazo (Esta Semana)
- ⏳ Plugin GitHub: Melhorar roteamento automático
  - Garantir 1 task por agente
  - Implementar `agent:manager:improvement-suggested` → CTO
  - Deduplicar trabalho

### Longo Prazo (Próximas Semanas)
- ⏳ Monitoramento: Validar que pipeline funciona sem tokens gastos
- ⏳ Otimização: Plugin mais eficiente, sem queries desnecessárias
- ⏳ Alertas: Dashboard de status (saúde, bloqueadores, fila)

---

## Resumo Executivo

| Responsável | Tarefa | Frequência | Tokens |
|------------|--------|-----------|--------|
| **Plugin GitHub** | Rotear via labels + Ready → Agentes | Contínuo | 0 (API) |
| **Design/UX** | Criar telas + artefatos | Conforme elegível | Sim (IA) |
| **Developer** | Implementar (1 task) | Conforme elegível | Sim (IA) |
| **QA** | Testar (1 task) | Conforme elegível | Sim (IA) |
| **Security** | Validar (1 task) | Conforme elegível | Sim (IA) |
| **DevOps** | Publicar (1 task) | Conforme elegível | Sim (IA) |
| **Manager** | Revisar + sugerir melhorias | Pós-publicação | Sim (IA) |
| **CTO Autônomo** | Destravamento + supervisão | 30/30 minutos | Sim (IA) |
| **CTO Manual** | Rotina mensal (improvement-suggested) | 1º dia mês | Sim (IA) |

---

**Status:** Arquitetura definida, plugin é o coração da orquestração, CTO é destravador + supervisor.
