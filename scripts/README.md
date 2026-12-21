# scripts/

Scripts padronizados do Brain. Agentes **devem** usar estes scripts para
atribuicoes, em vez de editar labels/coluna manualmente.

## agent-handoff.mjs — hand-on / hand-off de agentes

Padroniza labels + coluna do board numa operacao so, deterministica e testavel.

```bash
# agente realmente inicia: Ready -> Working (label+coluna juntos)
node scripts/agent-handoff.mjs --repo ControleOnline/REPO --issue N --agent developer --action hand-on
# entrega aprovada/reprovada: label de resultado + proximo agente em Ready
node scripts/agent-handoff.mjs --repo ControleOnline/REPO --issue N --agent qa --action hand-off --result approved
node scripts/agent-handoff.mjs --repo ControleOnline/REPO --issue N --agent qa --action hand-off --result rejected
# DevOps com gates completos: -> In Review
node scripts/agent-handoff.mjs --repo ControleOnline/REPO --issue N --agent devops --action hand-off --result approved
# aplicar de verdade (padrao e dry-run; uma execucao por issue)
node scripts/agent-handoff.mjs --repo ControleOnline/REPO --issue N --agent developer --action hand-on --apply --execution-id CON-0000
```

Regras embutidas:

- Associada aguardando fica em **Ready**; **Working** so quando o agente inicia
  (hand-on). Hand-off para o proximo agente volta para Ready com a label dele.
- Pipeline padrao: design-ux -> developer -> qa -> security -> devops;
  rejeicao de qa/security volta para developer limpando gates downstream.
- DevOps nao faz hand-on em Ready/Working; hand-off aprovado exige gates
  `developer:done` + `qa:accepted` + `security:accepted` + gate de design,
  e move para **In Review**. Producao so na coluna Deploy aprovada, domingo
  de manha, fora deste script.
- Colunas humanas (Backlog, Blocked, In Review, Deploy) intocaveis pelos
  automaticos; `--force` so com ordem explicita registrada.
- Limite de Working validado no hand-on; agente divergente da label atual
  bloqueia; `--execution-id` obrigatorio com `--apply` (uma execucao por issue).
- Saida JSON, logs sem segredo. Dry-run offline para teste:
  `--column Ready --labels agent:qa,agent:developer:done`.
- `GH_BIN` permite trocar o binario do gh (padrao `gh`; use um wrapper com o token da organizacao quando houver).
