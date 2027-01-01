---
name: shared-repository-repository-standard
description: Criar, padronizar ou auditar um repositório da organização (inclusive forks) com wiki e issues habilitadas, wiki própria, submódulo docs/wiki, AGENTS.md ponte, README, FUNDING, scrutinizer, LICENSE, .gitignore e workflows no padrão da organização.
---

# Padrão de repositório

## Objetivo

Todo repositório da org (`owner.value` em `config/ecosystem.config.resolved.json`) nasce e permanece no mesmo padrão:
público, open source, com documentação na **wiki do próprio repositório** e
arquivos de projeto compatíveis com os demais.

Nos templates abaixo, `<OWNER>` é `owner.value` e os demais nomes concretos
(empresa, vendor/escopo de pacotes, serviço de qualidade de código, site,
chat e financiamento) vêm do bloco `naming` do `config/ecosystem.config.resolved.json`.
O nome concreto das branches não entra neste texto: cada branch é citada pelo
papel (produção, integração, homologação, task, RC).

Use esta skill sempre que:

- criar um repositório novo na org;
- transformar uma pasta/módulo em repositório próprio;
- encontrar repositório fora do padrão (abra task; não corrija fora da task);
- fazer fork de um projeto para a org (ver "Forks").

Referências boas para copiar estrutura: `api-platform-mcp` (PHP/composer),
`ui-crm` (JS/npm), `api-community` (aplicação PHP com wiki em submódulo).

## Regra de documentação (obrigatória)

- Documentação técnica, funcional e de regras vive **sempre** na wiki do
  próprio repositório: `https://github.com/<OWNER>/<repo>/wiki`.
- A wiki entra no repositório como **submódulo em `docs/wiki`**
  (`https://github.com/<OWNER>/<repo>.wiki.git`, branch padrão da wiki).
- Esta regra substitui a orientação antiga "não usar submódulo `docs/wiki`".
- Não crie páginas de documentação soltas no repositório principal. Exceções:
  `README.md` (apresentação curta) e `AGENTS.md` (ponte).
- Toda mudança de documentação é feita na wiki (commit no `<repo>.wiki.git`) e,
  em seguida, o ponteiro do submódulo `docs/wiki` é atualizado na branch da task.

## Checklist do repositório novo

1. Task de origem existe (branch da task) e cita o repositório a criar.
2. Repositório criado na org (`owner.value`), **público**, branch padrão = branch de produção,
   **wiki e issues habilitadas**, descrição preenchida.
3. Branches de produção, integração e homologação criadas a partir do commit inicial.
4. Wiki inicializada com a página `Home` (o Git da wiki só existe depois da
   primeira página). Home mínima: objetivo, instalação, configuração, links
   para a wiki principal relacionada (`app-community` ou `api-community`).
5. Submódulo `docs/wiki` adicionado (ver comandos abaixo).
6. Arquivos de raiz:
   - `README.md` (template abaixo)
   - `AGENTS.md` ponte (template abaixo)
   - `FUNDING.yml`
   - `.scrutinizer.yml` do tipo do projeto
   - `LICENSE` MIT, titular = nome da empresa (`naming.company.name`)
   - `.gitignore` do tipo do projeto (copiar do repo de referência)
   - `composer.json` (`<composer_vendor>/<nome>`, `license: MIT`) ou
     `package.json` (`@<npm_scope>/<nome>`, `license: MIT`), com vendor e escopo
     de `naming.packages`
   - `.release/` quando o repositório participar do fluxo de RC
7. `.github/workflows/integration-source-gate.yml` copiado do repo de referência
   (a branch de integração só aceita branch de task; as de homologação e produção só aceitam branch de RC `X.Y.Z-rc.N`).
   Pacotes npm: `publish-npm.yml` (OIDC, sem token clássico) como em `ui-crm`.
8. Projeto ativado no Scrutinizer (`<code_quality_base_url><repo>`, base em `naming.services.code_quality_base_url`).
9. Nenhum segredo, `.env` real, chave ou credencial versionado.
10. Projeto web força HTTPS **no código** (seção **HTTPS forçado no código**).
11. Verificação executada e registrada na task (seção "Como verificar").

## HTTPS forçado no código (agents-brain-community#291)

Todo projeto web força HTTPS no próprio repositório, nunca só em configuração
manual do servidor.

- PHP/Apache: `public/.htaccess` versionado com redirect 301 para
  `https://%{HTTP_HOST}%{REQUEST_URI}`, sem host fixo, respeitando
  `X-Forwarded-Proto`/`X-Forwarded-Ssl` para não entrar em loop atrás de proxy,
  e HSTS `max-age=31536000`:

```apache
RewriteEngine On
RewriteCond %{HTTPS} !=on
RewriteCond %{HTTP:X-Forwarded-Proto} !=https
RewriteCond %{HTTP:X-Forwarded-Ssl} !=on
RewriteRule ^ https://%{HTTP_HOST}%{REQUEST_URI} [L,R=301]
Header always set Strict-Transport-Security "max-age=31536000"
```

- Outros stacks: o equivalente no próprio app (middleware ou configuração
  versionada), com as mesmas regras de proxy e HSTS.
- Na revisão, o CTO e o QA conferem que o redirect existe no código; ausência
  reprova a entrega de projeto web.

## Wiki e issues em todo repositório (obrigatório)

Todo repositório ativo da org, inclusive forks, tem **wiki e issues
habilitadas**. O GitHub cria forks com issues desligadas, então habilite
logo após o fork:

```bash
gh repo edit <OWNER>/<repo> --enable-wiki --enable-issues
```

### Todo serviço é fork da base (regra do dono, 31/12/2026)

- **Todo código PHP** é um fork da `api-community`, só com os módulos necessários.
- **Todo código React** é um fork do `app-community`, só com os módulos necessários.
- Não existem scripts PHP/JS avulsos espalhados em servidores. Um serviço novo (receptor de webhook, worker, painel) nasce como fork da base, com deploy pelo workflow do fork.
- **Todos os workers, sem exceção** (webhooks, Messenger, crons, impressão, IA), ficam num único projeto de workers, fork da `api-community`.

### Forks

Um fork na org (para corrigir ou contribuir com um projeto de terceiros)
segue **o padrão completo** desta skill: wiki e issues habilitadas,
`README.md` no template da org, `AGENTS.md` ponte, `FUNDING.yml`,
`.scrutinizer.yml`, `LICENSE`, submódulo `docs/wiki`, workflows e
Scrutinizer ativado. As tasks do fork são abertas no próprio fork.

Para a contribuição upstream ser aceita, o PR para o projeto principal sai
de uma branch criada a partir do projeto principal, só com a mudança
proposta, sem os arquivos de padrão da org. A licença original do projeto
é mantida. O `LICENSE` da org só entra quando o projeto principal não tem
licença ou permite licença própria.

### Auditoria da org

```bash
O=<OWNER>
gh repo list $O --limit 1000 --no-archived --json nameWithOwner,hasWikiEnabled,hasIssuesEnabled \
  -q '.[] | select((.hasWikiEnabled and .hasIssuesEnabled) | not) | .nameWithOwner'
```

Saída esperada: vazia. Habilitar wiki e issues é configuração do
repositório, sem código nem branch. Corrija na hora com o comando acima e
registre os repositórios corrigidos na task em andamento.

Arquivos de padrão faltando (repositórios e forks):

```bash
O=<OWNER>
for r in $(gh repo list $O --limit 1000 --no-archived --json name -q '.[].name'); do
  f=" $(gh api repos/$O/$r/contents --jq '[.[].name]|join(" ")') "
  m=""; for x in README.md AGENTS.md FUNDING.yml .scrutinizer.yml LICENSE .gitmodules; do
    case "$f" in *" $x "*) ;; *) m="$m $x";; esac; done
  [ -n "$m" ] && echo "$r:$m"
done
```

Cada repositório listado ganha (ou atualiza) uma task de padronização,
seguindo o fluxo normal de branch da task.

## Submódulo da wiki

```bash
# depois que a Home existir na wiki
git submodule add -b <branch-da-wiki> https://github.com/<OWNER>/<repo>.wiki.git docs/wiki
git add .gitmodules docs/wiki
git commit -m "docs: wiki como submódulo docs/wiki (#<task>)"
```

`.gitmodules` esperado:

```ini
[submodule "docs/wiki"]
	path = docs/wiki
	url = https://github.com/<OWNER>/<repo>.wiki.git
	branch = <branch-da-wiki>
```

Atualizar a documentação:

```bash
cd docs/wiki && git checkout <branch-da-wiki> && git pull
# editar páginas .md, commit e push na wiki
cd ../.. && git add docs/wiki && git commit -m "docs: atualiza wiki (#<task>)"
```

## Template `AGENTS.md` (ponte)

```markdown
## Ponto de entrada

- A documentação técnica, funcional e de regras deste repositório vive **sempre** na wiki: https://github.com/<OWNER>/<repo>/wiki
- A wiki está versionada aqui como submódulo em `docs/wiki`. Toda documentação nova ou alterada vai para a wiki (nunca para arquivos soltos neste repositório).
- Regras transversais de qualidade: https://github.com/<OWNER>/agents-brain-community/blob/<producao>/agents/skills/controleonline/shared-quality-code-quality/SKILL.md
- Padrão de repositório: https://github.com/<OWNER>/agents-brain-community/blob/<producao>/agents/skills/controleonline/shared-repository-repository-standard/SKILL.md
- Quando houver detalhe específico de implementação, prefira comentar no código em inglês perto da regra.
- Este arquivo deve ficar curto e servir apenas como ponte para as fontes oficiais.

## Documentação (navegação humana)

| Categoria | Destino |
| --- | --- |
| Home do módulo | https://github.com/<OWNER>/<repo>/wiki |
| Wiki principal relacionada | https://github.com/<OWNER>/<app-community ou api-community>/wiki |
```

## Template `README.md`

```markdown
[![Scrutinizer Code Quality](<code_quality_base_url><repo>/badges/quality-score.png?b=<producao>)](<code_quality_base_url><repo>/?branch=<producao>)

# <Nome do projeto>

<Uma ou duas frases: o que é e para quem.>

## Escopo

- <principais capacidades>

## Instalacao

[Instalacao na wiki](https://github.com/<OWNER>/<repo>/wiki/Instalacao)

### Contact for Developers

<a href="<DEVELOPER_CHAT_URL>" target="_blank">
  <img src="https://static.whatsapp.net/rsrc.php/yZ/r/JvsnINJ2CZv.svg" />
</a>

### Top contributors

<a href="https://github.com/<OWNER>/<repo>/graphs/contributors" target="_blank">
  <img src="https://contrib.rocks/image?repo=<OWNER>/<repo>" />
</a>

## Links obrigatorios

- [Documentacao para clientes](<HELP_CENTER_URL>)
- [Site institucional](<COMPANY_SITE_URL>)
- [Wiki tecnica](https://github.com/<OWNER>/<repo>/wiki)
```

O README é curto: detalhes vão para a wiki. Placeholders: `<HELP_CENTER_URL>` =
`documentation.help_center_url`; `<COMPANY_SITE_URL>` = `naming.company.site_url`;
`<DEVELOPER_CHAT_URL>` = `naming.company.developer_chat_url`;
`<code_quality_base_url>` = `naming.services.code_quality_base_url`;
`<producao>` = branch de produção do repositório.

## Template `FUNDING.yml`

```yaml
github: [<FUNDING_GITHUB>]
```

`<FUNDING_GITHUB>` = `naming.company.funding_github`.

## Template `.scrutinizer.yml` — PHP/composer

```yaml
checks:
  php: true

build:
  nodes:
    analysis:
      environment:
        php:
          version: "8.3.0"
      dependencies:
        override:
          - composer self-update --2
          - composer install --no-interaction --no-progress --prefer-dist --no-scripts --no-security-blocking
          - composer require --dev --no-interaction --no-progress --no-scripts squizlabs/php_codesniffer:^3.11
      tests:
        override:
          - command: phpdbg -qrr vendor/bin/phpunit --coverage-clover=coverage.xml
            coverage:
              file: coverage.xml
              format: php-clover
          - command: phpcs-run
            use_website_config: true

filter:
  excluded_paths:
    - "tests/*"
    - "var/*"
    - "vendor/*"
    - "public/vendor/*"
```

## Template `.scrutinizer.yml` — JS/npm

```yaml
checks:
  javascript: true

build:
  nodes:
    analysis:
      environment:
        node: v16
      project_setup:
        override: true
      tests:
        override:
          - js-scrutinizer-run
          - command: npm run test:coverage
            coverage:
              file: coverage/clover.xml
              format: clover

filter:
  excluded_paths:
    - "build/*"
    - "coverage/*"
    - "dist/*"
    - "node_modules/*"
```

Exige script `test:coverage` gerando `coverage/clover.xml` (ex.: `c8 --reporter=clover --report-dir coverage npm test`).

Outras linguagens (Python, Java etc.): use `checks: <linguagem>: true` com
`filter.excluded_paths` equivalente e registre a escolha na task.

## Template `LICENSE`

Licença MIT com `Copyright (c) <ano> <nome da empresa>` (`naming.company.name`).

## Como verificar

```bash
R=<repo>
O=<OWNER>
gh repo view $O/$R --json visibility,hasWikiEnabled,hasIssuesEnabled,defaultBranchRef
git ls-remote https://github.com/$O/$R.wiki.git        # wiki com Home
git ls-remote --heads https://github.com/$O/$R.git <producao> <integracao> <homologacao>
git clone --recurse-submodules https://github.com/$O/$R.git && cd $R
grep -A3 'submodule "docs/wiki"' .gitmodules                        # path/url/branch
test -f docs/wiki/Home.md
ls README.md AGENTS.md FUNDING.yml .scrutinizer.yml LICENSE .gitignore
grep -qF '<DEVELOPER_CHAT_URL>' README.md
grep -q "github.com/$O/$R/wiki" README.md AGENTS.md
grep -qF "<code_quality_base_url>$R/badges" README.md
grep -qF 'github: [<FUNDING_GITHUB>]' FUNDING.yml
grep -rqs 'Strict-Transport-Security' public/.htaccess src 2>/dev/null  # projeto web: HTTPS no código
```

Esperado: `PUBLIC`, wiki e issues habilitadas, branches de produção/integração/homologação presentes, todos os
`grep`/`test` com sucesso. Registre a saída como evidência na task.

## Repositórios existentes fora do padrão

Não corrija de passagem, exceto wiki e issues desligadas (ver "Auditoria da org"). Abra (ou atualize) a task de padronização listando o que
falta em cada repositório e siga o fluxo normal de branch da task.
