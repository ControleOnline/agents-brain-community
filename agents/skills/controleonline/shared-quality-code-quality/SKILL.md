# Code Quality Skill

## Objetivo

Definir a barra comum de qualidade de codigo para `Developer` e `Quality Assurance` no ecossistema.

Esta skill e a fonte oficial para criterios compartilhados de:

- modularizacao
- tamanho de arquivos e componentes
- reuso de contratos e componentes
- cores exclusivamente via variaveis de tema (proibido cor literal no codigo)
- termos de UI exclusivamente via traducao
- manutencao de mudancas pequenas e rastreaveis
- validacao de testes quando presentes na entrega

## Regra central

Nenhuma mudanca de codigo deve ser considerada pronta sem cumprir a barra de qualidade desta skill.

Se houver conflito entre um AGENTS local e esta skill para criterios de qualidade compartilhados, esta skill prevalece.

## Critérios obrigatorios

- mudanças devem ser pequenas, isoladas e focadas
- cada componente, classe ou helper deve permanecer pequeno e com responsabilidade unica
- tamanho recomendado de componente/arquivo e abaixo de 200 linhas
- limite absoluto de componente/arquivo e 500 linhas; acima disso, a mudanca deve ser quebrada antes de aprovar
- se a regra de modularizacao puder ser respeitada com divisao simples, a divisao deve acontecer na mesma entrega
- reutilize componentes, stores, helpers e contratos existentes antes de criar duplicatas (obrigatorio, nao "quando possivel")
- reutilize o **fluxo** existente: antes de criar servico, pipeline, fila ou caminho novo, procure quem ja faz a mesma capacidade e estenda (secao **Fluxo existente**)
- nao replique contrato de tela, store ou API quando a base compartilhada ja existir
- **cores — proibido cor no codigo:** nenhuma cor literal em codigo de frontend, em nenhuma circunstancia. Toda cor vem de variaveis do tema (tokens do theme store / tema da empresa, palette, `brandColors`, `var(--*)`). Hex, `rgb`/`rgba`, `hsl`/`hsla` e nomes de cor (`'white'`, `'black'`, `'red'`...) sao recusa, inclusive:
  - fallback (`status.color || '#1d9bf0'`, `t.primary || '#000'`): sem token, use outro token (ex.: `palette.primary`) ou derive de um token (`withOpacity(token, 0.5)`)
  - fundo de modal/overlay: use `modalOverlay` / `overlayBackground` do tema
  - props de cor de componentes (`placeholderTextColor`, `ActivityIndicator color`, `tintColor`, `borderTopColor`...)
  - `StyleSheet.create` estatico: estilos com cor sao gerados a partir da palette (`makeStyles(palette)` + hook)
  - defaults/mocks de tema fora do contrato oficial do tema
  - arquivo tocado que ja tinha cor literal: migrar na mesma entrega (nao "so o delta")
  - verificacao objetiva (deve voltar vazio nos arquivos tocados): `grep -nE "#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(" <arquivos>`
- **modo claro/escuro — regra unica do sistema:** o modo vem so do tema do app (`src/styles/themeRuntime`), que resolve as cores da empresa para claro ou escuro e as publica no theme store; a tela apenas consome os tokens ja resolvidos. E recusa um modulo criar modo proprio: chave de aparencia propria (`localStorage`), botao dia/noite que nao use `setThemeMode`, paleta clara/escura no codigo, `isDark`/`isLight` local ou tela sempre escura. Vale tambem para display, TV e PPC; modulo tocado que ja tenha modo proprio migra na mesma entrega
- **termos/textos de UI:** todo texto visivel ao usuario deve vir do mecanismo de traducao (`t` / `translate` / store de traducao). String literal de UI no delta e recusa; chaves cruas (`mk7`, ids tecnicos) nao podem aparecer como label final
- **testes automatizados nao sao obrigatorios** para aceite de QA. A ausencia de teste novo nao justifica `agent:qa:rejected`
- **quando a entrega inserir ou alterar testes automatizados**, esses testes devem estar verdes no CI para os SHAs revisados (nunca rodados no servidor do orquestrador); teste novo/alterado vermelho ou nao executado pelo CI justifica recusa
- lint do escopo deve estar coerente com o padrao do repositorio
- o resultado da validacao deve ser descrito com o escopo real do que foi coberto

## Fluxo existente: reaproveitar, nunca criar caminho paralelo (agents-brain-community#659)

Regra do dono (Kim, 27/12): nao se duplica codigo nem **fluxo**. Se o sistema
ja tem um caminho que faz aquilo (servico, pipeline, fila, endpoint, store,
componente, modulo nativo), a entrega **estende esse caminho**. Criar um
segundo caminho para a mesma capacidade e recusa, mesmo que o codigo novo
esteja limpo e pequeno.

Caso de origem: app-community#2164 pedia "usar a mesma estrutura de
impressao/spool que ja existe". A entrega criou impressao Bluetooth/USB pela
tela e deixou o servico de background (API -> spool -> task Firebase ->
WebSocket -> `BackgroundRuntimeService`, que imprime com o app fechado) so
para impressora de rede. O diff passava limpo; o defeito so aparecia
procurando o fluxo que ja existia. Correcao em app-community#2328 e
ui-common#355.

**Busca obrigatoria (Developer antes de codar, QA antes de aceitar):**

1. Nomeie a **capacidade** da entrega em uma frase (ex.: "imprimir trabalho
   do spool numa impressora", "receber evento por WebSocket", "gerar
   etiqueta", "enfileirar processamento").
2. Procure no codigo (nao so no diff) quem ja faz essa capacidade: busca por
   termos do dominio e por nomes de servico/classe nos repositorios tocados,
   no `ui-common` e no modulo da API equivalente (`rg`/`grep` no clone ou
   `gh search code --owner <OWNER>`). Leia tambem a issue: frase como "usar
   a mesma estrutura", "o que ja existe" ou "igual ao fluxo X" e requisito.
3. Achou: a entrega usa ou estende esse caminho (novo tipo, novo parametro,
   novo adaptador dentro do mesmo servico). Se o caminho existente nao
   comporta, o certo e generalizar o existente e migrar o uso antigo na
   mesma entrega, nunca deixar os dois vivos.
4. Registre na issue o bloco:

```
REUSE_CHECK: capacidade=<frase> | busca=<termos e repositorios procurados> | existente=<repo:arquivo do fluxo achado ou "nenhum"> | decisao=<estendido|nenhum equivalente|excecao> | motivo=<uma linha>
```

`decisao=excecao` (manter dois caminhos) so com ordem expressa do dono
citada na issue (link do comentario). Justificativa tecnica do proprio
Developer nao basta.

Vale para toda entrega que chega ao QA, inclusive as implementadas na sessao
do CTO ou de qualquer outro agente.

## Teste automatizado versionado x artefato de execução

Quando houver teste na entrega, a entrega do teste e o **codigo automatizado versionado**, integrado na task e publicado no destino previsto (branch de integracao para Developer). Ela exige:

1. arquivo de teste executavel (por exemplo, PHPUnit, Jest, Node test ou Playwright);
2. comando ou runner que descubra o teste em auditorias futuras;
3. execucao registrada com o resultado real, ou bloqueio tecnico objetivo;
4. commit remoto da task e merge remoto no destino previsto.

PNG, screenshot, video, trace, `report.json`, manifesto ou indice gerado pelo
runner sao **artefatos de execucao**. Eles podem complementar uma auditoria
visual, mas nao sao a entrega do teste e nao devem ser tratados como gate
geral de aceite.

A falta de teste automatizado **nao** bloqueia QA. Somente testes presentes
(novos ou alterados) precisam passar.

## Uso por papel

- `Developer` usa esta skill antes de encerrar a propria entrega
- `Quality Assurance` usa esta skill antes de aprovar ou devolver a entrega

## Sinais de aprovacao

Uma entrega so avanca quando:

- a base ficou modularizada
- os arquivos e componentes ficaram pequenos o suficiente
- nenhuma cor literal nos arquivos tocados (grep de cores vazio); tudo via variaveis de tema
- termos de UI do delta passam pela traducao (sem string literal e sem chave crua como label)
- se houver testes novos/alterados, eles passam na execucao registrada
- a evidencia cobre o comportamento que mudou

## Sinais de rejeicao

Devolva a entrega quando:

- houver componente ou arquivo grande demais sem quebra aceitavel
- a mudanca duplicar contrato que ja existe em shared/store/component
- a mudanca criar um **fluxo paralelo** para uma capacidade que o sistema ja tem (segundo caminho de impressao, de fila, de WebSocket, de notificacao, de cliente HTTP, de tema, de traducao...) em vez de estender o existente
- faltar o bloco `REUSE_CHECK:` na issue, ou a busca registrada nao cobrir o `ui-common` e o modulo equivalente da API
- a issue pedir para usar a estrutura existente e a entrega nao usar
- a mudanca tornar o codigo mais centralizado, dificil de reaproveitar ou dificil de testar
- qualquer cor literal (hex/rgb/rgba/hsl/nome) em codigo de frontend, inclusive fallback, overlay e props de cor
- texto de UI hardcoded ou chave tecnica crua exibida ao usuario
- testes novos/alterados na entrega falhando ou sem evidencia de execucao
