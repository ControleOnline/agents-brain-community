---
name: token-economy
description: Regras de economia de tokens e contexto para todos os agents (sessão, subagente, modelo, saída de comando, soak e orçamento por task).
---

# Economia de tokens e contexto (todos os agents)

Regra do dono (Luiz, 17/12/2026; agents-brain-community#476). Vale para todo
agent e para qualquer sessão humana assistida por IA que trabalhe no
ecossistema. Os limites numéricos ficam em `config/ecosystem.config.resolved.json`
(`paperclip.efficiency`); não repita números aqui.

## Sessão

1. **Sessão nova e limpa por task (ou por bloco).** Proibido continuar
   (`--continue`/resume) uma sessão grande que mistura assuntos. Cada turno
   reenvia a sessão inteira; uma sessão de 600 mil tokens custa isso a cada
   mensagem.
2. **Estado em arquivo antes de trocar de sessão.** Antes de limpar ou trocar,
   grave o estado e o próximo passo num texto curto (no comentário da task ou num
   arquivo de estado do bloco). A sessão nova lê esse texto e segue sem reler o
   histórico.
3. **Compactação periódica, não só na cota.** Ao passar de
   `session_compact_tokens` de contexto, compacte ou troque de sessão na próxima
   parada natural (fim de um passo), sem esperar o limite do provedor. A
   rotina diária de eficiência do CTO confere as sessões acima do limite e
   registra o agent responsável.

## Subagente

4. **Brief mínimo e autossuficiente.** O subagente recebe só o objetivo, o
   escopo e os caminhos necessários, nunca o histórico da sessão principal. Um
   subagente por vez (agents-brain-community#474).

## Modelo

5. **Modelo barato para trabalho mecânico.** Comandos repetitivos, conferência
   de status, soak e leitura de log usam o modelo mais barato disponível no
   papel; o modelo principal fica para decisão e código difícil.

## Comandos e monitoramento

6. **Espera longa não fica com agent acordado.** Soak, monitoramento e espera
   por CI ou deploy rodam no workflow/CI do próprio repositório; o agent encerra
   a rodada e volta quando houver resultado (evento, label, comentário, próximo
   heartbeat). Nada de laço de consulta, `sleep` ou `gh pr checks --watch`
   dentro do run: um run de 1h esperando checks estoura o timeout do
   orquestrador e trava a fila do agente (agents-brain-community#603). Com
   checks pendentes, registre na task quais faltam e o `NEXT_ACTION`, e
   encerre a rodada.
7. **Saída sempre resumida.** Filtre a saída antes de ler (`head`, `tail`,
   `grep`, `--jq`, só os campos necessários). Nunca jogue no contexto um dump
   inteiro de log, JSON ou diff.
8. **Provou, parou.** Entrega provada (DELIVERY_PROOF com evidência) encerra o
   trabalho: sem checks extras, soak extra ou nova rodada de conferência depois.

## Orçamento por task

9. **Orçamento de tokens por task.** O limite é `task_token_budget`. Ao
   concluir, o agent registra no fechamento da task o consumo aproximado do run
   (entrada + saída, quando o executor informar). Passou do limite: o agent
   comenta `TOKEN_BUDGET_EXCEEDED` com o número e a causa provável, e a rotina
   diária de eficiência do CTO trata o caso (prompt, contexto, modelo ou
   divisão da task). Isso é alerta, não bloqueio: a task segue o fluxo.

## Conferência

- Nenhuma definição de papel ou skill manda reaproveitar sessão grande ou
  rodar soak com agent acordado. Texto que contrarie esta skill está errado e
  vira correção de governança.
