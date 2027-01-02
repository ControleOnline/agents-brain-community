# Release Candidate Freeze

## Objetivo

Homologar a composicao real **no ambiente de homologacao** antes de producao, sem voltar ao modelo de homologacao acumulativa.

Os nomes concretos das branches nao entram neste texto: cada branch e citada pelo papel (branch da task, branch de integracao, branch de RC, branch de homologacao, branch de producao).

A RC existe para o **humano validar na homologacao**. Criar a branch de RC sem promover o snapshot para a branch de homologacao **nao conclui** a criacao da RC.

## Contrato

- `Working` continua limitado a no maximo 5 tasks.
- A branch de integracao integra somente branches individuais de task.
- Uma RC contem de **1 a 5** tasks ja integradas/aceitas para composicao.
- A branch de RC identifica a versao no formato `X.Y.Z-rc.N`.
- A RC nasce da branch de producao remota atual e recebe somente os deltas das tasks listadas no manifesto.
- O manifesto `.release/rc-manifest.json` e obrigatorio e imutavel depois do freeze.
- **A branch de homologacao DEVE representar exatamente o snapshot congelado da RC** (mesmo SHA de tip da branch de RC no repositorio pai e os mesmos gitlinks/pins do manifesto).
- Qualquer mudanca de SHA, task, gitlink, versao ou arquivo depois do freeze invalida a homologacao e exige nova RC.
- A branch de producao recebe somente a **mesma RC homologada**, com os mesmos SHAs do manifesto aprovado.
- Nunca publicar a branch agregada de homologacao como origem da branch de producao.
- Nunca criar RC pai/issue agregadora. RC e artefato tecnico de release, nao task de produto.

## RC em repositorio agregador e em submodulo

Cada repositorio publica na sua branch de producao **somente por uma RC propria** (`rc/X.Y.Z-rc.N` + manifesto congelado), inclusive os submodulos. O gate `source-policy` de cada repositorio recusa qualquer outra origem para a branch de producao (`master only accepts a frozen rc/X.Y.Z-rc.N source`), e isso e a regra, nao um desvio.

- Submodulo: a task entra na branch de producao do submodulo pela RC do submodulo (branch de producao + cherry-pick so da task + manifesto). PR `task-N` direto para a branch de producao nao e caminho valido.
- Agregador: a RC do agregador consolida os SHAs **ja publicados** na branch de producao de cada submodulo (gitlinks/pins no manifesto). Ela nao substitui a RC do submodulo.
- Ordem: primeiro a RC e a publicacao no submodulo; depois a RC do agregador apontando para o novo SHA de producao do submodulo.

## Criterio de conclusao de "criar RC"

A criacao de RC so esta **concluida** quando **todas** as condicoes abaixo forem verdadeiras:

1. Branch de RC (`X.Y.Z-rc.N`) publicada com manifesto `frozen: true`.
2. **A branch de homologacao remota (pai e modulos pinados no manifesto) aponta para o mesmo snapshot da RC** — HEAD da homologacao = tip da RC no app pai; submodulos/pins iguais ao manifesto.
3. Pipeline de deploy/build da homologacao disparado ou em andamento a partir desse snapshot (quando o repo tiver workflow de deploy em push da branch de homologacao).
4. Label com o nome exato da branch de RC aplicada em **cada** issue inventariada no manifesto (criada no repo se ainda nao existir).
5. Tasks inventariadas movidas para **In Review** somente **depois** do item 2.

Enquanto a branch de homologacao divergir da RC, o resultado e `NEXT_ACTION` de DevOps: **promover/resetar a homologacao para o tip da RC**. Nao encerre a rodada como RC pronta so com a branch de RC.

## REGRA TEMPORARIA: limpeza do board (ordem do Luiz, 2026-12-24 18:19 -03)

**Vigencia:** de 2026-12-24 18:19 -03 ate Ready **e** Backlog do GitHub Project #1 zerarem e o board ficar limpo (sem Working, In Review e Deploy pendentes). Nesse momento a regra **expira sozinha** e volta a anterior: aprovacao humana em In Review e Deploy domingo 09:00, salvo nova ordem do Luiz.

Enquanto vigente:
1. **De hora em hora**, o que estiver em **In Review com gates completos** (`agent:qa:accepted` + `agent:security:accepted` e, para tela, `agent:design-ux:accepted`, ou `design-nao-aplicavel`) e publicado sem esperar aprovacao humana. A ordem do Luiz e a aprovacao: In Review -> Deploy -> producao -> Done.
   - **In Review sem gate nunca e publicado** (agents-brain-community#697). Estar na coluna nao e gate, mesmo que uma pessoa tenha movido o card. O DevOps nao publica: comenta o gate que falta e aplica a label de estagio da etapa real (`agent:qa` se ha codigo entregue; `agent:developer` se falta implementar), conforme agents-brain-community#690. O plugin roteia pela label.
   - **Gatilho da hora (agents-brain-community#700, #737).** Nao se espera a coluna `Deploy` nesse periodo. O gatilho e a rotina horaria do orquestrador: cada execucao publica a leva de In Review com gates completos, inclusive cards de outras tasks. Ninguem agenda monitor de hora em hora para isso (nem na task do card, nem na task da rotina); esperar a coluna `Deploy` e desvio.
   - **Task de rotina agendada (agents-brain-community#737).** A task que a rotina abre vale **uma rodada so**:
     1. Ao terminar a rodada (publicou, nada a publicar ou cota esgotada), comente o relatorio e passe a task para `done` na mesma execucao. Nunca a deixe em `in_progress`/`todo` nem agende monitor nela: a proxima hora e a proxima execucao da rotina.
     2. CI ou deploy disparado na rodada e conferido na rodada seguinte (pela nova task da rotina) ou no monitor da **task da issue publicada**, nunca na task da rotina.
     3. Encontrou outra task aberta da mesma rotina (copia antiga)? Confira que ela nao tem publicacao em andamento, comente apontando para a task atual, cancele o monitor dela e passe-a para `done`.
     4. Motivo: o orquestrador so junta execucoes (coalesce) numa task com run ativo. Task da rotina parada em `in_progress` nao impede a proxima copia, e cada copia com monitor proprio repete a rodada, multiplicando a leitura do board e esgotando a cota GraphQL compartilhada.
   - **Leitura barata do board (agents-brain-community#737).** Leia so as colunas da leva, com filtro do Project, em vez da lista inteira (`gh project item-list ... -L 5000` custa a cota de todos os agentes e do plugin):
     ```bash
     gh api graphql -f query='query{organization(login:"<OWNER>"){projectV2(number:<PROJECT_NUMBER>){items(first:100, query:"status:\"In Review\",Deploy"){totalCount nodes{fieldValueByName(name:"Status"){... on ProjectV2ItemFieldSingleSelectValue{name}} content{... on Issue{number state repository{nameWithOwner} labels(first:50){nodes{name}}}}}}}}}'
     ```
     Confira `totalCount` = nodes lidos (pagine com `after` se passar de 100). A vigencia (Ready e Backlog zerados) se confere com o mesmo filtro (`status:Ready,Backlog`, so `totalCount`), no maximo uma vez por rodada.
   - **Manifesto so com issue de gate completo.** Commit de issue sem gate que ja esta na branch de integracao (merge fora da esteira) nao entra na RC: monte a RC a partir da producao so com os deltas elegiveis, ou segure a RC daquele repositorio ate os gates aceitarem. Nunca aplique `agent:devops:production` em issue sem `agent:qa:accepted` e `agent:security:accepted`.
2. Publicar e o fluxo completo do DevOps: promover a **mesma** RC congelada para producao, deploy, **smoke test pos-deploy** com evidencia no comentario da issue, `agent:devops:done` + `agent:devops:production`, card em Done. Nao e so mover coluna.
3. Leva = o que esta em In Review com gates completos ou em Deploy naquela hora. Publicar a leva inteira de uma vez (uma RC/manifest por repositorio), nao uma versao por card.
4. Uma issue que nao publica **nao trava a leva**: publique as demais, registre o bloqueador exato na issue, corrija pela governanca e tente de novo na hora seguinte. Nao devolver para Ready.
5. Supera, so nesse periodo, a espera humana em In Review e a janela de Deploy de domingo (agents-brain-community#595). Nao pedir confirmacao a cada leva.
6. Ready continua em blocos (modulo/tema, bloco inteiro de uma vez). Backlog sobe para Ready por grupo pela governanca, sem mover card a mao.

## Pedido direto do dono: sem gates de aprovacao (Luiz, 2027-01-01)

Os gates de aprovacao (`agent:design-ux:accepted`, `agent:qa:accepted`, `agent:security:accepted`, review) valem so para o fluxo dos agentes do orquestrador. O que o CTO executa a pedido direto do dono nao espera essas aprovacoes: termina, gera a versao (RC, master, deploy) e entrega. O manifesto da RC registra na `validation` que foi pedido direto do dono.

## Entrega em In Review: sem estacionar (agents-brain-community#639)

- Gates completos (`agent:developer:done`, `agent:qa:accepted`, `agent:security:accepted` e, para tela, `agent:design-ux:accepted`) mais a RC/payload pronto em homologacao: o destino e **In Review** na mesma rodada. O DevOps passa a task do orquestrador para `in_review` e o plugin move o card (transicao `in_review` → In Review, so para o DevOps).
- **Proibido** deixar a task em `todo` ou `in_progress` com monitor agendado esperando a instalacao em producao. Instalacao em producao e Deploy (domingo 09:00, salvo ordem especifica); o monitor de producao so existe depois do Deploy.
- Pacote sem homologacao propria (ex.: payload do orquestrador): "payload construido verde" equivale a "RC promovida"; o destino e In Review igual.
- Uma vez em Working, o card fica em Working ate In Review e nunca volta para Ready. Se o card voltar para Ready ou sair de In Review sem acao humana, e defeito: registre na issue do conector de GitHub (#337 do repositorio do orquestrador) com o horario, sem repetir a correcao de coluna a mao.
- O detector do Manager aponta como desvio, na primeira vez e com a correcao:
  1. gates completos sem In Review;
  2. Working sem label operacional `agent:<estagio>`;
  3. Working acima do limite;
  4. divergencia Git × orquestrador (task `in_review`/`blocked` com o card em Ready/Working).

## Promocao obrigatoria para homologacao

- A promocao e **parte do rito de freeze**, nao um passo opcional pos-homologacao.
- Preferir atualizar a branch de homologacao para o tip da RC (fast-forward ou **reset** para o SHA da RC).
- Se o historico da branch de homologacao divergir (RC anterior, commits extras), **resetar** a branch de homologacao para o tip da RC e o contrato. Homologacao acumulativa e proibida.
- Quando regras do GitHub bloquearem force-push, usar o mecanismo autorizado do repo (PR de reset a partir de uma branch de automacao, bypass de regras por identidade de automacao, ou workflow de reset). O objetivo e o mesmo: **HEAD da homologacao = tip da RC**.
- Falha de promocao a homologacao = RC **nao entregue**; registrar evidencia e insistir no reset, nao no merge de historicos divergentes que misturem commits fora do manifesto.

## Manifesto minimo

```json
{
  "version": "1.10.27",
  "rc": 1,
  "branch": "<branch-de-rc>",
  "baseMaster": "<sha>",
  "tasks": [821, 826, 827],
  "repositories": {
    "<OWNER>/app-community": "<sha>",
    "<OWNER>/ui-common": "<sha>"
  },
  "frozen": true
}
```

Regras:
- `tasks`: 1..5 numeros unicos.
- `branch` deve corresponder a `version` + `rc`.
- `baseMaster` (SHA base da branch de producao) e todos os SHAs devem ser completos e registrados antes da homologacao.
- Cada gitlink do pai deve apontar para commit ja integrado na branch de RC correspondente do submodulo.
- O manifesto homologado e comparado byte-a-byte/semanticamente no gate de producao.

## Label de identificacao da RC nas issues

Ao concluir o freeze (manifesto `frozen: true` + homologacao alinhada), **obrigatorio** aplicar em **cada** issue inventariada no manifesto a label GitHub cujo nome e exatamente o identificador da branch da RC:

- Formato: igual ao campo `branch` do manifesto, sem prefixo extra (o nome da branch de RC, que carrega a versao `X.Y.Z-rc.N`).
- Exemplo: branch de RC da versao `1.10.27-rc.1` → label com esse mesmo nome de branch em todas as issues de `tasks`.
- Criar a label no repositorio da issue se ainda nao existir (cor sugerida `#5319E7`, descricao `Release Candidate X.Y.Z-rc.N`).
- A label e o marcador operacional para filtrar/identificar no board quais issues pertencem a qual RC; nao substitui manifesto, coluna `In Review` nem gate de Security.
- Em `rc.N+1` (nova RC apos correcao): aplicar a label da **nova** RC; a label da RC anterior pode permanecer para historico ou ser removida a criterio do CTO — nao e bloqueio.
- A ausencia da label **nao** invalida o manifesto nem o gate de producao; e higiene de identificacao e deve ser corrigida na mesma rodada de criacao da RC (DevOps no freeze; CTO pode completar ao mover para `In Review`).

## Freeze (ordem obrigatoria)

1. Atualize a branch de producao.
2. Selecione no maximo 5 tasks elegiveis.
3. Crie a RC a partir dessa branch de producao.
4. Integre cada task separadamente, registrando a ordem e o SHA resultante.
5. Gere o manifesto.
6. Marque `frozen: true`.
7. **Promova o snapshot para a branch de homologacao ate a branch de homologacao remota coincidir com o tip da RC** (reset se necessario).
8. Confirme runtime/deploy da homologacao (workflow ou evidencia de servidor) a partir desse SHA.
9. **Aplique a label da branch de RC em cada issue inventariada** (criar a label no repo se necessario).
10. CTO move as tasks inventariadas para **In Review** (homologacao humana no ambiente de homologacao).
11. Se qualquer correcao for necessaria apos o freeze, **nao altere a RC homologada**: gere `rc.N+1` e repita a promocao a homologacao (e a label da nova RC).
12. Quando o humano autorizar **Deploy**, promova a **mesma** RC congelada para a branch de producao.

## Gate de banco (agents-brain-community#717)

Task com mudanca de banco so entra em RC com `agent:dba:accepted` e sem `agent:dba` ou `agent:dba:rejected`. `rc-release.mjs` confere isso nos commits e recusa a RC. Em RC montada a mao (agregador), o DevOps confere a label de cada task com arquivo em `migrations/`, mapeamento do Doctrine ou SQL de estrutura. Sem a label, devolva a task com `agent:dba`. O mesmo vale para a limpeza temporaria do board.

## Gate de producao

Antes da branch de producao:
- em RC de pacote PHP, a API publica (metodos `public`) da RC comparada com a tag anterior: metodo publico que sumiu ou mudou de visibilidade sem task que justifique falha a RC (agents-brain-community#450: uma RC montada sobre base sem um commit publicado devolveu um metodo `public` a `private` e derrubou uma vitrine publica por 18 dias);
- manifesto existe e esta congelado;
- RC contem de 1 a 5 tasks;
- HEAD da RC e os SHAs por repositorio sao os mesmos homologados na homologacao;
- a branch de homologacao nao recebeu commit posterior ao snapshot;
- build/smokes da composicao passaram (ou `force_deploy` explicitamente registrado, se politica ativa);
- nenhuma mudanca fora do manifesto entrou;
- submodulos nao sofreram downgrade silencioso;
- versao estavel final deriva da RC homologada.

Se qualquer item divergir, falhar fechado e gerar nova RC.
