# Barreiras Humanas - Governança de Publicação

## Princípio Fundamental

**Ninguém publica em produção sem aprovação humana explícita.**

Duas barreiras obrigatórias (ninguém além do humano mexe):
1. **In Review** - Validação técnica da RC
2. **Deploy** - Autorização final de publicação

---

## Fluxo de Publicação

```
RC congelada em Staging (homologada)
       ↓
  DevOps: agent:devops (staging publicada)
       ↓
  ⏸️ PAUSA AUTOMÁTICA ⏸️
       ↓
  🚨 BARREIRA #1: In Review 🚨
       ↓
  ✋ HUMANO verifica:
     - Smoke test passou?
     - Logs limpos?
     - Funcionalidade OK?
     - Nenhum erro em staging?
       ↓
  🚨 HUMANO move: Staging → In Review 🚨
       (Única ação: arrasta a task na coluna)
       ↓
  ⏸️ PAUSA AUTOMÁTICA ⏸️
       ↓
  🚨 BARREIRA #2: Deploy 🚨
       ↓
  ✋ HUMANO aprova:
     - RC pronta?
     - Hora de publicar?
     - Impacto previsto?
       ↓
  🚨 HUMANO move: In Review → Deploy 🚨
       (Única ação: arrasta a task na coluna)
       ↓
  ⏱️ AGUARDA JANELA DE PUBLICAÇÃO ⏱️
  
  Automático: Segundas 08:00 (America/Sao_Paulo)
  
  Plugin verifica:
  ├─ Há tasks em Deploy?
  ├─ Passou segunda 08:00?
  └─ RC SHA válida e congelada?
       ↓
  🚨 Plugin acorda DevOps: "RC pronta em Deploy" 🚨
       ↓
  [DevOps publica mesma RC congelada em master]
  
  OU
  
  ✋ HUMANO pode forçar publicação imediata:
     "Acorda DevOps agora" → Plugin publica na hora
       ↓
  Production atualizada
       ↓
  DevOps: agent:devops:production
       ↓
  Plugin acorda Manager (pós-publicação)
```

---

## Coluna: In Review

| Aspecto | Detalhe |
|--------|---------|
| **Significado** | RC validada em Staging, pronta para publicação |
| **Pré-requisito** | DevOps: RC congelada + promovida para Staging |
| **Quem coloca** | APENAS HUMANO (Luiz) |
| **Critério** | Smoke test OK, logs limpos, sem erros |
| **Duração** | Humano valida quando pronto (horas/dias) |
| **Próximo** | Se OK → Humano move para Deploy |
| **Volta** | Nunca volta (ou cria nova RC se problema crítico) |

**Verificação do Humano (In Review):**
```
$ ssh prod-staging
$ curl https://staging.controleonline.com/health
$ tail -f logs/*.log (procura erros)
$ test-features-principais (manual ou script)
```

**Se OK:** Arrasta para Deploy

---

## Coluna: Deploy

| Aspecto | Detalhe |
|--------|---------|
| **Significado** | RC aprovada, pronta para publicação (aguarda janela) |
| **Pré-requisito** | In Review validado pelo humano |
| **Quem coloca** | APENAS HUMANO (Luiz) |
| **Critério** | In Review passou, sem conflitos |
| **Duração** | Aguarda janela de publicação (segundas 08:00) |
| **Publicação** | Automática na janela OU forçada imediato por humano |
| **Próximo** | DevOps publica mesma RC em master (production) |
| **Volta** | Nunca volta (publicação é terminal) |

---

## Janela de Publicação

| Configuração | Valor |
|-------------|-------|
| **Recorrência** | Semanal |
| **Dia** | Segunda-feira |
| **Hora** | 08:00 (America/Sao_Paulo) |
| **Timezone** | America/Sao_Paulo |
| **Plugin** | Verifica Deploy a cada ciclo |
| **Trigger automático** | Segunda 08:00 + tasks em Deploy |

### Como Funciona:

```
Task em Deploy (qualquer dia/hora)
       ↓
Plugin verifica ciclo em ciclo:
  ├─ Deploy tem tasks?
  ├─ Passou segunda 08:00?
  └─ RC SHA válida?
       ↓
  SIM → Plugin acorda DevOps
  NÃO  → Aguarda próxima verificação
```

### Forçar Publicação Imediata:

Humano pode forçar a qualquer hora:
```
$ /home/paperclip/maintainer/force-devops-deploy.sh
```

Ou no painel Paperclip:
```
Deploy → "Publicar agora" (força imediato)
```

---

**Autorização do Humano (Deploy):**
```
✓ In Review validado?
✓ Nenhuma issue crítica encontrada?
✓ RC SHA = mesmo de In Review?
✓ Master pronto para receber?
✓ Horário apropriado (evita noite)?
```

**Se OK:** Arrasta para Deploy → DevOps publica

---

## O que NINGUÉM (nem agente, nem plugin) pode fazer

| Ação | ❌ Proibido | ✅ Correto |
|-----|-----------|----------|
| Mover para In Review | Agente/Plugin | Humano (arrasta manualmente) |
| Mover para Deploy | Agente/Plugin | Humano (arrasta manualmente) |
| Publicar sem In Review | Qualquer um | Sempre In Review primeiro |
| Publicar sem Deploy | Qualquer um | Sempre Deploy autoriza |
| Automatizar In Review | Plugin/Workflow | Manual sempre |
| Automatizar Deploy | Plugin/Workflow | Manual sempre |
| Mudar RC depois de In Review | Qualquer um | RC congelada = imutável |

---

## Implementação no Paperclip

### No painel (UI):
```
In Review: ⬜ (bloqueada - arraste manual)
Deploy:    ⬜ (bloqueada - arraste manual)
```

### Nas regras de branch:
```
Proteger: master
├─ Exigir PR? SIM
├─ Exigir review? SIM (humano)
├─ Exigir status check? SIM
└─ Apenas RC congelada pode entrar
```

### Nos workflows GitHub:
```
❌ Nenhum workflow automático move para In Review
❌ Nenhum workflow automático move para Deploy
✅ Workflow valida RC (testes, lints)
✅ Workflow espera Deploy antes de publicar
```

---

## Regra de Ouro

**Se há dúvida: HUMANO valida.**

Qualquer tentativa de agente ou plugin:
1. Mexer em In Review
2. Mexer em Deploy
3. Publicar sem passar por ambas
4. Automatizar essas colunas

...é **violação de governança**. Reverter e registrar.

---

## Timeline Exemplo

```
2026-12-12 10:00  DevOps cria RC/0.3.15-rc.1
2026-12-12 10:30  RC promovida para Staging
2026-12-12 11:00  DevOps: agent:devops (staging OK)
                  ⏸️ PAUSA: aguardando In Review
2026-12-12 14:00  Humano (Luiz) valida Staging
2026-12-12 14:05  🚨 Humano arrasta: Staging → In Review
2026-12-12 14:10  Humano verifica Deploy OK
2026-12-12 14:15  🚨 Humano arrasta: In Review → Deploy
2026-12-12 14:20  Plugin acorda DevOps
2026-12-12 14:25  DevOps publica RC/0.3.15-rc.1 em master
2026-12-12 14:30  Production atualizada
                  DevOps: agent:devops:production
2026-12-12 15:00  Manager revisa publicação pós-produção
```

---

**Governança: Humano sempre aprova publicação em produção. Sempre.**
