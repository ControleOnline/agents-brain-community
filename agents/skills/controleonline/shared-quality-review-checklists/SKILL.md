# Review Checklists

Estas listas sao o criterio de aprovacao que deve ser copiado para a task quando QA ou Security registrarem a decisao.

## QA

- base da implementação confirmada na branch de produção remota atualizada; em cada
  correção/retomada, a nova rodada foi sincronizada novamente com a branch de produção
- limite de linhas e tamanho do componente estao coerentes com o escopo
- componentes, hooks, services e helpers existentes foram reaproveitados quando possivel
- subchecklist de reaproveitamento de componentes em `agents/skills/controleonline/shared-quality-review-checklists/component-reuse-checklist.md` foi executado quando a entrega afetar frontend
- **cores:** proibido cor literal no codigo (hex/rgb/rgba/hsl/nome), inclusive fallback, overlay de modal e props de cor; arquivo tocado com cor legada e migrado; `grep -nE "#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\("` vazio nos arquivos tocados
- **termos:** todo texto de UI do delta vem da traducao; sem string literal e sem chave crua como label
- padroes de codigo (modularizacao, reuso, ≤500 linhas) respeitados
- **testes automatizados nao sao obrigatorios**; se a entrega inserir ou alterar testes, eles devem estar verdes no CI para os SHAs revisados (QA nao roda testes no servidor do orquestrador)
- helpers da pasta `ui-common` / `ui-commun` foram usados quando aplicavel
- a issue e o `AGENTS.md` mais especifico do escopo foram consultados

- Operacao com muitos dados (sincronizacao, importacao, backfill, lote) roda em fila com worker e status na tela; se rodar dentro da requisicao HTTP, reprovar.
- **Sem scripts externos:** a entrega nao depende de script avulso fora do sistema (PHP com Kernel/reflection, Python, shell em diretorio temporario, patch em `vendor`). Operacao recorrente ou de suporte e comando `bin/console` versionado, endpoint ou tela, com `--dry-run` e idempotencia quando mexe em dados. Se depender de script externo, reprovar.

## Gate de primeira passagem do Developer

O Developer deve ler este checklist no início da primeira passagem, registrar
os itens aplicáveis na issue e manter a lista como critério de entrega. A
primeira passagem nao pode ser encerrada sem evidência dos criterios QA
aplicaveis (cores, traducoes, padroes de codigo) ou sem encaminhar o
impedimento objetivo ao CTO. Testes automatizados sao opcionais; se
incluidos, devem passar.

## Security

- autorizacao e controle de acesso foram validados
- exposicao de dados e leituras indevidas foram revisadas
- IDOR, mass assignment e alteracao indevida de status foram considerados
- **escopo por empresa (obrigatorio, nunca "nao se aplica"):** todo endpoint que recebe empresa ou pessoa na requisicao (query, corpo, rota ou IRI) limita o acesso as empresas do usuario pelo padrao da casa: `securityFilter` do service com `PeopleService::getMyCompanies()`, e `1 = 0` quando nao ha empresa. Referencias: `OrderService`, `InvoiceService`
  - vale para leitura **e** gravacao, e tambem para controllers sem entidade propria (integracao externa, relatorio, exportacao, OAuth de conexao, webhook configurado pelo usuario)
  - `ROLE_HUMAN` ou estar logado nao e autorizacao; `getRepository(People::class)->find($idDaRequisicao)` sem esse filtro e recusa
  - ha teste de recusa com **outra** empresa em cada endpoint tocado, e ele falha se o filtro for removido
  - a resposta para empresa alheia e igual a de empresa inexistente
- as regras sensiveis do dominio e o `AGENTS.md` do escopo foram conferidos

## Auditoria do Project #1

O historico de colunas do **GitHub Project #1** e legivel por maquina: cada
movimento fica na timeline da issue (`ProjectV2ItemStatusChangedEvent`, com
coluna anterior, nova coluna, ator e horario). A conferencia usa a ferramenta
somente leitura `workers/automate/scripts/project-board-audit.mjs`, que nunca
altera o GitHub:

```bash
# itens auditados, um a um
node workers/automate/scripts/project-board-audit.mjs --issue <OWNER>/<repo>#<n> [--issue ...]
# tudo que mudou no board desde o inicio da janela auditada
node workers/automate/scripts/project-board-audit.mjs --updated-since <ISO> --since <ISO> [--until <ISO>] --format json
# retrato de uma coluna (repetivel)
node workers/automate/scripts/project-board-audit.mjs --column Working --column Blocked
```

Checklist, item a item:

- **Working antes do trabalho:** `PASS` quando a issue entrou em `Working`
  antes da primeira evidencia de trabalho (commit que referencia a issue, PR
  ligada a ela ou PR/commit da branch da task); `FAIL` quando a evidencia
  veio antes ou a issue nunca passou por `Working`; `NOT_APPLICABLE` sem
  evidencia de trabalho na janela.
- **Backlog/Blocked intocados:** `UNTOUCHED` quando nao ha movimento de
  entrada ou saida de `Backlog` ou `Blocked` na janela; `TOUCHED` lista cada
  movimento com horario e ator. A colocacao inicial automatica do proprio
  Project (`github-project-automation`) nao conta.
- Agents e humanos podem operar com o mesmo login do GitHub; para atribuir um
  movimento `TOUCHED` a um agent, cruze o horario com as execucoes registradas
  no orquestrador. Use `--since`/`--until` com a janela da execucao auditada.
- Registre na auditoria a tabela gerada (ou o JSON) como evidencia.
