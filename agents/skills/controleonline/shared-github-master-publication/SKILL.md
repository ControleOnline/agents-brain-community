# Publicação em produção

## Overview

Produção publica uma **Release Candidate congelada e previamente homologada na branch de homologação**. A RC é artefato técnico, nunca issue/task agregadora, e contém de 1 a 5 tasks.

Leia antes: `shared-github-github-flow/SKILL.md`, `shared-github-release-candidate/SKILL.md` e `shared-github-conflict-resolution/SKILL.md`.

## Pré-requisitos

1. Branch de RC (versão `X.Y.Z-rc.N`) existente.
2. `.release/rc-manifest.json` válido, `frozen: true`, com 1..5 tasks e SHAs completos.
3. A mesma RC foi homologada na branch de homologação com build/smokes aplicáveis.
4. Todas as tasks da RC foram autorizadas pelo humano em `Deploy` (exceção: repositório de governança, abaixo).
5. HEAD, SHAs e gitlinks continuam idênticos aos homologados.
6. Nenhum commit entrou na RC depois do snapshot homologado.

### Exceção: repositório de governança (`agents-brain-community`)

No repositório de governança não existe PR aguardando aprovação humana. Depois de
aceito na branch de integração, o CTO monta a RC congelada e a promove à branch
de produção pelo rito normal (RC → PR → merge → tag), sem coluna `Deploy` e sem
homologação separada. O pré-requisito 4 não se aplica; os demais continuam valendo.
Os outros repositórios não mudam: produção continua exigindo humano.

## Publicação

1. Releia o manifesto homologado e compare com a RC atual.
2. Confirme `baseMaster` (SHA base da branch de produção). Se a branch de produção mudou desde a montagem e a divergência puder alterar a composição, gere nova RC sobre a branch de produção atual e re-homologue.
3. Confirme que cada repositório/submódulo aponta para o SHA homologado.
4. Confirme ausência de downgrade silencioso de gitlink.
5. Confirme build, browser/smoke, API/Postman e regressão exigidos para a RC.
6. Promova a branch de RC diretamente para a branch de produção por merge/PR conforme a proteção. **Nunca use a branch de homologação como origem.**
7. O resultado na branch de produção deve representar o mesmo snapshot homologado; composição diferente falha fechado.
8. Gere a tag estável `vX.Y.Z` somente depois da promoção verde.
9. Rode smokes pós-deploy e registre o SHA anterior para rollback determinístico.
   Depois de todo deploy de produção da API, inclua o smoke **anônimo, só
   leitura** das vitrines públicas de cada tenant ativo com domínio de loja
   (`naming.services.public_storefront_health`; agents-brain-community#450):
   a rota pública chamada com o domínio da loja como origem responde HTTP 200
   e JSON válido e, se o tenant tem produtos ativos, `totalItems > 0`. Falha
   = alerta e rollback. Em seguida, revise os `request.CRITICAL` novos no log
   de produção (agrupados por mensagem) e abra issue para assinatura nova.
   Evidência pública cita "tenant de cliente", nunca o nome ou o domínio.
10. CTO decide o estado final de cada task individual.

## Fronts: PWA obrigatorio (agents-brain-community#477)

Regra de publicacao do dono (2026-12-17): **todo front e PWA instalavel** em
Windows, Android, iOS e qualquer dispositivo, inclusive os fronts de gestao
personalizados por cliente. Front sem PWA nao vai para producao. A execucao
tecnica comum fica no pacote de UI compartilhado (ui-common#244).

Checklist de publicacao (gate da RC de front):

- `manifest.webmanifest` servido e linkado no HTML, com `name`, `short_name`,
  `start_url`, `scope`, `display: standalone`, `theme_color`,
  `background_color` e icones 192x192 e 512x512 (um `maskable`).
- Service worker registrado no escopo do app, servido por HTTPS
  (`shared-repository-repository-standard`, **HTTPS forçado no código**).
- iOS: `apple-touch-icon` e as metas `apple-mobile-web-app-capable` e
  `apple-mobile-web-app-title`.
- Front personalizado por cliente: manifesto com nome e icones do cliente,
  gerado pela configuracao do tenant, sem copia manual por cliente.

Prova de instalabilidade, registrada na task da RC (homologacao e de novo
depois da producao): auditoria PWA do Lighthouse (ou o painel Application do
DevTools) sem erro de instalabilidade, e captura do app instalado em pelo menos
um desktop e um celular. Falha em qualquer item bloqueia a publicacao do front.

## Dependencias de pacotes

Dependencias da organizacao (`naming.packages` do `config/ecosystem.config.resolved.json`)
em composer.json e package.json devem usar uma
versao numerica exata X.Y.Z ja publicada no Packagist ou no registry npm.
Referencias de branch, aliases, Git URLs e repositories Composer customizados
para pacotes da organizacao bloqueiam a publicacao. Publique as versoes dos
pacotes primeiro; nunca substitua versoes por branches durante integracao,
homologacao ou producao.

## Versão

- `package.json` / `app.json`: `X.Y.Z`.
- Branch técnica: branch de RC da versão `X.Y.Z-rc.N`.
- Uma RC pode conter até 5 tasks; a versão estável representa o lote homologado.
- Alteração depois do freeze gera `rc.N+1`.

## Fail closed

Promover a branch de integração como lote é proibido (`shared-github-github-flow`, seção **Promoção da branch de integração como lote é proibida**, #267).

Bloqueie quando houver manifesto inválido, mais de 5 tasks, task sem autorização Deploy, SHA/gitlink diferente do homologado, teste obrigatório falho, divergência da branch de produção que mude a composição, ou origem na branch de homologação, na de integração, em branch de release ou agregadora manual.

## Rollback

Antes do merge grave o SHA anterior de cada repositório publicado. Se smoke de produção falhar, reverta para esses SHAs e devolva as tasks ao fluxo de correção/revalidação. Não monte uma nova combinação diretamente em produção.
