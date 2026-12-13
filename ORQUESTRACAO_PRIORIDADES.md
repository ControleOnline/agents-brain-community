# Task: Orquestração Global de Prioridades com Limite Concorrente

## Responsabilidade: DevOps + CTO

### Objetivo
Implementar limite global de tasks no Paperclip com priorização de agentes.

### Regras

#### 1. **Sem Limite (Rodam Sempre)**
- CTO (governança = máxima prioridade sempre)
- SysAdmin (infra = máxima prioridade sempre)

#### 2. **Limite Global** 
- Máximo 5 tasks rodando em paralelo (global, não por agente)
- Exceção: CTO + SysAdmin não contam no limite

#### 3. **Fila de Prioridade**
```
P1: DevOps (primeiro - publicação/infra)
P2: Manager (ocioso - gestão quando nada mais)
P3-P7: QA, Security, Developer, Design-UX (podem rodar em paralelo)
P8: Marketing (Manager primeiro, depois Analyst e CMO em paralelo)
P9: Technical Documenter, Tutorial Assistant (últimos)
```

#### 4. **Regra SysAdmin**
Quando SysAdmin começa executar:
- Todos os demais agentes PARAM (exceto CTO se já estava rodando)
- SysAdmin executa sozinho
- Ao terminar, retoma fila normal

### Implementação

#### No Paperclip (fork)
```typescript
// server/src/services/agent-concurrency-limits.ts
interface ConcurrencyConfig {
  globalLimit: 5; // máximo 5 tasks em paralelo
  excludedAgents: ['cto', 'sysadmin']; // não contam no limite
  priorityQueue: [
    'devops',
    'manager',
    'qa', 'security', 'developer', 'design-ux',
    'marketing-manager', 'marketing-analyst', 'cmo',
    'technical-documenter', 'tutorial-assistant'
  ];
  sysadminPreemption: true; // para todos ao iniciar
}
```

#### Em agents-mcp (skill)
Criar: `agents/skills/controleonline/shared-operations-concurrency-limits/SKILL.md`

Documentar:
- Limite global: 5 tasks
- Prioridades: DevOps → Manager → QA/Security/Developer/UX → Marketing → Docs
- SysAdmin preemption: para tudo
- CTO + SysAdmin: sem limite

### Configuração

**Em agents-mcp/config/ecosystem.config.json:**
```json
{
  "concurrency": {
    "globalLimit": 5,
    "excludedAgents": ["cto", "sysadmin"],
    "priorityQueue": [...],
    "sysadminPreemption": true,
    "enableLogging": true
  }
}
```

### Validação

- [ ] Paperclip respeita limite global (máx 5 tasks paralelos)
- [ ] CTO + SysAdmin rodam fora do limite
- [ ] Fila segue prioridade corretamente
- [ ] SysAdmin para todos ao iniciar
- [ ] Documentação em agents-mcp
- [ ] Testes: vários agentes, verificar fila

### Teste Manual

```bash
# 1. Colocar 10 tasks em Ready
# 2. Verificar se apenas 5 rodam (CTO + SysAdmin livres)
# 3. Iniciar SysAdmin
# 4. Verificar se todos PARAM
# 5. SysAdmin termina
# 6. Fila retoma
```

### Próximos Passos
1. CTO: documentar em agents-mcp
2. Developer: implementar no fork Paperclip
3. DevOps: testar com carga real
4. SysAdmin: monitorar comportamento

---
Co-Authored-By: Claude Haiku 4.5 <noreply@anthropic.com>
