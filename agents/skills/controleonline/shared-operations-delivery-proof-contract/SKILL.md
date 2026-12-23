# Contrato de entrega verificável

Este contrato vale para CTO, Developer, DevOps e validadores. Comentário,
diagnóstico, plano, handoff textual ou mudança local não são entrega.

## O que conta como mutação real

Toda rodada que declare `DONE` precisa produzir e comprovar uma mutação
compatível com a prioridade:

- **Código:** commit novo publicado em uma ref remota, merge da task no destino
  previsto e verificação do SHA remoto.
- **Teste automatizado:** o arquivo de teste e seu runner devem estar
  versionados no commit e integrados na ref remota prevista. Screenshot, PNG,
  vídeo, trace, relatório, manifesto ou índice gerado são evidência opcional ou
  específica de aceite visual; nunca substituem o teste automatizado nem
  constituem sozinhos a entrega da task.
- **Validação:** decisão nova (`agent:<papel>:accepted` ou
  `agent:<papel>:rejected`), remoção da solicitação anterior e coluna coerente.
- **DevOps/board:** merge ou promoção da task individual e mudança confirmada
  de coluna/labels.
- **Governança (`agents-brain-community`):** commit publicado no `agents-brain-community`, issue
  associada ao Project #1 e estado/coluna atualizados. Esta é uma entrega
  direta: não aguarda QA, Security, Design/UX ou aprovação humana.

Um comentário só pode acompanhar a mutação. Nunca pode substituí-la.

## Board andando = GitHub `Ready` → `In Review` (agents-brain-community#533)

Ordem do dono (2026-12-19): o orquestrador **andando** significa o **GitHub
Project #1 andando**, com issues saindo de `Ready`, passando por `Working` e
**chegando em `In Review`**. A configuração fica em
`paperclip.board_progress` do `config/ecosystem.config.resolved.json`.

- **Prova de fluxo é só GitHub:** contagem das colunas `Ready`, `Working`,
  `In Review` (e `Deploy`), as transições de coluna do intervalo e a lista
  nominal das issues que **chegaram em `In Review`** no intervalo.
- **Métrica interna não prova nada:** números de runs, agentes, tasks do
  orquestrador, tokens, contadores, health de plugin ou "fila andando" no
  orquestrador nunca são apresentados ao dono como prova de que o board
  andou. Servem só de diagnóstico interno, para achar a causa.
- **Sem chegada em `In Review` = board parado.** Intervalo sem nenhuma issue
  chegando em `In Review`, com `Ready` ou `Working` não vazios, é desvio: vira
  achado com causa e correção na mesma rodada, nunca "board ok".
- **Gate completo parado em `Working`:** issue em `Working` com
  `agent:qa:accepted` + `agent:security:accepted` (e `agent:developer:done`)
  há mais de `paperclip.board_progress.stalled_full_gate_hours` sem RC é
  achado nominal: a próxima ação é do DevOps (compor a RC e mover para
  `In Review`, agents-brain-community#527) e quem supervisiona confere se ele
  tem a task e por que não andou.
- `Backlog`, `Blocked` e `In Review` humanos só entram na contagem: medir não
  autoriza comentar, rotular ou mover.

## Nova entrega somente na branch de integração: reset obrigatório de validação

Após reconstrução ou correção, se os novos SHAs chegaram somente na branch de integração, o
estado obrigatório é **`Working`**. O CTO deve remover as labels históricas
`agent:*:accepted` e `agent:*:rejected` da entrega anterior e reativar as
solicitações aplicáveis `agent:qa` e `agent:security`. QA e Security devem
decidir novamente sobre os SHAs novos; Design/UX revisam de novo, sozinhos,
depois da nova publicação.

`In Review` só é coerente depois de merge da task individual na branch de homologação e
dos dois novos aceites (QA e Security). Aceites antigos não autorizam `In Review` nem
substituem a nova validação.

## Fechamento obrigatório

Antes de emitir `DONE`, registre na issue a ação executada, SHA(s)/ref(s)
remotos ou IDs das labels/coluna, verificação pós-ação e próximo papel/coluna.
Se qualquer item faltar, o resultado não é `DONE`.

Para governança do próprio `agents-brain-community`, o fechamento ocorre após a publicação
remota do commit e a atualização verificável da issue/board. Não se cria
handoff para validadores e não se mantém a issue em `Working` aguardando
aprovação.

## Bloqueio operacional

Quando uma dependência impedir a ação:

1. tente a correção objetiva disponível (permissão, conflito, credencial,
   checkout, runtime ou API);
2. repita a verificação somente depois da correção;
3. se a dependência continuar impedindo o avanço, registre `NEXT_ACTION` com
   responsável, tentativa, evidência e ação externa necessária; não crie,
   aplique ou solicite a tag `agent:*:blocked` do GitHub e não mova a issue do
   Project #1 para `Blocked`.

Este limite aplica-se ao **GitHub Project #1**: `Blocked`/`Backlog` sao estados
de board sob controle humano; nenhum agent, worker ou automacao pode comentar,
validar, rotular, editar ou mover issues nessas colunas. O status `blocked` no
orquestrador e uma fila operacional separada de recuperacao: CTO devem
prioriza-la, diagnosticar e retomar/corrigir a task/execucao do orquestrador com
readback. Isso nao autoriza mutar a issue/board GitHub caso ela tambem esteja
em `Blocked`.

## Anti-repetição

Uma nova rodada não pode selecionar a mesma issue quando o estado de entrada é
igual ao da última tentativa: mesmos SHAs, labels, coluna e evidência. Exige-se
um novo delta publicado ou uma mudança externa verificável. Sem isso, registre
`NEXT_ACTION`; não publique outro comentário, não repita o handoff e não
aplique tag ou estado de bloqueio.

O comentário de encerramento deve conter:
`DELIVERY_PROOF: action=<...> refs=<...> state=<...>`.
