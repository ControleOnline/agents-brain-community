# Orquestração Global: Limite de Concorrência e Prioridades

**Escopo:** Paperclip + Todos os Agentes  
**Responsabilidade:** DevOps (configuração) + CTO (supervisão) + Paperclip (enforcement)

## Regra Central

**Máximo 5 tasks rodando em paralelo** (limite global), com **fila de prioridade** que respeita papéis.

### Exceções (Sem Limite Global)
- **CTO**: Governança = máxima prioridade sempre
- **SysAdmin**: Infra = máxima prioridade sempre

## Fila de Prioridade

Quando há trabalho elegível, Paperclip roteia nesta ordem:

```
1️⃣  DevOps          (Publicação/RC/Deploy - primeiro a rodar)
2️⃣  Manager         (Ocioso - roda quando P1 vazio)
3️⃣  QA              (Pode rodar em paralelo com Security/Developer/Design-UX)
4️⃣  Security        (Pode rodar em paralelo com QA/Developer/Design-UX)
5️⃣  Developer       (Pode rodar em paralelo com QA/Security/Design-UX)
6️⃣  Design-UX       (Pode rodar em paralelo com QA/Security/Developer)
7️⃣  Marketing-Manager  (Roda quando P1-P6 vazio, Manager primeiro)
8️⃣  Marketing-Analyst  (Paralelo com Marketing-Manager)
9️⃣  CMO              (Paralelo com Marketing)
🔟 Technical-Documenter (Último)
1️⃣1️⃣ Tutorial-Assistant  (Último)
```

## Regra SysAdmin (Preemption)

Quando **SysAdmin inicia** execução:

1. **TODOS os demais agentes PARAM** (exceto CTO se já estava rodando)
2. SysAdmin executa sozinho (prioridade máxima)
3. SysAdmin termina → retoma fila normal
4. CTO nunca é pausado (governança = essencial)

**Implementação no Paperclip:**
```typescript
if (sysadminStarting) {
  pauseAll(except: ['cto', 'sysadmin']);
}
```

## Configuração

### Em agents-mcp/config/ecosystem.config.json

```json
{
  "concurrency": {
    "globalLimit": 5,
    "excludedAgents": ["cto", "sysadmin"],
    "priorityQueue": [
      "devops",
      "manager",
      "qa", "security", "developer", "design-ux",
      "marketing-manager", "marketing-analyst", "cmo",
      "technical-documenter", "tutorial-assistant"
    ],
    "parallelGroups": {
      "qa-security-developer-ux": ["qa", "security", "developer", "design-ux"],
      "marketing": ["marketing-manager", "marketing-analyst", "cmo"]
    },
    "sysadminPreemption": true,
    "enableLogging": true
  }
}
```

## Lógica de Fila

```
Paperclip roteia a cada 10s (configurável):

1. Se CTO tem work → executa (sem limite)
2. Se SysAdmin tem work → para todos, executa SysAdmin
3. Se DevOps tem work → executa (1 de 5 slots)
4. Se Manager tem work → executa (1 de 5 slots)
5. Se QA/Security/Developer/Design-UX têm work → 
   executa todos paralelamente até 5 total
6. Se Marketing tem work → executa (1 de 5 slots, 
   Manager prioritário)
7. Se Documentadores têm work → executa (1 de 5 slots)
```

## Contadores

**Globais:**
- `activeTasksGlobal`: 0-5 (não conta CTO/SysAdmin)
- `ctoActiveTasks`: 0-∞ (sem limite)
- `sysadminActiveTasks`: 0-∞ (sem limite)

**Por Agente:**
- `agentActiveTasks[name]`: 0-1 (nunca > 1 por agente)

## Monitoramento

Logs em `/home/paperclip/maintainer/logs/concurrency.log`:

```
[21:30:00] activeGlobal=5/5 | devops=1 qa=1 security=1 developer=1 design-ux=1
[21:30:10] activeGlobal=4/5 | devops=0 qa=1 security=1 developer=1 design-ux=1 | waiting: manager
[21:30:20] sysadmin_preempt=true | paused: [qa, security, developer] | sysadmin=1
[21:31:00] sysadmin_done | resumed: [qa, security, developer]
```

## Teste

```bash
# 1. Colocar 15 tasks em Ready (vários agentes)
# 2. Verificar se apenas 5 rodam
# 3. CTO cria task → executa imediatamente (fora do limite)
# 4. SysAdmin inicia → todos PARAM
# 5. SysAdmin termina → fila retoma
```

## Implementação

### DevOps
- Configura `globalLimit`, `priorityQueue` em agents-mcp
- Monitora logs de concorrência
- Ajusta `globalLimit` conforme carga

### Developer (Paperclip fork)
- Implementa `agent-concurrency-limits.ts`
- Respeita `priorityQueue` do config
- Implementa `sysadminPreemption`
- Log em tempo real

### CTO
- Supervisiona fila
- Se algum agente fica "parado" injustamente → investiga bloqueador
- Registra em agents-mcp quando mudar prioridades

### SysAdmin
- Recebe alerts quando preemption ativa
- Pode forçar preemption: `sysadmin --force`

---

**Versão**: 1.0  
**Status**: Ready para Implementação  
**Responsável:** DevOps (config) + Developer (Paperclip)
