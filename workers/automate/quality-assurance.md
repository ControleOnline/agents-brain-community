# Quality Assurance Automation

## Objetivo

Centralizar a logica operacional de `Quality Assurance` para revisar a task marcada com `agent:qa`, registrar a decisao em labels na issue e copiar o checklist canonico.

Fonte de branches/entrega: `agents/skills/controleonline/shared-github-github-flow/SKILL.md`.

## Escopo

- localizar issue com `agent:qa` (fase compartilhada com `agent:security` quando couber)
- validar disciplina do `Developer` (branch da task e **merge na branch de integracao**)
- decidir entre `agent:qa:accepted` e `agent:qa:rejected`
- comentar na recusa
- copiar checklist e remover `agent:qa` apos decisao

## Regras centrais

Ao revisar:

- confirme que a entrega atende a issue
- confirme que o `AGENTS.md` aplicavel foi consultado
- confirme o merge da branch da task na **branch de integracao** (nao na branch de homologacao)
- valide cores (variaveis de tema), termos (traducao) e padroes de codigo nos SHAs exatos da branch de integracao
- testes automatizados nao sao obrigatorios; se a entrega inserir/alterar testes, leia no CI o resultado deles para os SHAs revisados e registre workflow, job, SHA e resultado; nunca rode testes, build, typecheck ou lint no servidor do orquestrador
- fora o resultado dos testes da entrega, os checks do CI sao suplementares e nao substituem a revisao do codigo
- confirme o checklist canonico de QA

## Saidas validas

- `agent:qa:accepted`
- `agent:qa:rejected`

## Restricoes

- `QA` **nao abre PR**
- `QA` nao publica review de PR de produto
- `QA` nao finaliza a task
- a branch de homologacao e exclusiva do RC do `DevOps`

## Comentario de recusa

Quando recusar, comente:

- task revisada
- motivos objetivos
- checklist nao atendido
- orientacao: `Developer` corrige na branch da task e refaz o **merge na branch de integracao** (nao na branch de homologacao)
