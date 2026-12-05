# ADR 0001: ordem de tabulação do teclado no desktop (CALC-19)

- **Status:** substituída pela ADR `docs/adr/0001-teclado-desktop-por-grade-css.md` (CALC-21). Os blocos ficam empilhados na ordem do DOM, e a reorganização por JavaScript descrita abaixo saiu do código.
- **Tarefa:** CALC-19 (follow-up da CALC-16)

## Contexto

No desktop (768px ou mais) o Tab segue a ordem do DOM. Na marcação de `index.html`, a grade científica (`.scientific`) vem inteira antes do teclado numérico (`.keypad`, 4 colunas). Por isso o foco percorre toda a coluna esquerda antes de chegar ao AC, no canto superior direito, e não segue a disposição visual da tela.

As duas grades são contêineres separados. Com a marcação estática, um botão do teclado não consegue ficar entre dois botões científicos, então nenhuma ordem de DOM alcança a ordem visual.

A ficha (decisão de 03/12/2026) permite que, em 768px ou mais, o JavaScript reorganize os botões no DOM, inclusive reunindo-os num único contêiner. Abaixo de 768px a ordem do DOM fica exatamente a atual.

## Decisão

Em `src/keypad.js`, `bindDesktopKeypad` observa `(min-width: 768px)`:

- **A partir de 768px:** move os 40 botões para o `.keypad`, na ordem visual (de cima para baixo e, na mesma linha, da esquerda para a direita). Cada botão recebe `grid-row` e `grid-column` (a grade de 7 colunas: 3 científicas e 4 básicas, com o 0 ocupando duas). O `.scientific` fica escondido e o `.keypad` recebe a classe `teclado-unico`.
- **Abaixo de 768px:** devolve cada botão ao contêiner de origem, na ordem de `index.html`, e limpa as posições de grade.
- **Ao cruzar 768px** (nos dois sentidos), a disposição é refeita pelo ouvinte de mudança do `matchMedia`.

Os botões são movidos, não recriados, então os ouvintes e os `data-*` continuam os mesmos. Mover um botão com o foco tira o foco dele; por isso o botão focado é guardado antes de cada troca e recebe o foco de volta depois, e o próximo Tab segue a ordem da largura nova. Em `src/main.js`, o clique no teclado ignora os botões de função (que já têm ouvinte próprio), para que cada um aconteça uma vez só.

Em `css/teclado.css`, a grade de 7 colunas vale só para `.teclado-unico` no desktop. As funções que saem de `.scientific` recebem as mesmas regras visuais que tinham ali.

## Alternativas consideradas

- **A. Grade única com ordem intercalada na marcação estática.** Tab e leitura de tela ficam iguais à tela, sem JavaScript. Descartada, porque muda a ordem do Tab e a leitura de tela no mobile, o que a ficha proíbe.
- **B. Manter o DOM e tratar o Tab em JavaScript** (um `keydown` que move o foco para o vizinho visual). Descartada: sobrescreve o Tab nativo (Shift+Tab, foco visível, histórico de navegação) e cria um caminho de teclado que leitores de tela não anunciam. Mais código e mais risco.
- **C. `tabindex` positivo definido por JavaScript só no desktop.** Descartada: `tabindex` positivo é anti-padrão de acessibilidade. Com valores 1 a 39, os botões do teclado passam antes de 2nd, DEG e do resto da página.
- **D. Reorganizar o DOM com JavaScript só a partir de 768px (escolhida).** Mantém a marcação e a ordem do mobile, sem `tabindex`, e segue a permissão da ficha.

## Motivo

A opção D é a única que alcança as três condições da ficha ao mesmo tempo: a ordem do Tab segue a tela em 768px ou mais, a ordem abaixo de 768px não muda, e nenhum botão usa `tabindex` positivo. A reorganização é reversível (ao sair do desktop a marcação volta por inteiro) e os botões são movidos, então nenhuma função muda de botão.

O custo é o JavaScript que mexe no DOM em tempo de execução, e o CSS de desktop que replica as regras visuais das funções fora de `.scientific`. Os testes de `test/calculadora.test.js` (CALC-19) cobrem a ordem, a volta ao mobile, a troca de largura, o clique nos botões e a ausência de `tabindex` positivo.

## Consequências

- A ordem do Tab no desktop segue a grade, e a ordem do mobile continua a de `index.html`.
- Sem JavaScript, o desktop mostra a marcação original (funções acima, teclado abaixo), como antes desta mudança.
- Qualquer nova função em `.scientific` precisa de regra CSS também no bloco `.teclado-unico > button:where(:not(.btn))` do desktop, para ficar igual dentro e fora da reorganização. O `:where()` tem especificidade zero, então a regra mantém a mesma cascata de `.scientific > button` (inclusive o destaque de `xʸ` com `aria-pressed`).
- A ficha cita a "opção C do parecer de arquitetura". O parecer não está anexado à tarefa. A alternativa C deste ADR é o `tabindex` positivo, que o parecer descartou; a decisão aqui segue a ficha e a permissão dela para reorganizar o DOM.
