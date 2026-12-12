# Task: Configurar c3po.controleonline.com para Detectar Aumentos de Load

## Responsabilidade: SysAdmin

### Objetivo
Implementar monitoramento em c3po.controleonline.com que detete aumentos de CPU/memória e acione SysAdmin automaticamente.

### Critérios
- **CPU**: > 80% por mais de 2 min → alert
- **Memória**: > 85% por mais de 2 min → alert
- **Load**: > 4.0 por mais de 3 min → alert
- **Alert**: Slack #sysadmin + create issue em ControleOnline/agents-mcp com tag `type:infrastructure`

### Ferramentas Sugeridas
- Prometheus + Alertmanager (se houver infra)
- ou Datadog/New Relic (SaaS)
- ou script simples com `watch` + webhooks

### Validação
- [ ] Monitoramento ativo em c3po
- [ ] Teste: simule aumento de load, verifica alert
- [ ] Issue criada automaticamente no GitHub
- [ ] SysAdmin recebe Slack notification

### Integração
Quando alert acionado → criar issue em agents-mcp:
```
Title: "[ALERT] Aumento de load detectado em c3po.controleonline.com"
Labels: type:infrastructure, agent:sysadmin, urgent
Body: 
- Metrica: [CPU/MEM/Load]
- Valor: [X%]
- Timestamp: [ISO]
- Recomendação: Investigar processos consumidores (Paperclip, PHP-FPM, etc)
```

### Próximos Passos
1. SysAdmin configura monitoramento
2. Paperclip otimiza código (menos agressivo)
3. Developer identifica memory leaks se houver
4. CTO supervisiona pipeline governança (não deve consumir tanto)

---
Co-Authored-By: Claude Haiku 4.5 <noreply@anthropic.com>
