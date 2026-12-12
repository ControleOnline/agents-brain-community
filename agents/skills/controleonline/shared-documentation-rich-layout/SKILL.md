# Documentation Rich Layout

## Overview

Padroes de UX e de layout rico para as paginas produzidas pelos documentadores
(`technical-documenter` e `tutorial-assistant`). Objetivo: paginas bonitas,
escaneaveis, acessiveis, boas no celular e boas impressas/em PDF — nunca um
bloco de texto corrido.

Esta skill complementa
`agents/skills/controleonline/shared-documentation-documentation-governance/SKILL.md`
e nao substitui as regras editoriais e de seguranca de cada papel.

## Antes de escrever: descubra os recursos do destino

Os componentes dependem do que esta instalado no destino. Nunca presuma.

- **Central de Ajuda (MediaWiki):** consulte
  `api.php?action=query&meta=siteinfo&siprop=extensions` e confira as
  predefinicoes do kit (`Predefinição:Hero`, `Cards`, `Callout`, `Passos`,
  `Abas`, `Ficha`, `Carrossel`, `Galeria`, `Botao`). A fonte viva de exemplos e
  o **guia de estilo** da propria wiki:
  `https://ajuda.controleonline.com/wiki/Ajuda:Guia_de_estilo` (codigo + resultado
  de cada componente, regras de UX e o checklist de revisao). Em caso de
  divergencia entre esta skill e o guia, o guia vale para a Central de Ajuda e a
  divergencia e registrada na task.
- **Pagina nova na Central de Ajuda:** comece pelo modelo
  `Predefinição:Modelo de artigo` (preload; a caixa "Criar pagina com o modelo"
  fica no guia). Pela API, use o conteudo do modelo como ponto de partida.
- **Wiki tecnica de repositorio (GitHub Wiki / `docs/technical/`):** Markdown do
  GitHub. Mermaid em bloco ` ```mermaid ` renderiza nativamente; use tabelas,
  `<details>` e imagens relativas.

Se um componente nao existir, use o fallback indicado abaixo e registre na task
de execucao qual componente faltou. Nunca altere o core do MediaWiki nem crie CSS
solto em `MediaWiki:Common.css` para contornar a falta.

## Componentes e quando usar

| Necessidade | Componente (MediaWiki) | Fallback |
| --- | --- | --- |
| Fluxo com 3+ etapas, decisoes, integracoes ou estados | Mermaid: `{{#mermaid: ...}}` (flowchart, sequence, state) | lista numerada + imagem SVG/PNG do fluxo |
| Sequencia de 3+ prints da mesma jornada | `{{Carrossel}}` ou `<gallery mode="slideshow">` | `<gallery mode="packed">` |
| Varios prints comparaveis (telas, variacoes) | `{{Galeria}}` ou `<gallery mode="packed">` | `<gallery>` padrao |
| Abertura de pagina de app/visao ou de secao | `{{Hero}}` (no maximo um por pagina) | paragrafo de abertura + imagem |
| Navegacao entre apps, secoes ou artigos | `{{Cards}}` / `{{Card}}` | lista com links (nunca `wikitable` como menu) |
| Aviso, dica, risco, pre-requisito | `{{Callout}}` (`nota`, `dica`, `atencao`, `perigo`) | paragrafo iniciado por rotulo em negrito (**Atenção:**) |
| Passo a passo | `{{Passos}}` / `{{Passo}}` com print por passo relevante | lista numerada `#` com imagem por passo |
| Mesmo conteudo em variantes (web/app, perfis, visoes) | `{{Abas}}` | secoes h3 sequenciais |
| Resumo do recurso (app/visao, menu, perfil necessario) | `{{Ficha}}` | tabela curta de 2 colunas |
| Acao principal (abrir tela, baixar, falar com suporte) | `{{Botao}}` | link simples |
| Levar a pagina para fora | botao "Baixar PDF" da wiki | impressao do navegador |

Regras de uso:

- componente serve ao conteudo; nao empilhe componentes so por enfeite;
- callouts com parcimonia (no maximo um por secao, salvo risco real);
- Mermaid sempre acompanhado de uma frase que resume o fluxo em texto;
- carrossel nunca esconde informacao essencial que nao esteja tambem no texto.

## Padroes de UX de documentacao

### Estrutura

- titulo orientado a tarefa ou ao conceito (`Como ...`, `Fluxo de ...`);
- abertura com objetivo e para quem e a pagina, em ate 3 linhas;
- artigo de acao: objetivo, quando usar, antes de comecar, passo a passo,
  resultado esperado, problemas comuns;
- pagina tecnica: visao geral, diagrama, contratos/regras, operacao,
  manutencao, modulos relacionados;
- links para paginas relacionadas no fim e navegacao de volta para a Home.

### Hierarquia visual

- h2 para secoes, h3 para subsecoes; nunca pular nivel;
- paragrafos curtos (ate 4 linhas), listas para enumeracoes;
- negrito so para nomes de botoes, menus e campos exatamente como na tela;
- uma ideia por secao; secoes longas viram paginas proprias com link.

### Imagens

- um print sanitizado por passo relevante; recorte na area da acao;
- toda imagem com texto alternativo descritivo e legenda;
- largura consistente (ex.: `|600px` em artigo, `|thumb` em pagina tecnica);
- nunca dados reais de clientes, tokens, URLs privadas ou prints de chats/issues.

### Acessibilidade

- texto alternativo em toda imagem e resumo textual em todo diagrama;
- informacao nunca depende so de cor (callouts tem icone + rotulo);
- contraste minimo WCAG AA; links com texto que diz o destino (nada de "clique aqui");
- tabelas com cabecalho; ordem de leitura correta sem CSS.

### Mobile

- conferir a pagina em largura de 360px: sem rolagem horizontal, imagens e
  diagramas cabendo na tela, cards empilhando;
- evitar tabelas largas; preferir cards ou listas.

### PDF e impressao

- conferir a pagina pelo "Baixar PDF" (ou impressao do navegador): diagramas
  nitidos, carrossel impresso como grade, nada cortado entre paginas;
- links importantes com texto autoexplicativo, porque no papel nao ha clique.

## Checklist de entrega (usado tambem pelo fechamento do Manager)

O mesmo checklist esta publicado no guia de estilo da wiki
(`Ajuda:Guia de estilo#Checklist de revisão`); mantenha os dois iguais.

- [ ] fonte em producao confirmada (release/tag/publicacao) e citada na task
- [ ] estrutura do tipo de pagina respeitada
- [ ] hierarquia de titulos correta
- [ ] componentes adequados ao conteudo (Mermaid em fluxos, passos com print, cards na navegacao)
- [ ] imagens sanitizadas, com texto alternativo e legenda
- [ ] acessibilidade (alt, resumo de diagrama, cor nao e unico sinal)
- [ ] mobile 360px sem rolagem horizontal
- [ ] PDF/impressao legivel
- [ ] navegacao: pagina alcancavel pela Home/categoria; links cruzados
- [ ] seguranca editorial conforme `shared-security-security-guardrails`

## Fontes

- Guia de estilo da Central de Ajuda: `https://ajuda.controleonline.com/wiki/Ajuda:Guia_de_estilo`

- `agents/skills/controleonline/shared-documentation-documentation-governance/SKILL.md`
- `agents/skills/controleonline/by-role-technical-documenter-README/SKILL.md`
- `agents/skills/controleonline/by-role-tutorial-assistant-README/SKILL.md`
- `agents/skills/controleonline/shared-security-security-guardrails/SKILL.md`
