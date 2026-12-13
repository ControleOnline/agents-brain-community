# Task: Interface de Configuração de Concorrência

## Responsabilidade: Developer (UI) + DevOps (API)

### Objetivo
Criar painel no Paperclip para **humanos configurarem** limite global e prioridades em tempo real.

### Interface (UI)

**Página:** `/admin/concurrency-limits`

```
┌─────────────────────────────────────────────────────────┐
│ ⚙️  CONFIGURAÇÃO DE CONCORRÊNCIA                         │
├─────────────────────────────────────────────────────────┤
│                                                         │
│ 📊 STATUS ATUAL                                         │
│   ├─ Tasks rodando: 3/5                                 │
│   ├─ Em fila: 12 tasks                                  │
│   ├─ SysAdmin preemption: OFF                           │
│   └─ Última mudança: 2026-12-12 21:30 (Manager)        │
│                                                         │
│ 🎚️  LIMITE GLOBAL                                       │
│   ├─ [ 5 ] tasks (slider: 1-10)                        │
│   └─ [Salvar]                                           │
│                                                         │
│ 🔢 PRIORIDADES (drag & drop ou buttons)                │
│   ├─ 1. DevOps           [↑↓ del]                      │
│   ├─ 2. Manager          [↑↓ del]                      │
│   ├─ 3. QA               [↑↓ del]                      │
│   ├─ 4. Security         [↑↓ del]                      │
│   ├─ 5. Developer        [↑↓ del]                      │
│   ├─ 6. Design-UX        [↑↓ del]                      │
│   ├─ 7. Marketing-Manager [↑↓ del]                    │
│   ├─ 8. Marketing-Analyst [↑↓ del]                    │
│   ├─ 9. CMO              [↑↓ del]                      │
│   ├─ 10. Tech-Documenter [↑↓ del]                     │
│   └─ 11. Tutorial-Assist  [↑↓ del]                    │
│   [Salvar] [Reset Padrão]                              │
│                                                         │
│ 🛡️  EXCEÇÕES (sem limite global)                       │
│   ├─ ✅ CTO                                             │
│   ├─ ✅ SysAdmin                                        │
│   └─ [Adicionar mais]                                  │
│                                                         │
│ ⚡ GRUPOS PARALELOS (opcional)                         │
│   ├─ QA + Security + Developer + UX podem rodar ||    │
│   ├─ Marketing-Manager + Analyst + CMO podem rodar || │
│   └─ [Editar]                                          │
│                                                         │
│ 🚨 SysAdmin PREEMPTION                                 │
│   ├─ ☐ Ativado (quando SysAdmin roda, para todos)    │
│   └─ [Toggle]                                          │
│                                                         │
│ 📋 LOG DE MUDANÇAS                                      │
│   ├─ 21:30 Manager mudou limite para 7 (estava 5)     │
│   ├─ 21:25 Developer reordenou QA para frente         │
│   ├─ 21:20 SysAdmin ativou preemption                 │
│   └─ [Ver tudo]                                        │
│                                                         │
│ [Salvar Tudo] [Descartar] [Histórico]                 │
└─────────────────────────────────────────────────────────┘
```

### API Endpoints

**GET `/api/companies/{id}/concurrency/config`**
```json
{
  "globalLimit": 5,
  "priorityQueue": ["devops", "manager", ...],
  "excludedAgents": ["cto", "sysadmin"],
  "parallelGroups": {
    "qa-group": ["qa", "security", "developer", "design-ux"],
    "marketing-group": ["marketing-manager", "marketing-analyst", "cmo"]
  },
  "sysadminPreemption": true,
  "lastModifiedBy": "manager",
  "lastModifiedAt": "2026-12-12T21:30:00Z"
}
```

**POST `/api/companies/{id}/concurrency/config`**
```json
{
  "globalLimit": 7,
  "priorityQueue": [...],
  "excludedAgents": [...],
  "parallelGroups": {...},
  "sysadminPreemption": true
}
// Response: 200 OK + config updated + log entry
```

**GET `/api/companies/{id}/concurrency/status`**
```json
{
  "activeTasksGlobal": 3,
  "activeByAgent": {
    "devops": 1,
    "qa": 1,
    "developer": 1
  },
  "waitingQueue": 12,
  "sysadminActive": false
}
```

**GET `/api/companies/{id}/concurrency/log`**
```json
[
  { "timestamp": "...", "user": "manager", "action": "globalLimit", "before": 5, "after": 7 },
  { "timestamp": "...", "user": "devops", "action": "reorder", "from": 2, "to": 1, "agent": "qa" }
]
```

### Validações

```typescript
// Não permitir
- globalLimit < 1 ou > 50
- Remover CTO ou SysAdmin de excludedAgents
- Prioridade duplicada
- Agente inválido

// Permitir
- Mudar limite em tempo real (aplica imediatamente)
- Reordenar prioridades (aplica no próximo ciclo)
- Ativar/desativar preemption
- Criar grupos paralelos customizados
```

### Permissões

| Papel | Pode Ver | Pode Editar |
|-------|----------|-------------|
| Manager | ✅ | ✅ (tudo) |
| DevOps | ✅ | ✅ (tudo) |
| CTO | ✅ | ✅ (tudo) |
| Developer | ✅ | ❌ |
| Outros | ❌ | ❌ |

### Implementação

**UI (React):**
- `ui/src/pages/admin/ConcurrencyLimits.tsx`
- `ui/src/components/ConcurrencyConfigurator.tsx`
- Drag & drop para reordenar
- Real-time status updates (WebSocket)

**API (Express):**
- `server/src/routes/concurrency-config.ts`
- Validação em `server/src/services/concurrency-validator.ts`
- Persistência em DB `concurrency_configs` table
- Activity log em `activity_log` table

### Teste

- [ ] Mudar limite → aplica imediatamente em Paperclip
- [ ] Reordenar prioridade → respeita no próximo ciclo
- [ ] Ativar preemption → SysAdmin para todos
- [ ] Log registra todas as mudanças
- [ ] Permissões impedem acesso não-autorizado
- [ ] Validação rejeita valores inválidos

---
Co-Authored-By: Claude Haiku 4.5 <noreply@anthropic.com>
