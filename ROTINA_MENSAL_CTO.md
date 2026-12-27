# Rotina Mensal do CTO - Fechar Sugestões do Manager

**Agendamento:** 1º dia do mês, 09:00 UTC (via Paperclip schedule)

## O que fazer

Executar a rotina mensal de fechamento: revisar issues com `agent:manager:improvement-suggested`, criar tasks para melhorias e aplicar `agent:cto:concluded`.

## Procedimento

1. **Listar issues com `agent:manager:improvement-suggested`**
   ```bash
   gh issue list --repo ControleOnline/agents-mcp --search "label:agent:manager:improvement-suggested" --state open
   ```

2. **Para cada issue aberta:**
   - Leia o relatório de melhoria do Manager (em inglês)
   - Decida: aceitar (criar task) ou não fazer (registrar motivo 1 linha)

3. **Se aceitar (criar task):**
   - Abra task no Paperclip para o papel dono da mudança
   - Registre o link da task na issue
   - Troque labels: `agent:manager:improvement-suggested` → `agent:cto:concluded`
   - Adicione comentário em inglês: decisão + link task

4. **Se não fazer:**
   - Troque label: `agent:manager:improvement-suggested` → `agent:cto:concluded`
   - Adicione comentário em inglês: motivo (1 linha)
   - Feche a issue (`state=closed`)

5. **Validação:**
   - Confirma: Todas as issues revisadas têm `agent:cto:concluded`
   - Confirma: Todas as issues estão `closed` ou `open` (conforme decisão)

## Fim da rotina

Relatório resumido (2-3 linhas):
- Quantas issues revisadas
- Quantas tasks criadas
- Quantas rejeitadas (motivo resumido)

## Regra de Ouro

- Não reatribui task nesta rotina: a rotina é **fechamento**, não roteamento
- Sem sugestões no mês: não faz nada
- Nunca aplica `agent:cto:concluded` em issue sem relatório do Manager

---

**Próxima execução:** 2027-01-01 09:00 UTC
