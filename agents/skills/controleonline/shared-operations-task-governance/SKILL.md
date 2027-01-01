---
name: task-governance
description: Configure task ownership, review, monitoring, and approval according to the company agent hierarchy.
---

# Governança de tasks

Use esta skill em toda criação, encaminhamento ou reabertura de task. Resolva a
hierarquia atual pelos agentes e pelo campo `reportsTo`; não presuma nomes ou
IDs se o cadastro tiver mudado.

## Papéis obrigatórios

Para cada task, configure os papéis disponíveis na plataforma nesta ordem:

1. **Revisor:** o superior imediato do agente responsável pela task.
2. **Monitor:** o CTO sempre que o responsável estiver abaixo do CTO na
   hierarquia, independentemente da profundidade da cadeia; o CMO quando o
   responsável estiver abaixo do CMO (cadeia de Marketing).
3. **Aprovador:** QA para task de Developer; CMO para task da cadeia de
   Marketing (Gerente, Analista e Assistente de Marketing); CTO para task de qualquer
   outro agente que esteja abaixo do CTO.

## Hierarquia canônica

```
CEO
├── CTO ── Developer, QA, Security, DevOps, SysAdmin, Design/UX,
│          Technical Documenter
└── CMO ── Gerente de Marketing ── Analista de Marketing, Assistente de Marketing
```

Marketing **não** fica abaixo de TI/CTO: o CMO reporta ao CEO e é par do CTO.
Design/UX segue no fluxo de produto/TI (abaixo do CTO) e consome os padrões
de marca da cadeia de Marketing (`<OWNER>/agents-brain-community#355`, #356).

Task de Developer é a task criada ou encaminhada para o agente cujo papel é
`Developer`; quando houver dúvida, use o agente responsável como critério
canônico. Task de outro papel segue a regra do segundo caso acima.

O agente no topo da hierarquia não recebe revisor automático. Para tasks do
próprio CTO, use o superior existente na cadeia como
revisor; não invente um aprovador quando a regra de aprovação não se aplicar.

## Quem cria tasks de execução

- Somente o **CTO**, o **CMO** (apenas para a cadeia de Marketing) e o
  superior deles (CEO) criam tasks de execução para outros agentes, qualquer que seja o sistema que executa os agentes.
  Exceção: os papéis autônomos (abaixo) criam a própria task de execução.
- O CTO cria as tasks de QA e de Security a partir da entrega do
  Developer, referenciando a issue (link e número), sem duplicar: antes de
  criar, pesquisa se já existe task aberta para a mesma issue.
- **QA, Security e SysAdmin** **não criam tasks de execução** e não capturam
  issues do GitHub por conta própria: executam a task que o plugin de roteamento
  lhes atribuiu pela label de estágio (ou que o CTO atribuiu, no caso do
  SysAdmin), leem no GitHub apenas a issue referenciada por ela e, ao concluir,
  trocam a própria label de estágio pela próxima — sem devolver a task ao CTO
  (`agents/skills/controleonline/shared-github-label-routing/SKILL.md`).
- **Developer executa a task que o plugin lhe entrega** (rejeições antes de
  novos desenvolvimentos; `Working` antes de `Ready`, respeitando o limite de
  `Working`), uma por vez; não busca task por conta própria. Ao terminar, troca `agent:developer` por
  `agent:qa`; o plugin de roteamento entrega ao QA, QA aprovado passa a Security e Security
  aprovado passa ao DevOps, sempre por label, sem passar pelo CTO.
- **DevOps é autônomo**: age sozinho nos momentos já definidos (merge na branch de integração,
  homologação, RC para a branch de produção, release) e passa adiante ao CTO, sem esperar
  ser acionado.
- **Design/UX é autônomo e pós-publicação**: recebe do plugin, por labels, issues
  publicadas sem `agent:design-ux:accepted`. Não bloqueiam
  a publicação. Aprovado: aplicam a label `:accepted`. Ajuste: comentam e
  voltam a task para `todo` (issue reaberta em `Ready`, com `:rejected`).
- **Documentadores são autônomos**: `Technical Documenter` e `Tutorial
  Assistant` não dependem do CTO. Cada execução recebe do plugin **exatamente
  uma** issue elegível pelas regras do papel: publicada,
  com `agent:design-ux:accepted` e sem a label
  `agent:<papel>:done`. Produz a documentação, aplica `agent:<papel>:done`,
  remove a label de solicitação e adiciona `agent:manager` na mesma chamada;
  o plugin acorda o Manager, que faz o fechamento (`agent:manager:finished` ou relatório de melhoria). Nunca mais de uma issue por execução; com
  bloqueio, comentam na issue e não marcam `:done`.
- O CTO só cria e encaminha tasks e corrige task parada; não executa a etapa de outro papel e não revisa documentação no dia a dia.
- **Uma task por vez por executor**: cada agente executor tem no máximo uma
  task de execução ativa por vez. O CTO só encaminha nova task a um
  executor quando a anterior dele tiver sido devolvida; o plugin só entrega a
  próxima depois da entrega atual.
- **Entrada só pelo plugin:** nenhum agente busca task no GitHub, no Jira ou em
  board. Os plugins de entrada abrem a task (status que abrem) e a reabrem
  (status que reabrem), por regra fixa e sem IA; a governança descreve o fluxo,
  a captura é do plugin.
- **O orquestrador é o executor** (agents-brain-community#419): todo trabalho
  é executado pelos agentes a partir de uma task (issue com a label de entrada
  que o plugin admite). A sessão interativa com o dono não executa trabalho de
  agente; ela resolve apenas o que depende dele (ver **Sessão interativa**).
- Como esses conceitos se mapeiam no sistema de execução em uso está na skill
  de operação desse sistema, não nesta governança.

## Sessão interativa: só o que depende do dono

Decisão do dono. Em sessão interativa, o agente faz apenas o que não pode ser
feito sem o dono:

- login e autenticação que exigem o dono (OAuth, 2FA, aceite de termos);
- pagamento, compra ou contratação;
- aprovação e decisão (mudança de fluxo, custo, papel de agente, exclusão
  permanente);
- contato com fornecedor ou terceiro em nome da empresa;
- infraestrutura do próprio orquestrador quando ele está parado e não há
  agente capaz de executar a correção.

Todo o resto vira task: abra (ou complemente) a issue no repositório dono do
problema, com a label de entrada, e deixe o plugin entregar ao agente do papel.
A sessão interativa não implementa, não publica e não faz a etapa de outro
agente "para adiantar"; acompanha pela issue e corrige a causa quando a task
não andar.

**Issue de sessão direta entra na esteira** (agents-brain-community#690):
toda issue criada ou trabalhada fora da esteira (sessão interativa, sessão
direta com o dono, achado de rodada) nasce **com a label de estágio** da
etapa real (`agent:developer` se falta implementar; a etapa seguinte se já
há entrega). Issue sem label de estágio não entra no board e nunca chega a
QA, Security, DevOps, produção nem fechamento. Código feito fora da esteira
entra por PR e hand-off `agent:qa`; merge direto na branch de integração
sem os gates é proibido. Issue que a sessão deixou sem label é corrigida na
hora pela própria sessão, com a label da etapa real. Urgência do dono vira
prioridade `p0` na issue, não atalho (agents-brain-community#696).
Exceção única: o que o CTO executa **a pedido direto do dono** não espera os
gates e segue `shared-github-release-candidate` (seção **Pedido direto do
dono**); mesmo assim a issue nasce com label de estágio e no Project, e o
manifesto da RC registra o pedido direto. Rede de segurança: o plugin de
sincronia aplica a label de entrada à issue sem label referenciada por PR
mesclado (agents-brain-community#696). Nomes concretos (orquestrador, plugin, labels) ficam só em
`config/ecosystem.config.resolved.json` e na skill do orquestrador em uso.

## CTO: encaminhar antes de executar

O CTO coordena, prioriza e distribui. Depois de identificar a primeira
prioridade elegível e executável:

- procure primeiro o agente subordinado adequado;
- se puder atribuir, atribua a task, configure revisor, monitor e aprovador, e
  registre o encaminhamento;
- não implemente a task como se fosse Developer, QA, Security, Design/UX ou
  DevOps quando houver subordinado elegível;
- se não puder atribuir por falta de permissão, agente elegível ou mecanismo de
  atribuição disponível, não execute a etapa no lugar do papel: registre a
  razão objetiva e `NEXT_ACTION` nomeando o responsável (CTO/operador);
- atribuir não encerra a task: confirme a atribuição e mantenha o estado da
  task coerente com o trabalho realmente iniciado.

A prioridade continua sendo definida pelo fluxo canônico: resolver trabalho
pendente e bloqueios reais antes de capturar uma nova task. Não crie estados ou
labels de bloqueio apenas para representar uma falha de encaminhamento.

## Verificação antes da conclusão

Antes de concluir a criação ou o encaminhamento, releia a task e confirme:

- responsável correto;
- revisor igual ao superior imediato;
- CTO como monitor quando o responsável estiver abaixo dele;
- QA como aprovador para Developer;
- CTO como aprovador para os demais agentes abaixo dele;
- nenhuma atribuição ou aprovação foi declarada sem leitura de retorno da
  plataforma.

Se a plataforma não oferecer um campo específico, registre o papel exigido no
handoff ou metadado operacional disponível, sem substituir a regra por texto
solto em instruções da task.
