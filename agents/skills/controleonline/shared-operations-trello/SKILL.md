---
name: trello
description: Ler e gravar nos boards Trello da Controle Online pela API REST (boards, listas, cards, comentários, checklists, labels e membros).
---

# Trello

Nos boards Trello, as **listas são os status** da task. Esta skill descreve
como ler e gravar neles pela API REST, sem depender de sistema de orquestração.

## Limites de uso

- Quem traz as tasks é a integração de entrada (plugin Trello): ela abre a task
  quando o card entra em `Ready` e a reabre quando o card vai para `Deploy`.
  Nenhum agent busca cards para trabalhar
  (`shared-operations-issue-queue-discovery`).
- O agent **só atualiza o card da task que recebeu**. Leitura de outros cards
  é permitida apenas para contexto que a task exija.
- Criar card só quando a task recebida pedir explicitamente. O agent não move
  card para `Ready`, `Deploy`, `Backlog` ou `Blocked` (listas humanas).
- Mudança de lista segue o papel do agent e a regra do board: na dúvida, o
  agent comenta e aplica a label da própria etapa, sem mover o card.

## Credenciais

- `TRELLO_API_KEY` e `TRELLO_TOKEN` vêm **somente do ambiente**. Nunca
  escreva os valores em comando, arquivo, commit, comentário ou log.
- `TRELLO_BOARD_ID` também vem do ambiente (ou do card da task recebida).
- Os exemplos enviam a credencial no header `Authorization`, para que ela não
  apareça em URLs nem em logs de acesso.
- Sem as variáveis no ambiente, não improvise: registre `NEXT_ACTION` para o operador.

```bash
TRELLO="https://api.trello.com/1"
AUTH="Authorization: OAuth oauth_consumer_key=\"$TRELLO_API_KEY\", oauth_token=\"$TRELLO_TOKEN\""
```

Limites da API: 300 requisições a cada 10 s por key e 100 a cada 10 s por
token. Com HTTP 429, espere e repita; não faça laços de consulta.

## Leitura

Boards acessíveis:

```bash
curl -s -H "$AUTH" "$TRELLO/members/me/boards?fields=name,url,closed"
```

Listas do board (status):

```bash
curl -s -H "$AUTH" "$TRELLO/boards/$TRELLO_BOARD_ID/lists?fields=name,closed"
```

Cards de uma lista:

```bash
curl -s -H "$AUTH" "$TRELLO/lists/$LIST_ID/cards?fields=name,idList,labels,dateLastActivity,url"
```

Card da task, com checklists:

```bash
curl -s -H "$AUTH" "$TRELLO/cards/$CARD_ID?fields=name,desc,idList,labels,url&checklists=all"
```

Comentários do card:

```bash
curl -s -H "$AUTH" "$TRELLO/cards/$CARD_ID/actions?filter=commentCard"
```

Checklists do card:

```bash
curl -s -H "$AUTH" "$TRELLO/cards/$CARD_ID/checklists"
```

Membros do board:

```bash
curl -s -H "$AUTH" "$TRELLO/boards/$TRELLO_BOARD_ID/members?fields=fullName,username"
```

Labels do board:

```bash
curl -s -H "$AUTH" "$TRELLO/boards/$TRELLO_BOARD_ID/labels?fields=name,color"
```

## Escrita

Criar card (só quando a task pedir):

```bash
curl -s -X POST -H "$AUTH" "$TRELLO/cards" \
  --data-urlencode "idList=$LIST_ID" \
  --data-urlencode "name=Título do card" \
  --data-urlencode "desc=Descrição e critérios de aceite"
```

Editar card:

```bash
curl -s -X PUT -H "$AUTH" "$TRELLO/cards/$CARD_ID" \
  --data-urlencode "name=Novo título" \
  --data-urlencode "desc=Nova descrição"
```

Mover card para outra lista (mudança de status, só quando o papel permitir):

```bash
curl -s -X PUT -H "$AUTH" "$TRELLO/cards/$CARD_ID" \
  --data-urlencode "idList=$TARGET_LIST_ID"
```

Antes de mover para `Working`, conte os cards da lista e respeite o limite de 5.

Comentar:

```bash
curl -s -X POST -H "$AUTH" "$TRELLO/cards/$CARD_ID/actions/comments" \
  --data-urlencode "text=DELIVERY_PROOF: action=<...> refs=<...> state=<...>"
```

Marcar item de checklist:

```bash
curl -s -X PUT -H "$AUTH" "$TRELLO/cards/$CARD_ID/checkItem/$CHECK_ITEM_ID" \
  --data-urlencode "state=complete"
```

Use `state=incomplete` para desmarcar.

Aplicar label existente:

```bash
curl -s -X POST -H "$AUTH" "$TRELLO/cards/$CARD_ID/idLabels" \
  --data-urlencode "value=$LABEL_ID"
```

Remover label (ex.: decisão antiga de uma entrega descartada):

```bash
curl -s -X DELETE -H "$AUTH" "$TRELLO/cards/$CARD_ID/idLabels/$LABEL_ID"
```

Criar label ausente no board (ex.: `rc/X.Y.Z-rc.N`):

```bash
curl -s -X POST -H "$AUTH" "$TRELLO/labels" \
  --data-urlencode "idBoard=$TRELLO_BOARD_ID" \
  --data-urlencode "name=rc/1.4.0-rc.1" \
  --data-urlencode "color=purple"
```

## Verificação

Toda escrita é confirmada por leitura do card (`GET /cards/$CARD_ID`) antes de
ser declarada no `DELIVERY_PROOF`. Resposta HTTP diferente de 2xx não é
entrega: corrija a causa ou registre `NEXT_ACTION`.
