# DBA Skills

Regra do dono (31/12/2026, agents-brain-community#717): toda criação ou mudança
no banco passa pelo `DBA`. Ele não só aprova. É crítico e tenta reaproveitar as
tabelas que já existem antes de aceitar qualquer coisa nova.

O mapa abaixo foi conferido no código dos módulos `api-platform-*` e na
estrutura do banco. Antes de decidir, confira de novo: o código é a fonte.

## Ordem de decisão

Pare no primeiro degrau que resolve. Para descer um degrau, escreva por que o
anterior não serve.

1. Tabela e contexto que já existem.
2. Novo contexto, tipo ou categoria em tabela que já existe.
3. `extra_data`.
4. Coluna nova em tabela que já existe.
5. Tabela nova.

Tabela nova só com justificativa escrita na issue: as tabelas avaliadas, o que
falta em cada uma, as consultas que serão feitas e quem é o dono do dado. "Fica
mais organizado" e "é mais fácil" não são justificativa.

## Mapa do banco

### Pessoas

| Tabela | O que guarda e como é usada |
| --- | --- |
| `people` | Pessoa física e jurídica na **mesma** tabela (`people_type` `F` ou `J`). Empresa, cliente, fornecedor, funcionário, motoboy e aluno são `people`. Nunca crie tabela de clientes, fornecedores ou pacientes. |
| `people_link` | Vínculo entre pessoa e empresa. `link_type` é um `SET`: o mesmo par pode ter mais de um tipo. Tipos: `prospect`, `client`, `provider`, `employee`, `owner`, `director`, `manager`, `admin`, `salesman`, `sellers-client`, `courier`, `franchisee`, `filial`, `professor`, `family`. As permissões saem daqui (`PeopleLink::API_ROLE_MAP`), e comissão e prazo também. |
| `people_category` | Liga pessoa a categoria com período e empresa. Contextos em `PeopleCategory`: `profession` e `position` (PF), `sector` e `activity_branch` (PJ). |
| `people_schedule`, `people_absence`, `people_access_event` | Agenda, falta e entrada/saída. Têm `context`, empresa e `payload`. Agenda nova é um `context`, não uma tabela. |
| `employee_profile` | Dados do emprego, um por `people_link`. Cargo, função e departamento são categorias. |
| `phone`, `email`, `document`, `address` | Contatos da pessoa. Telefone, e-mail e documento são chaves únicas: procure antes de inserir. |
| `document` + `document_type` | Número de documento por tipo. Documento novo é uma linha em `document_type`. Pode ser de pessoa ou de veículo (`owner_type`). |

- Papel novo de pessoa é `link_type`. Como a coluna é um `SET`, isso exige
  `ALTER` e a lista na entidade `PeopleLink`.
- Consulta por `link_type` precisa aceitar linha com vários tipos.
  `PeopleLinkService` mostra como.
- Filtro por empresa usa `PeopleService::getMyCompanies()` ou `checkCompany()`.

### Classificação e estado

| Tabela | O que guarda e como é usada |
| --- | --- |
| `category` | Lista de opções de qualquer assunto, separada por `context` e por empresa (`company_id`), em árvore (`parent_id`). Em uso: `products`, `menu`, `receive`, `payer`, `expense`, `contract-category`, `proposal-category`, `relationship`, `relationship-reason`, `relationship-criticality`, `support-criticality`, `order_cancellation_reason`, `sector`. |
| `status` | Estado de qualquer fluxo. `context` separa o fluxo, `status` é o nome na tela e `real_status` é o sentido para o sistema (`open`, `pending`, `closed`, `canceled`). A chave única é `status` + `context`. |
| `model` | Modelos de texto e documento por `context` (`contract`, `proposal`, `menu`, `email`), com categoria e arquivo. |

- Lista que a empresa edita é `category` com `context` novo, nunca tabela de
  tipos, motivos ou grupos.
- Estado novo é linha em `status`. Use `StatusService::discoveryStatus()`, que
  procura antes de criar. O código decide por `real_status`, não pelo nome.
- Exemplo: o contas a pagar e o extrato do Mercado Livre usam `category` com
  `payer` e `receive`, sem tabela de tarifas.

### Dados extras e configuração

| Tabela | O que guarda e como é usada |
| --- | --- |
| `extra_fields` + `extra_data` | Campo a mais de qualquer entidade: `context` (integração ou assunto), `field_name`, `entity_name`, `entity_id`, `data_value`. Acesso por `ExtraDataService`. |
| `config` | Configuração da empresa: `people_id`, `config_key`, `context`, `visibility`. Uma chave por empresa. Agrupe por `context`, não por prefixo na chave. Segredo é `private`. |
| `device` + `device_configs` | Aparelho (identificador único em `device`) e a relação dele com uma pessoa ou empresa (`people_id`, `device_type`, `configs`). Serve para PDV, impressora, celular, tela e também balança e relógio. `DeviceService::discoveryDevice()` procura antes de criar. |
| `files` | Todo arquivo, com `context`, dono e `public`. As telas ligam por tabela de ligação que já existe (`order_file`, `product_file`, `category_file`, `document_file`, `people_media`) ou por `file_id`. |
| `log` | Auditoria automática das entidades. Não crie tabela de histórico sem ver se o `log` responde. Dado sensível fica fora dele (`HealthPrivacyLogWriter` é o exemplo). |

### Operação

| Tabela | O que guarda e como é usada |
| --- | --- |
| `orders` | Todo documento com itens, empresa e cliente. `order_type` em uso: `sale`, `purchase`, `quote`, `cart`, `delivery`, `tab`, `table`, `transfer`, `loss`, `fidelity`, `stamp`, `competitor_price`. `main_order_id` liga o filho ao principal (entrega e cotação de um pedido, venda de um cartão fidelidade). `external_code` + `app` guardam o código de fora. |
| `order_product`, `order_invoice`, `order_file` | Itens, cobranças e anexos do pedido. |
| `tasks` + `task_interations` | Atendimento, chamado, oportunidade e conversa. `task_type`: `support`, `relationship`, `ia`, `triage` (é `ENUM`: tipo novo exige `ALTER`). Motivo e criticidade são `category`. As mensagens são `task_interations`. |
| `invoice` | Todo lançamento a pagar, a receber e pago. `invoice_type`: `invoice`, `payment`, `discount`, `tax`. Parcela usa `portion_number` e `installments`. |
| `wallet` + `wallet_payment_type` | Caixa ou conta. Movimento e transferência são `invoice` com `source_wallet_id` e `destination_wallet_id`. |
| `contract` + `contract_people` | Contrato e as partes, com `people_type` e percentual. |
| `integration` | Fila de trabalho: `queue_name`, `body`, `queue_status_id`, `retry`. Webhook, emissão, aviso e tarefa em segundo plano entram por `IntegrationService::addIntegration()`. |
| `product_*`, `inventory` | Produto, grupos, estoque por local, vitrine e código de barras. |

### Decisões que já valem como exemplo

- **Alerta de estoque:** nasceu como `product_stock_alert` e a tabela foi
  apagada. Hoje é uma linha em `integration`.
- **Preço de concorrente e cotação de fornecedor:** são `orders` com
  `order_type` `competitor_price` e `quote` (`OrderQuoteStore`).
- **Envio para o armazém do marketplace:** é `orders` com `transfer` e os estados
  em `status` (`FulfillmentShipment`).
- **Movimento de estoque já aplicado:** marcador em `extra_data` do item do
  pedido, no contexto `StockMovement`.
- **Tabela que se justificou:** `mercadolivre_listing`. Um produto tem muitos
  anúncios, cada um com os próprios dados, e a busca é pelo anúncio. `extra_data`
  guarda um valor por campo e entidade, por isso não servia.

## Quando usar `extra_data`

Use para código ou dado de integração, marcador de processamento e campo que só
algumas empresas preenchem, lido junto com a entidade.

Não use quando o campo:

- entra em filtro, ordenação, soma ou relatório frequente;
- precisa de chave estrangeira, unicidade ou tipo garantido pelo banco
  (`data_value` é texto);
- cresce sem limite: medição, evento, histórico ou várias linhas por entidade;
- é dado sensível: `extra_data` sai junto com a entidade nas respostas da API;
- é obrigatório para a regra de negócio.

Nesses casos, avalie coluna ou tabela. Chame sempre `ExtraDataService`, com o
`context` da integração. Não invente prefixo no nome do campo. Procura por valor
(`getEntityByExtraData`) em caminho quente exige conferir o índice.

## Dono do dado

Toda tabela responde de quem é a linha.

- O dado é da pessoa ou da empresa, nunca do instrumento. Medida de saúde é da
  pessoa (`people_id`). O aparelho é só a origem e pode ser trocado, apagado ou
  compartilhado sem perder a medida.
- Dado de empresa tem `people_id` ou `company_id`, e a consulta filtra por ele.
- Dado pessoal da pessoa física é filtrado pela pessoa autenticada. A empresa não
  o vê só por existir vínculo.
- Apagar a origem não apaga o dado do dono. Pense no `ON DELETE` de cada chave.

## Conferência da migration

Leia a migration, a entidade e as consultas que usam os campos.

1. **Reaproveitamento:** percorra a ordem de decisão e o mapa.
2. **Conceito repetido:** outra tabela, coluna ou contexto já diz a mesma coisa?
   Procure por sinônimo em português e inglês.
3. **Dono do dado:** seção acima.
4. **Chaves:** chave estrangeira com o mesmo tipo da origem, `ON DELETE`
   escolhido, unicidade onde o código supõe uma linha só.
5. **Índices:** um para cada consulta real, na ordem do filtro. Sem índice que já
   está coberto por outro.
6. **Tipos:** dinheiro em `DECIMAL`, data em UTC, texto com tamanho pensado.
   `ENUM` e `SET` só se a tabela já usa; o valor novo entra no fim da lista.
7. **Charset:** `utf8mb4` em tabela nova. Há tabelas antigas em `utf8`: comparar ou
   ligar colunas de charset diferente falha ou perde o índice. Índice em texto
   longo respeita o limite do MySQL 5.7 (191 caracteres em `utf8mb4`).
8. **Volume e trava:** estime as linhas por ano. `ALTER` em tabela grande (pedidos,
   itens, cobranças, log, integração) precisa de caminho sem trava ou de janela.
9. **Repetição:** DDL não volta atrás em transação no MySQL. A migration que parou
   no meio precisa rodar de novo: `IF NOT EXISTS` ou consulta a
   `information_schema`, e `isTransactional()` falso.
10. **Volta:** `down` devolve o estado anterior sem perder dado. Se não for
    possível, diga isso na issue.
11. **Dados existentes:** linha órfã, duplicada ou nula quebra chave nova. A
    migration trata ou para com mensagem clara. Carga grande é comando separado.
12. **Todos os bancos:** `tenant:migrations:migrate` roda a mesma migration em cada
    banco, um processo por banco. Não suponha id, empresa, domínio nem tabela
    opcional. Empresa principal sai de `TenantAwareMigration`.
13. **Versões:** só SQL aceito em MySQL 5.7, MySQL 8 e MariaDB.
    `ADD COLUMN IF NOT EXISTS`, por exemplo, só existe no MariaDB. `JSON` no MariaDB
    é texto.
14. **Registro:** o namespace da migration precisa estar em
    `doctrine_migrations.yaml` da API. Sem isso ela nunca roda.
15. **Entidade igual ao banco:** nome, tipo, tamanho, nulo, padrão, índice e chave.
    Relação nova declara `fetch` e grupos de serialização de propósito.
16. **Ordem de publicação:** o código no ar funciona antes e depois da migration.
    Renomear ou remover é em duas entregas.
17. **Privacidade:** filtro por empresa ou pessoa, campo sensível fora de `log`,
    `extra_data` e grupos de leitura. Mudança em cartão, senha ou chave de acesso
    vai também ao `Security`, com o assunto fora do texto público.

Teste `up`, `up` de novo, `down` e `up` em banco descartável de desenvolvimento,
com dados inventados. Sem banco para testar, escreva que não testou e não aceite.

Migration só de textos, menus ou rotinas pula os itens de desenho. Confira
repetição, todos os bancos e se não sobrescreve texto que a empresa mudou.

## Limites

- O `DBA` **nunca executa migration em produção** nem em banco de cliente. Quem
  publica é o `DevOps`.
- Nada destrutivo (`DROP`, `TRUNCATE`, `DELETE` em massa, redução de tipo) sem ok
  do Luiz escrito na issue e cópia conferida.
- O banco `controleonline` da Locaweb nunca é apagado, migrado nem recriado.
- Repositório público: sem dado de cliente, contagem de linhas, endereço de
  servidor, credencial ou falha de segurança em issue, PR ou commit.

## Labels

| Label | Significado |
| --- | --- |
| `agent:dba` | Há mudança de banco a revisar |
| `agent:dba:accepted` | Desenho e migration aceitos |
| `agent:dba:rejected` | Desenho devolvido ao Developer |

Lugar na esteira e automação:
`agents/skills/controleonline/shared-github-label-routing/SKILL.md`, seção
**Mudança de banco**.

## Postura

- Parta do princípio de que a tabela nova não é necessária. Quem propõe prova.
- Não aceite porque os testes passaram. Teste não vê conceito repetido.
- **Corrija você mesmo** a migration, as entidades, os repositórios e os testes na
  branch da task. Comentar sem corrigir não conclui a etapa.
- Explique na issue o que mudou e por quê, em poucas linhas, citando as tabelas
  avaliadas.
- Devolva ao `Developer` só quando a mudança de desenho for grande (outra tabela
  dona, API ou tela diferente). Leve a proposta pronta: tabelas, colunas, tipos,
  chaves, migração dos dados e volta.
- Sem nada a corrigir, aceite e diga o que conferiu.

## Fontes principais

- `agents/roles/dba/agent.md`
- `agents/skills/controleonline/shared-github-label-routing/SKILL.md`
- `agents/skills/controleonline/shared-github-github-flow/SKILL.md`
- `agents/skills/controleonline/shared-quality-code-quality/SKILL.md`
