# ADR 0001: teclado em três blocos empilhados, na ordem do DOM

- Status: aceita
- Ficha: CALC-21 (reorganização do teclado em blocos: científico, memória/limpeza e numérico)
- Substitui: a grade de 7 colunas da CALC-16 e a reorganização por JavaScript da CALC-19 (`docs/adr/0001-ordem-de-tabulacao-do-teclado-no-desktop.md`, agora substituída)
- Follow-up: CALC-19 (ordem de tabulação) fica resolvida por esta decisão: a ordem do DOM é a da tela

## Contexto

A grade de 7 colunas (CALC-16) tinha linhas incompletas e células vazias: o bloco científico misturava as 4 teclas de memória com as 16 funções, e o numérico tinha o 0 com duas colunas, o que deixava o ⌫ sozinho numa linha. O Tab seguia o DOM, que tinha o científico inteiro antes do numérico, e a CALC-19 corrigiu isso reorganizando os botões por JavaScript em um contêiner só. Isso conflita com a ficha, que exige três blocos distintos e em ordem no DOM.

## Decisão

- **Três blocos em `index.html`, nesta ordem:** `.scientific` (16 teclas: x², log, ln, sen, cos, tan, xʸ, π, e, EXP, 1/x, x!, √x, (, ), Ans), `.memory` (MC, MR, M+, M-) e `.keypad` (20 teclas do numérico, com ⌫).
- **Grades de 4 colunas:** o científico tem 4 linhas de 4 teclas. A memória tem 1 linha de 4. O numérico tem 5 linhas de 4, porque o 0 ocupa uma coluna (antes ocupava duas, e o ⌫ sobrava).
- **Empilhados em todas as larguras:** os blocos ficam um embaixo do outro, nessa ordem. Assim, a tela, o DOM e a tabulação coincidem, e não há JavaScript que mexa nos botões.
- **Celular na paisagem (até 767px, mais largo que alto):** os blocos voltam a ficar lado a lado, em 2 colunas: científico e memória à esquerda, numérico à direita, em 8 colunas por 5 linhas. Com 10 linhas, o teclado não cabe na altura do celular deitado.
- **Espaçamento:** `--gap` (tema.css) é o único valor, usado no `.panel` e nos três blocos. Desde a CALC-22 vale 0.5rem (8px); antes era 0.25rem (4px).
- **Tamanho:** `--cell` é a altura da tecla: no desktop é 2.75rem (44px). No celular, `--cell` é o menor entre a largura e a altura, com a fórmula de 4 colunas e 10 linhas (retrato) ou de 8 colunas e 5 linhas (paisagem). Na paisagem (CALC-22), `--display-min` vai a 4.4rem (70,4px, antes 4.5rem), para que o botão fique com 44px com o gap de 8px.
- **Largura e formato (CALC-22):** cada coluna tem `minmax(0, 1fr)`, então a tecla ocupa a largura do bloco, sem vãos. As teclas são retangulares, com cantos de `--raio-tecla` (0.75rem, 12px), o mesmo para todas.

## Alternativas descartadas

- **Grade de 7 colunas (CALC-16):** tinha linhas incompletas e células vazias, que é o que a ficha manda eliminar.
- **Científico em outra largura que não 4:** as 16 teclas só fecham linhas completas com 2, 4, 8 ou 16 colunas, e 4 é a que cabe na largura do painel. Mover teclas entre blocos é proibido pela ficha.
- **Científico e numérico lado a lado no desktop (8 colunas):** 8 colunas de 44px com os espaços dão 380px, mais que os 332px úteis do visor de 360px.
- **Manter a reorganização por JavaScript (CALC-19):** move os 40 botões para um contêiner só em 768px ou mais, e isso quebra os três blocos no DOM.

## Motivo

Essa é a única forma que cumpre, ao mesmo tempo, os três blocos em ordem no DOM, as linhas completas, o espaçamento único e a tabulação na ordem da tela, sem JavaScript de reorganização. O custo é a altura: no desktop, o teclado tem 10 linhas (cerca de 476px).

## Consequências

- **Tabulação:** segue o DOM, que é a ordem da tela: científico de cima para baixo, memória e numérico. A limitação aceita na CALC-16 e a correção da CALC-19 são resolvidas por esta decisão.
- **Zero:** ocupa uma coluna em todas as larguras. Mudança visível no celular, onde o 0 era largo.
- **Celular em pé em telas baixas:** com 10 linhas e gap de 8px, em 320x568 os botões caem para cerca de 37px (37,2px), abaixo dos 44px decididos para a altura. Em 360x640 ficam com 44,4px.
- **Exceção aceita (CALC-22):** quem decidiu a ficha aceitou uma exceção **só para telas de 320px de largura**. Nelas a altura do botão pode ficar abaixo de 44px (cerca de 37px em 320x568). Em qualquer outra largura, os botões continuam com 44px ou mais. O teste `em 320x568 ...` em `test/calculadora.test.js` fixa essa exceção e garante que nenhuma outra tela de celular entre nela.
- **Paisagem:** com gap de 8px e visor de 70,4px, em 667x375 os botões ficam com 44,1px. Com o visor de 72px (4.5rem), ficariam com 43,8px.
- **Não verificado em navegador:** a aritmética das grades e das fórmulas de `--cell` foi conferida pelos testes de texto. A renderização em 1440x900, em 390x844 e em 667x375 (paisagem) ainda precisa de checagem visual.
