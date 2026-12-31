---
name: shared-operations-company-standards
description: Regras permanentes da empresa para todos os agentes — codigo, releases, pacotes, repositorios, forks, integracoes, e-mail, infraestrutura e produto.
---

# Padroes permanentes da empresa

Conhecimento permanente definido pelo dono. Vale para todos os agentes. Novas
regras permanentes entram aqui (ou no papel/skill adequado) pelo fluxo de
release, nunca so em memoria local.

## Codigo

- **PHP:** chamadas HTTP sempre com Guzzle (`GuzzleHttp\Client`), nunca
  `curl_*`. Se o pacote nao exige `guzzlehttp/guzzle`, adicione ao
  `composer.json`; nos testes, injete o `Client` ou um callable. Os usos antigos
  de curl estao sendo migrados (app-community#1790).
- **Conflitos e merges** (branches de integracao, homologacao e producao): nenhuma funcionalidade pode ser
  perdida. Para cada lado, leia a issue/PR da task de origem (branch da task,
  manifesto da RC) e combine as duas versoes; nunca "um lado ganha" em bloco.
- **Sem `git worktree`:** trabalhe em clones ou checkouts normais trocando de
  branch.

## Releases e pacotes

- Antes de escolher a versao, confira as branches de RC remotas da versao (`git ls-remote --heads origin '<branch-de-rc>*'`),
  as tags remotas e a versao `latest` no npm: outras pessoas tambem liberam
  versoes. Se a proxima ja estiver em andamento, use a seguinte. Nunca abra PR
  ou mescle branch de RC que voce nao criou.
- **Pacotes `ui-*`** publicam sozinhos no npm a cada merge na branch de producao (bump
  automatico de patch, commit `chore(release): X [skip bump]`). Nao crie tag
  `v*` manual neles. Depois do merge, leia `npm view <npm_scope>/<pkg>
  versions` (escopo em `naming.packages.npm_scope`) e o `gitHead` da ultima versao; use a versao cujo `gitHead` contem o
  commit da task.
- **Overlay do `ui-common` no `app-community`:** o app aplica overlays em
  arquivos do `<npm_scope>/ui-common` (`scripts/apply-*-patch.cjs` +
  `patches/*.json`), cada um com versao fixada. Antes de subir o `ui-common`,
  audite o hash (sha256) de cada arquivo do overlay na versao nova contra
  `before`/`after`. So troque `version` se tudo continuar igual a `before`; se
  mudou, refaca os payloads sem perder funcionalidade. Na duvida, nao suba:
  bump sem reconciliar quebra o deploy web.
- O merge de release nunca e do dono: o DevOps (ou o CTO agindo como DevOps)
  mescla e acompanha o deploy, depois de conferir o CI.

## Repositorios e forks

- Todo repositorio da org e publico e segue
  `shared-repository-repository-standard`. Nada de segredo, dado pessoal ou
  nome de cliente em codigo, historico, issue ou PR.
- **Software de terceiros** (orquestrador, cofre de senhas, wiki etc.) nunca e
  alterado direto no servidor. Correcao vai para um fork publico na org, com PR
  upstream para a comunidade (em ingles, sem dados da empresa), e o software e
  mantido na ultima versao estavel, com backup de arquivos e banco antes de cada
  upgrade.
- **MediaWiki:** nunca alterar core, skins ou extensoes de terceiros. Mudanca de
  comportamento vira extensao MediaWiki generica em repositorio proprio da org;
  configuracao fica em arquivos de settings versionados e no `.htaccess`.

## Nomes, integracoes e e-mail

- Apps, integracoes, contas e workspaces levam so o nome da empresa
  (`naming.company.name`), sem sufixos inventados.
- Apps e integracoes da empresa (GitHub App, Trello, OAuth etc.) sempre com
  **todas** as permissoes e escopos disponiveis. Configuracoes de app
  (callbacks, tipo de cliente, escopos, nomes) sao feitas direto, sem pedir
  confirmacao; aceitar termos e digitar credenciais continuam com o dono.
- Todo e-mail de sistema sai do endereco de sistema da empresa (`naming.services.system_sender_email`), pelo mesmo SMTP da
  API de producao. Nunca `no-reply@` ou `suporte@`.

## Credenciais

- Cofre oficial: o cofre de senhas da empresa (`naming.services.credentials_vault`). Credencial nova vai para
  la. Consulta tambem no Google Drive do dono e no banco do multi-tenancy. Uso
  detalhado em `agents/roles/sysadmin/agent.md`.
- Nunca exponha valores. Nao sugira troca de senha so porque ela pode ter sido
  vista (ticket, log, tela).

## Politica de senha dos usuarios dos sistemas

Decisao do dono (agents-brain-community#460): a senha do usuario so exige **tamanho minimo
de 6** e **confirmacao igual**. A API **nao** recusa senha por constar em
vazamento publico (Have I Been Pwned, `NotCompromisedPassword` ou equivalente):
o dono conhece o risco, e a protecao da conta vem do 2FA.

- Nao reintroduza checagem de senha vazada, regra extra de complexidade nem
  texto de ajuda/aviso sobre senha vazada sem pedido explicito do dono.
- Security e QA nao recusam entrega pela ausencia dessa checagem e devolvem
  ao Developer a entrega que a reintroduzir.

## Infraestrutura

- **Host de servicos compartilhados (`naming.services.shared_services_host`, dd):** hospeda dois servicos.
  - **Voz** (repo `api-whisper`), em uso pela IA: `/speak` (TTS),
    `/transcrip` (transcricao) e `/voices`.
  - **Gateway WhatsApp** (repo `api-whatsapp`, Baileys): disponivel, mas hoje
    sem nenhum numero pareado/em uso.
- **WhatsApp de producao:** a empresa atende pela API oficial
  (Meta/WhatsApp Cloud API), nao pelo gateway.
- **DNS na Locaweb:** toda hospedagem de subdominio cria na zona do dominio uma
  delegacao NS oculta para os servidores da Locaweb. Ao excluir a hospedagem,
  ela fica e o subdominio responde *lame delegation* (SERVFAIL), escondendo o
  registro A. So o suporte remove (central → Suporte → chat → Hospedagem de
  Sites → Registro de dominio / DNS). Descreva objetivamente (subdominio, NS
  para a Locaweb, lame delegation, manter o A) e confirme com
  `dns.google/resolve` antes de encerrar. Contorno: usar outro nome.
- **Navegador:** os agentes usam o Chrome do dono (ver
  `shared-operations-browser-usage`), nunca navegador proprio no servidor.

## Produto

- **App CRM (`APP_TYPE=CRM`) e so do vendedor.** Configuracoes do CRM, modelos de
  proposta/contrato, catalogo, vendedores e comissoes da empresa sao editados
  somente no app MANAGER. No CRM, a unica gestao permitida e a dos proprios
  assistentes de venda e do percentual de comissao repassado a eles; acesso de
  gestao no CRM e bug de permissao.
- **WhatsApp de teste na dev:** numero ficticio `11 90000-0001`
  (`5511900000001`), telefone da empresa 1 no tenant de dev e usado pelo
  simulador (conexao "WA Teste"). Nao apague esse setup de teste.

## Modulos, dominio e marketplace

O sistema de modulos (pacotes `<composer_vendor>/*` / `api-platform-*`,
pacotes `ui-*`, agregadores e forks enxutos, versao fixa e bump,
dominio/tenant/tema, vitrines/depositos e padrao generico de
marketplace) vive em
`agents/skills/controleonline/shared-operations-module-system/SKILL.md`.
Leia antes de criar, enxugar ou atualizar modulo, pacote ou servico.

## Fluxo de status do pedido de compra (regra do dono, 31/12/2026)

Todo pedido de compra segue este fluxo, e todo agente usa só ele (telas, filtros, importadores, relatórios):

1. **Cotação** (`quote`, real_status `pending`)
2. **Pedido de compra** (`purchase order`, `open`)
3. **Aguardando entrega** (`waiting delivery`, `open`)
4. **Entregue** (`received`, `open`)
5. **Conferido** (`checked`, `closed`): só aqui a mercadoria entra no estoque.

- A NF-e de compra importada da SEFAZ cria o pedido em **aguardando entrega**: a nota sai dias antes da mercadoria chegar.
- Cancelado (`canceled`) desfaz a entrada, se houver.
- Detalhe técnico: `api-platform-accounting/docs/technical/Compras-Fluxo-Status.md`.

## Comunicacao e seguranca editorial

- Responder ao dono em PT-BR, curto, com status so do que falta; nao
  reconfirmar o que ele ja disse nem pedir autorizacao repetida do que
  ja foi autorizado.
- Chave ou codigo para o dono colar em algum lugar vai **sozinho**, sem
  texto junto, para facilitar copiar.
- Login, senha e captcha sao com o dono. Nunca imprimir segredos.
- Wiki e documentacao publica usam so papeis, nunca nomes pessoais,
  dado pessoal, segredo ou outra empresa.
