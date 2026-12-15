---
name: by-role-design-ux-checklist
description: Checklist unico Design/UX - Parte A tela (visual) e Parte B jornada (UX), mobile e desktop.
---

# Design/UX Checklist

Checklist unico do agent `design-ux` (`<OWNER>/agents-mcp#355`): **Parte A — Tela** (visual) e **Parte B — Jornada** (UX).
Use as duas partes no **prototipo** (fase design-first, layouts mobile e desktop) e na **tela real aberta no browser** (pos-publicacao).

## Parte 0 — Artefato (fase design-first)

- [ ] Um unico artefato interativo navegavel, com link/anexo comentado na issue
- [ ] Layout **mobile** e layout **desktop** no mesmo artefato (alternavel/navegavel)
- [ ] Estados vazio/loading/erro/sucesso representados
- [ ] Criterios de aceite e copy definidos para o Developer

## Parte A — Tela (visual)

### A1. Cor e contraste

- [ ] Cores seguem tema/tokens do produto (sem cor solta)
- [ ] Success / warning / error usados com o mesmo significado em todas as telas do fluxo
- [ ] Contraste de texto sobre fundo suficiente para leitura do cliente
- [ ] Cor nao e o unico sinal (acompanha icone ou texto)

- [ ] Navegacao (sidebar/menus): fundo neutro do tema, texto na cor de texto do tema, cor da rota/modulo so como acento (icone ou marcador); item ativo na cor primaria do tenant; nunca um bloco de cor saturada diferente por item
- [ ] Identidade do tenant (cor primaria, logo) prevalece sobre as cores dos modulos; em tenant com banco proprio as cores de menu/rota/modulo sao dados dele e o ajuste e feito nos dados dele
- [ ] Revisao visual com captura de tela de um tenant real antes do aceite

### A2. Hierarquia visual

- [ ] Um foco primario por tela (titulo + acao principal)
- [ ] Titulos, rotulos e corpo seguem a escala tipografica do produto (nao misturar pesos/tamanhos aleatorios)
- [ ] Acao primaria visualmente mais forte que secundaria/terciaria
- [ ] Elementos alinhados; sem deslocamento acidental

### A3. Espacamento e densidade

- [ ] Padding/gap consistentes (grade 4/8 do produto)
- [ ] Tela nao esta abarrotada; ha respiro entre grupos
- [ ] Cards/listas nao colapsam visualmente uns nos outros

### A4. Icones e componentes

- [ ] Icones da mesma familia/peso/tamanho no fluxo
- [ ] Icone sozinho tem tooltip ou rotulo se o significado nao for obvio
- [ ] Botoes, inputs e tabelas reutilizam componentes padrao (sem one-off injustificado)
- [ ] Estados visiveis: default, disabled, loading, erro de campo

### A5. Clareza para o cliente (anti-mural)

- [ ] Nao ha blocos longos de explicacao no corpo da tela
- [ ] Duvida pontual usa controle de ajuda **"?"** (ou equivalente) — texto curto no ponto de uso
- [ ] Labels de campo sao curtos e no idioma do cliente
- [ ] Layout nao cortado / nao esticado na viewport usada

### A6. Consistencia de shell

- [ ] Header, footer e navegacao estaveis no fluxo
- [ ] Mesmo tipo de acao usa o mesmo controle nas telas seguintes

## Parte B — Jornada (UX)

Base: heuristica de Nielsen (NN/g). Heuristica nao substitui teste com usuario.

### B1. Visibilidade do status do sistema (H1)

- [ ] Loading / progresso / feedback imediato apos acao
- [ ] Estados de resultado (sucesso, erro) visiveis na tela
- [ ] Nao parece "travado" sem estado

### B2. Linguagem do mundo do cliente (H2)

- [ ] Textos da UI sao do cliente, nao jargao interno de engenharia
- [ ] Ordem da jornada coincide com a tarefa real (ex.: pedido → pagamento → pronto)

### B3. Controle e liberdade (H3)

- [ ] Da para voltar / cancelar no fluxo
- [ ] Acao destrutiva tem confirmacao e nao fica colada na acao primaria

### B4. Consistencia e padroes (H4)

- [ ] Mesma acao = mesmo nome de botao nas telas
- [ ] Padroes do produto (salvar, filtrar, cobrar) nao foram reinventados sem motivo

### B5. Prevencao de erro (H5)

- [ ] Campos obrigatorios evidentes antes do submit
- [ ] Valores perigosos nao sao o default

### B6. Reconhecer, nao lembrar (H6)

- [ ] Opcoes visiveis; usuario nao precisa lembrar codigo/ID da tela anterior
- [ ] Contexto da decisao esta na propria tela

### B7. Eficiencia (H7) + Hick / Fitts

- [ ] Acao primaria e o alvo mais obvio (tamanho/posicao)
- [ ] Tela nao despeja 10 decisoes do mesmo peso ao mesmo tempo

### B8. Design minimo (H8) + ajuda no ponto certo (H10)

- [ ] Informacao secundaria fora do caminho critico
- [ ] Explicacao extensa **nao** ocupa o layout; vive no **"?"** / help contextual
- [ ] Empty state diz o que fazer agora (com CTA), nao so ilustracao

### B9. Erro recuperavel (H9)

- [ ] Mensagem de erro esta perto do problema e fala o proximo passo
- [ ] Falha nao apaga o trabalho ja preenchido (quando a tela permitir julgar)

### B10. Jornada completa

- [ ] Fluxo percorrido cobre inicio → acao da issue → resultado na tela real

## Decisao

Fase design-first: qualquer `fail` na Parte 0, A ou B → `agent:design-ux:prototype-rejected` (Design/UX revisa o prototipo).
Tudo `ok` ou `n/a` justificado → `agent:design-ux:prototype-accepted` (libera o Developer).

Pos-publicacao: qualquer `fail` em tela ou jornada de produto → `agent:design-ux:rejected` (task volta para `todo`).
Todos `ok` ou `n/a` justificados → `agent:design-ux:accepted`.
