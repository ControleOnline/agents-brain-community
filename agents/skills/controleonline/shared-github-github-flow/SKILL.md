# GitHub Flow

## Overview

Fonte canônica do fluxo de branches e entrega técnica do ecossistema.

Os nomes concretos das branches variam por repositório e não entram neste texto;
cada branch é citada pelo seu papel: **branch da task**, **branch de integração**,
**branch de RC**, **branch de homologação** e **branch de produção**.

Integração de desenvolvimento continua **por task**. A publicação usa Release Candidate técnica congelada para validar a composição. RC não é task pai, não cria issue agregadora e contém no máximo 5 tasks.

## Dependencias publicadas (Composer e npm)

Aplicacoes consumidoras devem depender somente de versoes estaveis numericas ja
publicadas no registry correspondente. Para pacotes da organização (vendor
Composer e escopo npm em `naming.packages` do `config/ecosystem.config.resolved.json`), use a
versao exata no formato X.Y.Z. Exemplo de Composer:

```json
{
  "require": {
    "<composer_vendor>/people": "1.0.2"
  }
}
```

No Composer, use o Packagist padrao. E proibido adicionar repositories para
apontar para branches, repositorios Git, arquivos ZIP, URLs de arquivos ou
diretorios locais. Tambem sao proibidas constraints de branch do Composer
(`dev-*`, `@dev`), aliases de branch e qualquer outra referencia de branch em
composer.json ou composer.lock.

No npm, dependencias `@<npm_scope>/*` tambem devem usar exatamente X.Y.Z,
publicado no registry npm configurado. Dependencias GitHub/Git, URLs, caminhos
locais e sufixos de branch/tag nao substituem uma versao publicada. A versao
propria de um pacote npm tambem deve ser numerica X.Y.Z, sem sufixo RC.

Publique primeiro a versao do pacote no registry. Somente depois atualize o
manifesto do consumidor para essa versao. Isso vale em desenvolvimento,
homologacao e producao; nao use branch como atalho para consumir codigo ainda nao
publicado.

## Gate de origem das branches protegidas

- Branch de integração: origem obrigatória na branch da task, entregue por **PR da branch da task → branch de integração**.
- A branch da task é **sempre** criada a partir da branch de produção remota, nunca a partir da branch de integração ou da de homologação. Se uma task foi criada fora da branch de produção, rebaseie-a sobre a branch de produção antes de abrir ou atualizar a PR para a branch de integração.
- Para chegar à branch de produção, crie a branch de RC (versão `X.Y.Z-rc.N`) a partir da branch de produção com `.release/rc-manifest.json`; nenhuma task vai direto para a branch de produção.
- Branch de homologação: recebe RC congelada; depois da publicação, sua árvore de dependências aponta para as branches de homologação dos submódulos.
- Branch de produção: sua árvore de dependências deve apontar somente para as branches de produção dos submódulos.
- As branches de integração, homologação e produção, branches de release, branches multi-task manuais e tasks agregadoras nunca são origens válidas.
- A RC pode agregar tecnicamente de 1 a 5 tasks, mas somente pelo rito de freeze definido em `shared-github-release-candidate/SKILL.md`.

### PR aberto com destino fora da branch de integração

Nenhum PR de task fica aberto com base na branch de produção ou na de homologação. A única exceção
escrita é o **PR de alinhamento a partir da branch de produção**: uma PR com base
na branch de homologação ou na de integração cuja head não contém nenhum commit fora da branch de produção remota
(`gh api repos/<owner>/<repo>/compare/<producao>...<head>` → `ahead_by == 0`).
Ela só traz código já publicado em produção, referencia a issue de alinhamento
e não carrega task nova. Se a head ganhar qualquer commit próprio, a exceção
deixa de valer.

Qualquer outra PR com base fora da branch de integração é violação e deve ser tratada assim:

1. conteúdo já presente na branch de integração, de homologação ou de produção → fechar como superada, com
   comentário citando onde o conteúdo já está;
2. conteúdo ainda não integrado e head atualizável → trocar a base para a branch de integração
   (rito normal: task → integração → RC → homologação/produção);
3. head obsoleta ou em conflito com o fluxo vigente → fechar com comentário;
   se a mudança ainda for desejada, refazê-la em nova branch da task a
   partir da branch de produção remota.

Auditoria: `gh pr list --state open --json number,baseRefName,headRefName`
em cada repositório não deve listar base na branch de produção ou de homologação, exceto PR de
alinhamento com `ahead_by == 0` (ou branch de RC → produção/homologação pelo rito de RC).

## Alinhamento obrigatório dos submódulos

O papel da branch do repositório agregador determina a branch de todos os seus
submódulos, em todos os níveis:

| Branch do agregador | Branch exigida em cada submódulo |
| --- | --- |
| branch de produção | branch de produção |
| branch de integração | branch de integração |
| branch de homologação | branch de homologação |

O gitlink registrado no commit pai continua sendo um SHA (é assim que Git
registra submódulos), mas esse SHA **deve ser exatamente a ponta da branch
de mesmo papel no repositório do submódulo**. Um pin em SHA antigo, mesmo que o
checkout local mostre uma branch, é divergência. O campo `branch` de cada
entrada em `.gitmodules` também deve declarar a branch correspondente para
que `git submodule update --remote` não escolha outra linha.

Antes de iniciar uma task no agregador, confirme recursivamente que o pai está
na branch de produção remota e que cada gitlink corresponde à branch de produção remota do
submódulo. Ao reconciliar a branch de integração ou a de homologação, faça a mesma conferência usando
a branch remota correspondente em todos os níveis. Se a branch de integração ou de
homologação não existir em um submódulo, crie-a a partir da branch de produção remota e
atualize o gitlink do pai para o SHA dessa ref. Não declare alinhamento até
que toda a árvore recursiva passe; um reset apenas do repositório pai não é
suficiente.

## Promoção da branch de integração como lote é proibida (agents-brain-community#267)

Promover a branch de integração (ou uma branch de release/agregadora) para a
de homologação ou de produção **como bloco é proibido**. A branch de
integração acumula trabalho de várias tasks em estados diferentes de
validação; levar o estado inteiro dela arrasta trabalho de terceiros ainda não
aceito. Cada task chega à homologação e à produção individualmente, dentro de
uma RC congelada: RC a partir da branch de produção + somente os commits
daquela task + manifesto (`shared-github-release-candidate`).

- Errado: PR `<integracao>` → `<producao>`; `git merge origin/<integracao>` na
  branch de RC; reset da homologação para a ponta da integração.
- Certo: branch de RC a partir de `origin/<producao>`; cherry-pick `-x` dos
  commits da linha first-parent de cada `task-N` (ou o script
  `workers/automate/scripts/rc-release.mjs`); manifesto congelado; PR da branch
  de RC → produção.

Reforço: o **Fail closed** de `shared-github-master-publication` bloqueia
origem na branch de integração.

## Regra inviolável de integração

Todo código que sair de uma branch de trabalho ou de integração para outra
branch deve chegar ao destino por **merge** ou por **Pull Request aprovado e
mergeado**. Isso vale para as branches de integração, homologação e produção, projetos agregadores e
submódulos.

Push direto em branch de integração, cherry-pick como substituto do merge,
atualização isolada de SHA e gitlink apontando diretamente para commit de task
**não são publicação**. Em repositórios com submódulos, primeiro faça o merge
da entrega no branch do submódulo; depois faça o merge do commit pai que atualiza
o gitlink para esse commit já integrado. Se o merge ou PR não puder ser
revisado semanticamente, aborte e registre o bloqueio.

## Branches

| Branch | Papel |
| --- | --- |
| branch de produção | Linha principal / produção |
| branch de integração | Integração contínua, promovida pelo CTO/DevOps após a entrega |
| branch de homologação | RC congelada publicada para homologação; todos os gitlinks apontam para a branch de homologação nos submódulos |
| branch da task | Branch de trabalho do Developer |
| branch de RC | Composição congelada de 1 a 5 tasks, criada a partir da branch de produção |

## Fluxo ponta a ponta

```text
producao
  └─ branch da task                    (Developer cria a partir da branch de producao)
       └─ merge branch da task → integracao + label agent:developer → agent:qa   (Developer)
            └─ plugin do orquestrador entrega ao QA
                 └─ agent:qa:accepted + label agent:qa → agent:security   (QA)
                      └─ plugin entrega ao Security
                           └─ agent:security:accepted + label agent:security → agent:devops   (Security)
                                └─ plugin entrega ao DevOps
                      └─ DevOps publica RC congelada e alinha gitlinks homologacao → homologacao
                           └─ coluna In Review
                                └─ humano → coluna Deploy
                                     └─ DevOps integra task em producao e alinha gitlinks producao → producao
                                          ├─ Security aceito → Done
                                          └─ sem Security/evidencia → Working
```

## Etapas já concluídas (pular com justificativa)

Se o estado real do GitHub mostrar que o passo **já foi feito**, o agent não refaz. Deve confirmar evidência (commits, merge-base, labels, coluna), pular só o concluído, avançar o próximo estágio e comentar a justificativa.

**Não** pule etapas por intuição. `QA` e `Security` validam um por vez,
roteados por label pelo plugin do orquestrador (`shared-github-label-routing/SKILL.md`),
sem passar pelo CTO, e o gate de RC exige `agent:qa:accepted` + `agent:security:accepted`.
`Design/UX` revisam depois da publicação, de forma autônoma, e não bloqueiam
a publicação.

## Gate de atenção redobrada antes de qualquer merge

Merge não é apenas uma operação textual nem fica validado porque o Git não
reportou conflito. Antes de confirmar **qualquer** merge entre uma task e uma
branch de integração, ou entre a RC homologada e a branch de produção, o agent responsável deve:

1. confirmar a origem, o destino, os dois SHAs atuais e o `merge-base`; se a
   origem foi criada antes de uma alteração relevante já presente no destino,
   atualizar/revisar a task sobre o destino atual antes de promover;
2. inspecionar o diff do resultado final (`merge-base`/origem/destino e
   `git diff` do commit de merge), não somente a tela de conflitos;
3. conferir explicitamente que cada requisito negativo da task continua
   verdadeiro (por exemplo, uma aba removida não pode reaparecer), que nenhum
   arquivo fora do escopo foi restaurado e que as alterações independentes de
   outras tasks foram preservadas;
4. em projetos com submódulos, revisar cada diff e confirmar recursivamente
   que o gitlink aponta exatamente para a ponta remota da branch de mesmo papel
   (produção → produção, integração → integração, homologação → homologação); SHA antigo ou
   branch declarada divergente em `.gitmodules` bloqueia a entrega;
5. executar os testes/verificações focados no comportamento alterado e registrar
   a evidência do estado pós-merge antes do push.

Se qualquer item não puder ser confirmado, **não faça o merge nem o push**:
pare na fronteira segura, registre a divergência e atualize/rebaseie a origem
ou peça a correção ao responsável. Resolução automática de conflito, merge sem
conflito ou branch de origem aparentemente limpa não substitui este gate.

### Recuperação obrigatória de conflito grande

Quando a origem estiver muito divergente, apresentar conflito amplo ou não
permitir separar com segurança o delta da task, o agent deve interromper e não
forçar a resolução. Nesse caso:

1. aborte o merge/rebase e preserve a evidência do conflito;
2. confirme que a branch remota de task é descartável e, somente então, apague
   a branch da task;
3. recrie a branch da task a partir da branch de produção remota atualizada;
4. reaplique a correção do zero, com escopo e testes da issue;
5. retorne a task para **`Working`**, remova as decisões/aceites herdados da
   entrega descartada e reative a solicitação de `Security`;
6. publique a nova branch e siga novamente o caminho obrigatório de merge ou PR
   nas branches de integração, homologação e produção.

Apagar e recriar a branch não autoriza copiar o gitlink, escolher “ours” ou
“theirs” cegamente, fazer force-push, ou marcar a task como concluída. O
resultado recriado deve passar pelo mesmo gate semântico e deixar comentário
com a branch descartada, a nova base (branch de produção), os SHAs e os testes executados.
Uma task recriada não pode permanecer em `Done`, `Deploy` ou `In Review`, nem
ser validada com labels anteriores: a validação começa novamente após o novo
merge na branch de integração.

### Regra explícita de status e revalidação após entrega na branch de integração

Quando a task reconstruída ou corrigida tiver sido publicada somente na
branch de integração, o CTO deve, na mesma rodada:

1. manter ou retornar o item do Project #1 para **`Working`**;
2. remover todas as decisões anteriores de `Security` daquela entrega
   (`agent:security:accepted`, `agent:security:rejected`);
3. reativar `agent:security` para validar os novos SHAs mergeados na branch de integração;
4. só permitir **`In Review`** depois que a task individual tiver sido
   inventariada em RC congelada promovida à branch de homologação e possuir
   `agent:security:accepted`.

Não é suficiente remover apenas `agent:developer:done` ou reabrir a issue:
aceites e recusas de uma entrega descartada não podem acompanhar a nova
entrega.

## Developer

1. Captura issue elegível.
2. Cria ou reutiliza a branch da task **a partir da branch de produção** atualizada.
3. Implementa e valida na branch da tarefa.
4. Sincroniza com a branch de produção remota antes de continuar/encerrar.
5. Publica somente a branch da task, mergeia na branch de integração, comenta `DELIVERY_PROOF:` e troca a label de estágio `agent:developer` → `agent:qa` na issue (sem task de entrega para o CTO).
6. Executa o gate compartilhado de entrega local: toda alteração em projeto principal, submódulo ou gitlink deve estar publicada; cada checkout afetado deve ser conferido contra a branch de produção remota e ficar sem staged/unstaged/untracked. Registra exceções de branch com SHA e ref remoto.
7. O plugin do orquestrador lê a label e entrega a task ao QA; cada etapa seguinte avança pela próxima label (QA → Security → DevOps). O CTO não cria subtasks de roteamento.

### Proibições do Developer

- Abre PR somente da branch da task → branch de integração (a branch de integração é protegida e só aceita PR).
- **Não** mergeia na branch de homologação nem na de produção.
- **Não** commit/push direto nas branches de produção, integração ou homologação.
- Trabalho só na branch da task; chegada na branch de integração é por **PR** da task branch, mergeada com merge commit.

### Entrega = branch publicada + label de estágio

A entrega técnica é a branch da task publicada, mergeada na branch de integração, com `DELIVERY_PROOF:` na issue e a label de estágio trocada para `agent:qa`. O roteamento seguinte é do plugin do orquestrador, não do CTO.

## Revisão ativa (Security)

- `Security` atua sobre a task/issue e a evidência da entrega (commits na task branch e o que foi mergeado na **branch de integração**).
- Registra `agent:security:accepted` ou `agent:security:rejected`.
- **Não** abre PR; **não** finaliza task; **não** mexe em branches de integração.
- Recusa devolve prioridade ao Developer na mesma branch da task.

`QA` e `Security` aplicam labels e bloqueiam RC/homologacao/Deploy ate o aceite
(excecao hotfix). `Design/UX` atuam depois da publicacao e nao bloqueiam.

Gate de homologacao/RC (task comum):

- `agent:qa:accepted`
- `agent:security:accepted`

### Gate de homologacao — regra unica (agents-brain-community#316)

Decisao do dono (2026-12-11, #350/#355), **alterada em 24/12 (#632)**: o Design/UX aprova o
prototipo antes do Developer (`agent:design-ux:prototype-accepted`) e **tambem aprova a tela implementada antes da RC**. Portanto o
DevOps so coloca uma task com tela em RC/branch de homologacao com `agent:qa:accepted` +
`agent:security:accepted` + `agent:design-ux:accepted` (o `hotfix` com tela tambem exige o aceite).
Task sem tela segue so com o par QA + Security. Recusa do Design/UX volta ao Developer antes da RC.

Task sem UI carrega `agent:design-ux:design-nao-aplicavel`, aplicada pelo plugin na
admissao (agents-brain-community#520). Para essa task o gate continua
sendo o par QA + Security. A label so dispensa as duas tags de Design/UX na
conferencia das seis tags.

### Aceite do Design/UX antes de publicar

Regra do dono (Kim, 24/12/2026, agents-brain-community#632); fonte unica, os papeis
CTO, DevOps e Design/UX apontam para esta secao. **Substitui #350/#355 na parte de
publicacao.** Nenhuma tela vai para RC, homologacao, producao ou release sem
`agent:design-ux:accepted`. O Design/UX ve a tela implementada, no celular e no desktop,
e aprova **antes** de publicar.

- Task com tela/fluxo: o gate de RC e **QA + Security + Design/UX**
  (`agent:qa:accepted` + `agent:security:accepted` + `agent:design-ux:accepted`).
- Vale para todo o fluxo dos agentes do orquestrador, inclusive `hotfix` com tela.
- Excecao: pedido direto do dono executado pelo CTO nao espera gates de aprovacao
  (`agents/skills/controleonline/shared-github-release-candidate/SKILL.md`, secao
  **Pedido direto do dono: sem gates de aprovacao**).
- Task sem tela continua dispensada por `agent:design-ux:design-nao-aplicavel`.
- Recusa (`agent:design-ux:rejected`) volta ao Developer antes da RC; nada e publicado.

## DevOps — integração contínua por task (sem RC)

No CTO, DevOps é **P1**. Hotfix é **P2**.

### Entrada (P1)

1. Todas as tasks na coluna **`Deploy`** (cada delta publicado separadamente na
   branch de produção) — primeiro.
2. Task com `agent:security:accepted` e revalidacao do CTO ainda fora de RC / branch de homologação / `In Review`.
3. Issues/PRs com `agent:devops` com ação de merge restante.

Promoção de `hotfix` → homologação é P2, não P1.

### Proibido

- Criar task pai `RC X.Y.Z-rc.N`.
- Freeze de pacote / inventário de filhas como rito novo.
- Mergear a branch de integração inteira na branch de homologação.
- Abrir segundo “RC” paralelo.
- Promover task comum à homologação fora de uma RC congelada ou sem `agent:security:accepted` (exceção: `hotfix` na P2).

### Promoção à homologação

1. A branch de homologação parte da branch de produção atual + merge **somente** da branch da task.
2. Pai + submódulos afetados (submódulos primeiro; pins coerentes).
3. Aplicar o **Gate de atenção redobrada antes de qualquer merge**. Conflito:
   abortar aquele merge, comentar, seguir a próxima task. Ausência de conflito
   não dispensa a revisão semântica do resultado.
4. Versão em `package.json` / `app.json` quando o bump for necessário: **somente números** (SemVer). Sem sufixo `-rc`.
5. Push na branch de homologação dispara deploy de conferência.
6. A passagem para **`In Review`** é feita pelo CTO somente para tasks
   presentes no manifesto da RC congelada que chegou à homologação; o DevOps não
   move a task para essa coluna.

### `In Review`

Sinal de que a **task individual** esta no manifesto da RC congelada já
publicada na homologação e aguarda revisão humana. Nenhuma task entra depois do
freeze da RC sem pedido humano explicito para gerar `rc.N+1`.

### Publicação (coluna Deploy)

1. Humano move a task para **`Deploy`**, com ou sem o par QA+Security; essa mudança
   de coluna é a autorização explícita para publicar na branch de produção.
2. DevOps aplica o **Gate de atenção redobrada antes de qualquer merge** e
   mescla somente o delta da task (branch da task) → branch de produção (pai + submódulos).
3. devolva ao CTO o handoff com SHA, versão publicada, runtime e estado de
   `Security`.
4. O CTO decide a coluna final. Com `agent:security:accepted`, move para
   **`Done`** e cria no orquestrador as filhas documentais aplicáveis. Sem Security
   aceito, move para **`Working`** e reativa `agent:security`; com rejeição,
   aciona o Developer para corrigir e depois reencaminha a Security.

Nunca direto à branch de produção sem coluna `Deploy`. Exceção: no repositório de governança (`agents-brain-community`) não há aprovação humana; o CTO promove a RC à branch de produção (ver `shared-github-master-publication`).

Detalhes: `agents/skills/controleonline/shared-github-master-publication/SKILL.md`.

### O que o DevOps não faz

- Não implementa feature de produto no lugar do Developer.
- Não monta RC.
- Não inclui task comum sem `agent:security:accepted` e revalidacao do CTO (exceção `hotfix` na P2).

## Quem pode o que

| Acao | Developer | Validadores | DevOps |
|------|-----------|-------------|--------|
| Branch da task a partir da branch de producao | sim | nao | so excecao |
| Abrir e mergear PR branch da task → branch de integracao | **sim** | nao | nao |
| Merge branch da task → branch de homologacao | **nao** | **nao** | **sim** |
| Abrir outra PR de produto / task (fora de branch da task → integracao) | **nao** | **nao** | **nao** (salvo excecao) |
| Mover `Ready` → `Working` | **nao** (o plugin move quando a task atribuída entra em `in_progress`) | nao | nao |
| Labels `:accepted` / `:rejected` | nao | sim | nao |
| Criar task pai RC | **nao** | **nao** | **nao** |
| Merge delta → branch de producao | **nao** | **nao** | **sim** (coluna Deploy) |

## Hotfix (P2 do CTO)

Label obrigatória: `hotfix`.

No Full Pipeline, hotfix vem **depois** do DevOps (P1).

```text
producao
  └─ branch da task
       └─ merge branch da task → integracao
            └─ DevOps cria RC de hotfix → homologacao [P2]
                 └─ In Review → humano Deploy → delta → producao
                      ├─ Security aceito → Done
                      └─ sem Security/evidencia → Working → segunda validação
```

- Dual-gate **não** bloqueia entrada na branch de homologação no hotfix.
- A branch de produção ainda exige coluna **Deploy**.
- Publica **somente o delta** da branch da task.
- CTO P1 = DevOps. CTO P2 = hotfix. CTO **não** implementa produto; exceção estrutural em `agents-brain-community` (docs/governança/runners).

## Quality Bar

- não derive task branch da branch de integração ou de homologação (sempre da branch de produção)
- não entregue Developer na branch de homologação (destino é a branch de integração)
- não faça handoff com mudança local, commit não publicado ou projeto/submódulo afetado sem conferência contra a branch de produção remota
- não promova para a branch de produção sem coluna `Deploy` e passagem por `In Review`
- não monte RC, pai de RC ou freeze de pacote
- não pule etapa sem evidência verificável
- não mova `Deploy` de volta para `In Review` sem rejeição humana explícita

## Project Status: Blocked e Backlog

Esta regra se refere exclusivamente a colunas do **GitHub Project #1**:
agents nao selecionam, comentam, validam, rotulam, editam nem movem issues em
`Blocked` ou `Backlog`. O status `blocked` de tasks do orquestrador e distinto e
constitui fila prioritária de recuperacao para CTO; essa recuperacao
operacional nao autoriza mutacao na issue/board GitHub `Blocked`.
A unica mutacao automatica em `Backlog` e a promocao de pacote pelo plugin de
entrada (agents-brain-community#499), nunca por agente.

A conformidade com esta regra e com a entrada em `Working` antes do trabalho
e auditavel pelo historico de colunas: use
`workers/automate/scripts/project-board-audit.mjs` (somente leitura) conforme a
secao "Auditoria do Project #1" de
`agents/skills/controleonline/shared-quality-review-checklists/SKILL.md`.
