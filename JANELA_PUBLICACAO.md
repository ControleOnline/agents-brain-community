# Janela de Publicação - DevOps Deploy

## Configuração

| Item | Valor |
|------|-------|
| **Recorrência** | Semanal |
| **Dia** | Segunda-feira |
| **Hora** | 08:00 |
| **Timezone** | America/Sao_Paulo (UTC-3) |
| **Responsável** | Plugin GitHub (orquestração automática) |

---

## Como Funciona

### Fluxo Automático

```
Humano move: In Review → Deploy (qualquer dia/hora)
       ↓
       Task fica em Deploy, aguardando janela
       ↓
Plugin monitora continuamente:

   Cada ciclo, plugin verifica:
   ├─ Há tasks em Deploy?
   ├─ Passou segunda 08:00 (America/Sao_Paulo)?
   └─ RC SHA válida e congelada?
       ↓
   SE SIM (tudo OK):
   ├─ Acorda DevOps
   ├─ Passa lista de RCs em Deploy
   └─ DevOps publica cada uma em master (production)
       ↓
   SE NÃO (não passou hora):
   ├─ Aguarda próximo ciclo
   └─ Tasks ficam em Deploy até segunda 08:00
```

### Timeline Exemplo

```
Sexta 15:00  Task move para Deploy
             (aguarda segunda 08:00)

Sábado       Task continua em Deploy
             (aguarda segunda 08:00)

Domingo      Task continua em Deploy
             (aguarda segunda 08:00)

Segunda 08:00  🔔 Plugin verifica
             ├─ Deploy tem tasks? SIM
             ├─ Passou 08:00? SIM
             └─ RC válida? SIM
                ↓
             Plugin acorda DevOps
                ↓
             DevOps publica em Production
```

---

## Forçar Publicação Imediata

### Situação: Hotfix crítico, não pode esperar segunda

**Opção 1: Command line (via Paperclip)**

```bash
cd /home/paperclip/maintainer

# Acorda DevOps para publicar agora
node pc-api.mjs POST "/api/companies/3fed493c-bd7b-487c-99f8-0bd5e2908faf/agents/devops-agent-id/resume" '{
  "force": true,
  "deploy": "immediate"
}'
```

**Opção 2: Painel Paperclip**

```
Acesse: https://ia.controleonline.com/
Menu: Deploy
Selecione task em Deploy
Botão: "Publicar Agora" (força imediato)
```

**Opção 3: Comunicar ao DevOps**

```
Slack/Chat: "DevOps, preciso publicar RC/X.Y.Z-rc.N agora"
DevOps executa via API Paperclip
```

---

## Plugin: Lógica de Verificação

### Pseudocódigo

```javascript
// A cada ciclo (por exemplo, 1x por hora)
async function checkDeployQueue() {
  // 1. Listar tasks em Deploy
  const deployTasks = await github.listIssues({
    status: 'Deploy',
    repo: 'ControleOnline/*'
  });

  if (deployTasks.length === 0) {
    return; // Nada em Deploy, próximo ciclo
  }

  // 2. Verificar se passou janela de publicação
  const now = new Date();
  const isBrazilMonday = now.toLocaleString('en-US', 
    { timeZone: 'America/Sao_Paulo', weekday: 'long' }
  ) === 'Monday';
  
  const brazilHour = now.toLocaleString('en-US',
    { timeZone: 'America/Sao_Paulo', hour: '2-digit' }
  );

  if (!isBrazilMonday || parseInt(brazilHour) < 8) {
    return; // Ainda não é segunda 08:00, próximo ciclo
  }

  // 3. Válido! Acorda DevOps
  for (const task of deployTasks) {
    const rc = extractRCVersion(task.description);
    
    if (!isValidAndFrozen(rc)) {
      continue; // RC corrompida, pula
    }

    // Acorda DevOps com essa RC
    await paperclip.triggerAgent({
      agent: 'devops',
      action: 'publish_rc',
      rc: rc,
      tasks: [task.id]
    });
  }
}
```

### O que Plugin faz:
- ✅ Lê Deploy (API GitHub)
- ✅ Verifica horário (segunda 08:00)
- ✅ Valida RC (SHA congelada)
- ✅ Acorda DevOps (sem IA, determinístico)

### O que Plugin NÃO faz:
- ❌ Publica direto (DevOps faz)
- ❌ Usa IA para decisão
- ❌ Contorna validações
- ❌ Publica fora da janela (a menos que forçado)

---

## Regras da Janela

### Publicação Automática (Segunda 08:00)

✅ **Pode publicar:**
- RC congelada
- Sem conflitos detectados
- SHA válida
- Sem erro de validação

❌ **NÃO publica:**
- RC corrompida
- Deploy vazio (nada em Deploy)
- Fora da hora (segunda 08:00)
- Humano não autorizou (In Review)

### Publicação Forçada (Humano a qualquer hora)

✅ **Humano pode forçar:**
```
"Publica hotfix RC/0.3.15-rc.1 agora"
```

❌ **Humano NÃO pode:**
```
"Publica sem passar por In Review"
"Publica sem RC congelada"
"Publica múltiplas RCs diferentes"
```

---

## Monitoramento da Janela

### Ver próxima janela de publicação:

```bash
# Próxima segunda 08:00 no timezone correto
date -d "next Monday 08:00" --timezone America/Sao_Paulo
```

### Ver tasks aguardando publicação:

```bash
gh issue list --repo ControleOnline/app-community \
  --search "status:Deploy" \
  --json number,title,labels
```

### Ver último deploy (histórico):

```bash
# Logs do DevOps
grep "agent:devops:production" /home/paperclip/maintainer/logs/*.log | tail -10
```

---

## Checklist: Segunda 08:00

Plugin verifica automaticamente:

- [ ] Há tasks em Deploy?
- [ ] Passou segunda 08:00 (Sao Paulo)?
- [ ] RC SHA válido?
- [ ] RC congelada (imutável)?
- [ ] Nenhum conflito detectado?
- [ ] In Review passou validação?

**Se TODAS as respostas = SIM:**
- ✅ Acorda DevOps
- ✅ Publica em Production

**Se ALGUMA = NÃO:**
- ⏳ Aguarda próximo ciclo
- 🔄 Próxima segunda 08:00

---

## Referência Rápida

| Ação | Como | Quando |
|-----|------|--------|
| Publicar automático | Plugin acorda DevOps | Segunda 08:00 |
| Publicar imediato | Humano força | Hotfix/emergência |
| Ver janela | `date -d "next Monday"` | Consultar |
| Monitorar Deploy | `gh issue list --search "status:Deploy"` | A qualquer hora |
| Histórico | Logs do DevOps | Pós-publicação |

---

**Governança: Deploy aguarda janela de publicação (segundas 08:00), humano pode forçar imediato se necessário.**
