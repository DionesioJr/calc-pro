// Teclado da calculadora (CALC-59): gera a linha de funções (.scientific) e o teclado numérico (.keypad) a partir do registro ACTIONS (calculator.js).
// Este módulo decide a ordem do DOM, a classe CSS e o aria-label de cada botão. A ordem do DOM é a da tela só no mobile.
// No desktop (768px ou mais) o CSS posiciona as teclas numa grade (css/teclado.css), e a ordem de tabulação segue o DOM, não a tela (docs/adr/0001-teclado-desktop-por-grade-css.md).
// Tipo, rótulo, id (buttonId) e data-value/data-action vêm do registro, então o símbolo do botão não é repetido aqui.
// Script clássico, carregado depois de calculator.js (usa ACTIONS, ACTION_BY_ID e datasetOf de lá). Sem import/export.

const DIGIT_CLASS = "btn btn-digit";

// Linha de funções, na ordem do DOM (que é a ordem da tela no mobile). aria-label é o nome completo para leitor de tela; sem ele, o rótulo visível serve.
const FUNCTION_ROW = [
  { id: "memory-clear", className: "memory-clear", ariaLabel: "Limpar memória (MC)" },
  { id: "memory-recall", className: "memory-recall", ariaLabel: "Recuperar memória (MR)" },
  { id: "memory-add", className: "memory-add", ariaLabel: "Somar à memória (M+)" },
  { id: "memory-subtract", className: "memory-subtract", ariaLabel: "Subtrair da memória (M-)" },
  { id: "square", className: "square-add", ariaLabel: "Elevar ao quadrado (x²)" },
  { id: "log", className: "log-button", ariaLabel: "Logaritmo na base 10 (log)" },
  { id: "ln", className: "ln-add", ariaLabel: "Logaritmo natural (ln)" },
  { id: "sine", className: "sine-add", ariaLabel: "Seno (sen)" },
  { id: "cos", className: "cos-add", ariaLabel: "Cosseno (cos)" },
  { id: "tan", className: "tan-add", ariaLabel: "Tangente (tan)" },
  { id: "power", className: "power-add", ariaLabel: "Elevar à potência (xʸ)" },
  { id: "pi", className: "pi-add", ariaLabel: "Inserir pi (π)" },
  { id: "euler", className: "e-add", ariaLabel: "Inserir número de Euler (e)" },
  { id: "exp", className: "exp-add", ariaLabel: "Expoente de base 10 (EXP, ×10ˣ)" },
  { id: "inverse", className: "inverse-add", ariaLabel: "Inverso (1/x)" },
  { id: "factorial", className: "factorial-add", ariaLabel: "Fatorial (x!)" },
  { id: "sqrt", className: "sqrt-add", ariaLabel: "Raiz quadrada (√x)" },
  { id: "open-paren", className: "paren-add", ariaLabel: "Abrir parêntese (" },
  { id: "close-paren", className: "paren-add", ariaLabel: "Fechar parêntese )" },
  { id: "ans", className: "ans-add", ariaLabel: "Último resultado (Ans)" },
];

// Teclado numérico, linha a linha (4 colunas no CSS): 20 botões. O ⌫ fica no fim, para não deslocar os demais.
// O aria-label contém o símbolo visível (WCAG 2.5.3): quem usa controle por voz fala o que está escrito no botão.
const KEYPAD = [
  { id: "all-clear", className: "btn btn-function btn-all-clear", ariaLabel: "Limpar (AC)" },
  { id: "toggle-sign", className: "btn btn-function", ariaLabel: "Inverter sinal (+/-)" },
  { id: "percent", className: "btn btn-function", ariaLabel: "Porcentagem (%)" },
  { id: "divide", className: "btn btn-operator", ariaLabel: "Dividir (÷)" },
  { id: "7", className: DIGIT_CLASS },
  { id: "8", className: DIGIT_CLASS },
  { id: "9", className: DIGIT_CLASS },
  { id: "multiply", className: "btn btn-operator", ariaLabel: "Multiplicar (×)" },
  { id: "4", className: DIGIT_CLASS },
  { id: "5", className: DIGIT_CLASS },
  { id: "6", className: DIGIT_CLASS },
  { id: "subtract", className: "btn btn-operator", ariaLabel: "Subtrair (−)" },
  { id: "1", className: DIGIT_CLASS },
  { id: "2", className: DIGIT_CLASS },
  { id: "3", className: DIGIT_CLASS },
  { id: "add", className: "btn btn-operator", ariaLabel: "Somar (+)" },
  { id: "0", className: "btn btn-digit btn-zero" },
  { id: ".", className: DIGIT_CLASS, ariaLabel: "Ponto decimal (.)" },
  { id: "equals", className: "btn btn-operator", ariaLabel: "Igual (=)" },
  { id: "backspace", className: "btn btn-function", ariaLabel: "Apagar último dígito (⌫, Backspace)" },
];

// Marcação de um botão: type, id (só se a ação tem buttonId), class, data-value ou data-action, aria-label (se houver), e o rótulo do registro.
function buttonMarkup(entry) {
  const action = ACTION_BY_ID.get(entry.id);
  if (action === undefined) {
    throw new Error(`teclado: ${entry.id} não existe no registro ACTIONS`);
  }
  const [name, value] = Object.entries(datasetOf(action))[0];
  const id = action.buttonId === undefined ? "" : ` id="${action.buttonId}"`;
  const ariaLabel = entry.ariaLabel === undefined ? "" : ` aria-label="${entry.ariaLabel}"`;
  return `<button type="button"${id} class="${entry.className}" data-${name}="${value}"${ariaLabel}>${action.label}</button>`;
}

// HTML das duas colunas do teclado, sem o contêiner: { scientific, keypad }.
function keypadMarkup() {
  return {
    scientific: FUNCTION_ROW.map(buttonMarkup).join(""),
    keypad: KEYPAD.map(buttonMarkup).join(""),
  };
}

// index.html traz as duas colunas vazias; esta função põe o markup gerado dentro delas. É o HTML que o navegador mostra,
// e os testes leem esse mesmo texto para conferir os botões.
function fillKeypadMarkup(html) {
  const { scientific, keypad } = keypadMarkup();
  return html
    .replace('<div class="scientific"></div>', () => `<div class="scientific">${scientific}</div>`)
    .replace('<div class="keypad"></div>', () => `<div class="keypad">${keypad}</div>`);
}

// Preenche as duas colunas do documento com o markup gerado. Chamado por start() em src/main.js, antes de ligar os eventos.
function renderKeypad(doc) {
  const { scientific, keypad } = keypadMarkup();
  const scientificElement = doc.querySelector(".scientific");
  if (scientificElement) {
    scientificElement.innerHTML = scientific;
  }
  const keypadElement = doc.querySelector(".keypad");
  if (keypadElement) {
    keypadElement.innerHTML = keypad;
  }
}

// Desktop (CALC-19): o Tab segue a ordem do DOM, e no desktop a grade científica e o teclado são duas colunas separadas.
// Por isso, a partir de 768px, bindDesktopKeypad põe os 40 botões no contêiner .keypad (classe teclado-unico, grade de 7 colunas),
// na ordem visual: de cima para baixo e, na mesma linha, da esquerda para a direita. Abaixo de 768px devolve a marcação de index.html.
// Quem chama é start() em src/main.js, uma vez, depois de renderKeypad.
const DESKTOP_QUERY = "(min-width: 768px)";

// Células de uma coluna do teclado, pela mesma regra de auto-placement do CSS: linha a linha, e o botão que não cabe na linha
// vai para a próxima. Devolve { row, column, span } por botão; column já está deslocada por columnOffset (a grade do desktop tem 7 colunas).
function placeCells(entries, columns, columnOffset) {
  const cells = [];
  let row = 1;
  let column = 1;
  for (const entry of entries) {
    const span = entry.className.split(" ").includes("btn-zero") ? 2 : 1;
    if (column + span - 1 > columns) {
      row += 1;
      column = 1;
    }
    cells.push({ row, column: columnOffset + column, span });
    column += span;
  }
  return cells;
}

// Liga o desktop ao documento: aplica a disposição de acordo com a largura atual e de novo sempre que ela cruzar 768px.
// Os botões são movidos (não recriados), então os ouvintes e os data-* de cada um continuam os mesmos.
function bindDesktopKeypad(doc, win) {
  const scientificElement = doc.querySelector(".scientific");
  const keypadElement = doc.querySelector(".keypad");
  if (!scientificElement || !keypadElement || !win || typeof win.matchMedia !== "function") {
    return;
  }
  const query = win.matchMedia(DESKTOP_QUERY);
  if (!query) {
    return;
  }

  // Botões na marcação de index.html, na ordem do registro: é a ordem do mobile e a que volta ao sair do desktop.
  const scientificButtons = Array.from(scientificElement.querySelectorAll("button"));
  const keypadButtons = Array.from(keypadElement.querySelectorAll("button"));
  if (scientificButtons.length !== FUNCTION_ROW.length || keypadButtons.length !== KEYPAD.length) {
    return;
  }

  // Cada botão com a sua célula na grade do desktop, em ordem visual (linha, depois coluna).
  // A grade científica ocupa as colunas 1 a 3, e o teclado as colunas 4 a 7.
  const visual = [
    ...placeCells(FUNCTION_ROW, 3, 0).map((cell, index) => ({ ...cell, button: scientificButtons[index] })),
    ...placeCells(KEYPAD, 4, 3).map((cell, index) => ({ ...cell, button: keypadButtons[index] })),
  ].sort((a, b) => a.row - b.row || a.column - b.column);

  let desktop = false;
  const apply = (matches) => {
    if (matches === desktop) {
      return;
    }
    // Mover um botão com o foco tira o foco do documento (o navegador o devolve ao body).
    // Por isso o foco é guardado antes e devolvido ao mesmo botão no fim: o próximo Tab segue a ordem da largura atual.
    const focado = doc.activeElement;
    desktop = matches;
    if (matches) {
      for (const cell of visual) {
        cell.button.style.gridRow = String(cell.row);
        cell.button.style.gridColumn = `${cell.column} / span ${cell.span}`;
        keypadElement.appendChild(cell.button);
      }
      keypadElement.classList.add("teclado-unico");
      scientificElement.style.display = "none";
    } else {
      for (const cell of visual) {
        cell.button.style.gridRow = "";
        cell.button.style.gridColumn = "";
      }
      // A ordem de index.html volta por inteiro: primeiro as funções saem de .keypad, depois o teclado é recolocado na ordem dele.
      for (const button of scientificButtons) {
        scientificElement.appendChild(button);
      }
      for (const button of keypadButtons) {
        keypadElement.appendChild(button);
      }
      keypadElement.classList.remove("teclado-unico");
      scientificElement.style.display = "";
    }
    if (focado && focado !== doc.body && typeof focado.focus === "function") {
      focado.focus({ preventScroll: true });
    }
  };

  apply(query.matches);
  if (typeof query.addEventListener === "function") {
    query.addEventListener("change", (event) => apply(event.matches));
  }
}
