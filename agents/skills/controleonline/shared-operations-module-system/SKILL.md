---
name: shared-operations-module-system
description: Sistema de modulos da empresa — pacotes PHP e UI, agregadores, forks enxutos, dominio/tenant/tema, vitrines/depositos e regras genericas de marketplace.
---

# Sistema de modulos

Use esta skill ao criar, enxugar, atualizar ou documentar modulo, pacote,
servico, fork ou integracao. Verifique codigo e docs existentes antes de
afirmar estrutura; nao presuma modulo pelo nome da tela.

## Camadas

- **Backend:** cada dominio e um pacote PHP `<composer_vendor>/*` (`naming.packages.composer_vendor`) em repo
  proprio `api-platform-*` (ex.: people, products, integration, mcp).
  O agregador `api-community` compoe os pacotes; regra de negocio mora no
  pacote dono, nao no agregador.
- **Frontend:** cada dominio e um pacote `ui-*` publicado no npm como
  `<npm_scope>/ui-*` (`naming.packages.npm_scope`); o agregador `app-community` compoe os pacotes e
  aplica overlays versionados quando necessario.
- **Servico novo** nasce como fork enxuto do agregador correspondente
  (`api-community` / `app-community`) so com os modulos necessarios:
  login, usuarios, pessoas, MCP e layout compartilhado quando couberem;
  o resto sai. Fork que carrega o agregador inteiro e defeito a enxugar,
  incluindo arquivos de configuracao que listam entidades/rotas herdadas.
- **Fork do community nao e projeto paralelo** (Luiz, 20/12/2026;
  agents-brain-community#564). O fork reaproveita o layout e os modulos do
  upstream, so com os modulos usados:
  - **Front** (fork do `app-community`): usa `ui-login`, `ui-common`,
    `ui-layout`, `ui-default`, o tema e o topo com troca de empresa do
    `app-community`. Proibido kit visual proprio, layout paralelo ou copia de
    componente que ja existe num `ui-*`.
  - **API** (fork do `api-community`): usa `common`, `people`, `users`,
    multi-tenancy e os modulos usados da `api-community`; a empresa e `People`.
    Proibido entidade paralela (outra tabela/entidade de empresa, usuario ou
    pessoa) e shim permanente.
  - **Atualizacao:** o fork acompanha o upstream por grupo de tasks, com prova
    registrada (versao do upstream antes e depois e o que mudou no fork).
  - **Bump automatico (app-community #2258):** o fork do Jagunços
    (`jaguncos/app-community`) recebe TODO release dos demais apps, sem pedido.
    O sync diario precisa de credencial propria com permissao `workflows`
    (secret `SYNC_TOKEN` no fork, ou GitHub App instalado no owner
    `jaguncos`); o `GITHUB_TOKEN` nunca basta quando o upstream muda
    `.github/workflows`. Sync falhando = alerta, nao silencio. Versao do
    fork menor que a do upstream por mais de 1 dia e defeito. APK de teste
    nao pode ficar no tablet de cliente depois do release vigente.
  - Referencia de correcao: C3PO (`app-monitor`/`api-monitor`). Fork que ja
    divergiu vira task de alinhamento, nao excecao permanente.
- **Pacote novo** segue a mesma estrutura dos existentes e
  `shared-repository-repository-standard`: repo publico, wiki em submodulo
  `docs/wiki`, `AGENTS.md`, README, FUNDING, scrutinizer, LICENSE.
  Pode-se criar pacote novo (backend ou UI) em vez de inchar um existente
  quando o dominio e outro.

## Versoes e bump

- Pacotes PHP `<composer_vendor>/*` tem **versao fixa** no `composer.json`
  do `api-community`. Depois da tag do pacote, faca o bump no
  `api-community` e libere o agregador pelo fluxo de release; o deploy
  roda pelo workflow. Tag de pacote sem bump nao entrega nada.
- Pacotes `ui-*` publicam sozinhos no npm ao mesclar na branch de producao
  (ver `shared-operations-company-standards`); nao crie tag manual.
- Ao atualizar o `ui-common` no `app-community`, atualize tambem
  `patches/bottom-navigation.json` e os demais overlays
  (`patches/*.json` + `scripts/apply-*-patch.cjs`), auditando hash
  `before`/`after` de cada arquivo antes de trocar a versao fixada.

## Dominio, tenant e tema

- Mesmo aplicativo e mesmo front-end; o **dominio** muda o comportamento.
- Host de administracao e so para super admins do sistema como um todo.
- Host de clientes menores atende quem nao tem tenant separado.
- Tenant separado tem banco separado, conecta na mesma API e a API
  direciona para esse tenant; tema e cores sao vinculados ao dominio.
- Ao investigar problema, registre dominio, tenant e tipo de app antes de
  concluir; comportamento diferente por dominio nao e bug por si so.
- Wiki e documentacao usam so papeis, nunca nomes pessoais.

## IA e MCP

- A IA da empresa acessa o sistema **so pelo MCP**
  (MCP do produto em `naming.services.product_mcp`: URL e pacote Composer; repo
  `api-platform-mcp`). Nada por dentro do sistema: sem acesso direto a
  banco, arquivos ou servicos internos como atalho de produto.
- Servico novo que a IA precisa consultar expoe isso pelo MCP, com
  usuario proprio de acesso externo quando necessario e credencial no
  cofre oficial.

## Vitrines, depositos e marketplace (padrao generico)

- **Vitrine** e a loja/canal de venda; **deposito** e local de estoque.
  Vitrine se vincula a depositos e a disponibilidade do canal e a soma
  dos depositos vinculados. Saldo e por produto e por local; total nao e
  vendavel por canal.
- Estoque por local vinculado a origem: deposito proprio, fulfillment
  do canal e equivalentes. Cada local declara sua fonte da verdade.
- **Estoque proprio:** fonte da verdade e o ERP; alteracao no ERP
  propaga para todos os canais.
- **Fulfillment do canal:** quem conta e gerencia e o canal; o ERP
  espelha a contagem. Divergencia se resolve com chamado/recontagem no
  canal, nao com ajuste so no ERP.
- **Preparacao para fulfillment** ja baixa do vendavel proprio na
  preparacao, nao so na confirmacao: peca preparada nao vende em outro
  canal, porque nao volta do fulfillment nem pode ser entregue.
- **Planejamento de fulfillment** e no ERP, nao no canal: leia a
  sugestao do canal, aplique teto maximo por produto/local e, como
  padrao, envie cerca de 40% da sugestao, nunca o total automatico —
  o canal distribui parte para centros distantes onde nao vende e a
  peca precisa voltar. Acima disso, so com decisao explicita do dono.
- **Sincronizacao sempre:** anuncio pausado pausa, voltou ao estoque
  reativa, vendido baixa do estoque uma unica vez; erro de sync e
  visivel e reconciliado, nunca silencioso.
- **Preco minimo/maximo:** calculo automatizado a partir do custo
  (nota fiscal ou pedido de compra), somando taxas do canal e impostos,
  para margem conhecida; minimo protege a margem, maximo e teto de
  venda, e os dois sao lidos e configurados no canal. Nao misture
  taxas de canais diferentes no mesmo calculo.
- Regra comercial especifica de produto/canal mora na wiki do modulo
  dono e na issue do tema; esta skill guarda so o padrao generico.
