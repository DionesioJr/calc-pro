# ADR 0001: ordem de tabulação do teclado no desktop

- Status: aceita (aprovada por Dionésio Junior em 03/12/2026, no card CALC-16)
- Cards: CALC-16 (layout), CALC-19 (correção da tabulação, pendente)

## Contexto

No desktop (768px ou mais), o teclado foi reorganizado em uma grade única de 7 colunas, com a memória (MC, MR, M+, M-) numa linha só e os blocos científico e numérico com o mesmo topo e a mesma base (CALC-16). Essa posição é dada pelo CSS (`grid-area` em `css/teclado.css`).

A ordem do HTML continua a mesma: o bloco científico (memória primeiro) vem antes do numérico, e o DOM não muda. Por isso, no desktop, a tecla Tab percorre o DOM e não a ordem visual. Por exemplo, o Tab sai da linha da memória (topo à direita) e vai para x², no topo à esquerda.

## Decisão

- No desktop, a ordem de tabulação segue a ordem do DOM e pode diferir da ordem visual. Isso está aprovado para a entrega do CALC-16.
- No mobile (abaixo de 768px), a ordem do DOM é a da tela e a de tabulação, como antes.
- A ordem do DOM não muda, para não alterar o layout mobile nem as ações, os ids e os `data-*`.

## Alternativas descartadas

- **Reordenar o DOM** para seguir a ordem visual: mudaria o layout mobile, que precisa ficar idêntico abaixo de 768px.
- **Um único contêiner para as teclas**: mudaria o HTML e o contrato de `src/keypad.js`. Fica como evolução (ver CALC-19).

## Consequências

- Usuários de teclado no desktop percorrem os botões numa ordem diferente da visual. Isso é uma dívida de acessibilidade registrada.
- A correção fica no CALC-19, que deve escolher entre um grupo de memória próprio ou uma ordem de tabulação separada para o desktop.
- O comentário no topo de `src/keypad.js` não afirma que a ordem na tela é a ordem de tabulação no desktop.
