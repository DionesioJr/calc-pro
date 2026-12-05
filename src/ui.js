"use strict";

// Interface: desenha o visor e os indicadores a partir do estado, controla o painel do histórico no mobile e a legenda de atalhos no desktop.
// Tamanhos menores que o padrão de 64px do .display (css/display.css), do maior para o menor.
// O 64px é o padrão; se o texto não cabe na largura do visor, a fonte passa a 48px e depois a 40px.
const DISPLAY_FONT_CLASSES = ["display-48", "display-40"];

// Ids das ações binárias (+, −, ×, ÷, xʸ), tiradas do registro ACTIONS: dizem só quais botões são operadores, não fazem conta.
const BINARY_ACTION_IDS = new Set(ACTIONS.filter((action) => action.type === "binary").map((action) => action.id));

let display = null;
// Linha de expressão acima do visor (CALC-11): fica fora da região aria-live do visor, para não ser anunciada a cada tecla.
let expressionLine = null;
let calculatorElement = null;
let historyOpen = null;
let historyPanel = null;
let historyClose = null;
// Legenda de atalhos (CALC-18): começa recolhida; o botão do título mostra e esconde a lista.
let shortcutsToggle = null;
let shortcutsBody = null;
let shortcutsOpen = false;
let memoryIndicator = null;
let parenIndicator = null;
let parenSymbols = null;
let parenText = null;
let angleUnitButton = null;
// Tecla 2nd (CALC-69) e os botões que têm função secundária: rótulo e nome acessível trocam enquanto a 2nd estiver ativa.
let secondaryToggle = null;
let secondaryButtons = [];
// Texto visível e nome do botão DEG/RAD: o rótulo acessível diz a unidade atual e a próxima.
const ANGLE_UNITS = {
  deg: { label: "DEG", name: "graus", next: "radianos" },
  rad: { label: "RAD", name: "radianos", next: "graus" },
};
// Botões de operador (destacados enquanto a operação espera o segundo número).
let operatorButtons = [];

// Liga a interface ao documento: visor, indicadores, botões de operador e o painel do histórico (abrir, fechar, desktop).
function bindUi(doc, win) {
  display = doc.getElementById("display");
  expressionLine = doc.getElementById("live-expression");
  calculatorElement = doc.getElementById("calculator");
  historyOpen = doc.getElementById("history-open");
  historyPanel = doc.getElementById("history-panel");
  historyClose = doc.getElementById("history-close");
  shortcutsToggle = doc.getElementById("shortcuts-toggle");
  shortcutsBody = doc.getElementById("shortcuts-body");
  memoryIndicator = doc.getElementById("memory-indicator");
  parenIndicator = doc.getElementById("paren-indicator");
  parenSymbols = doc.getElementById("paren-symbols");
  parenText = doc.getElementById("paren-text");
  angleUnitButton = doc.getElementById("angle-unit");
  secondaryToggle = doc.getElementById("secondary-toggle");

  // Nome primário de cada botão com função secundária: o aria-label que keypad.js gerou (ou o rótulo visível, se não houver).
  secondaryButtons = ACTIONS.filter((action) => action.secondary !== undefined)
    .map((action) => {
      const button = doc.getElementById(action.buttonId);
      return button ? { action, button, primaryAriaLabel: button.getAttribute("aria-label") } : null;
    })
    .filter((item) => item !== null);

  // Botões do teclado numérico, mais o xʸ (que fica fora do teclado): operadores binários com destaque pendente.
  const keypad = doc.querySelector(".keypad");
  const buttons = keypad ? Array.from(keypad.querySelectorAll("button")) : [];
  operatorButtons = buttons.filter((button) => BINARY_ACTION_IDS.has(button.dataset.action));
  const powerButton = doc.getElementById("power-button");
  if (powerButton) {
    operatorButtons.push(powerButton);
  }

  // Mobile: o histórico vira painel em tela cheia, aberto pelo botão Histórico e fechado pelo × ou por Escape.
  if (historyOpen) {
    historyOpen.addEventListener("click", showHistoryPanel);
  }
  if (historyClose) {
    historyClose.addEventListener("click", hideHistoryPanel);
  }

  // Legenda de atalhos: começa recolhida, como no HTML, e o botão alterna entre aberta e fechada (clique, Enter ou Espaço).
  if (shortcutsToggle) {
    shortcutsToggle.addEventListener("click", () => setShortcutsOpen(!shortcutsOpen));
  }
  setShortcutsOpen(false);

  // A largura do visor muda com a janela (e com o ponto de quebra mobile/desktop): a fonte é recalculada.
  if (win && typeof win.addEventListener === "function") {
    win.addEventListener("resize", fitDisplay);
  }

  // Ao passar para o desktop, o histórico volta a ser coluna ao lado: se o painel estava aberto, fecha para
  // não deixar a calculadora inerte.
  if (win && typeof win.matchMedia === "function") {
    const desktopQuery = win.matchMedia("(min-width: 768px)");
    if (desktopQuery && typeof desktopQuery.addEventListener === "function") {
      desktopQuery.addEventListener("change", (event) => {
        if (event.matches) {
          hideHistoryPanel();
        }
      });
    }
  }
}

// Escolhe a maior fonte em que o texto cabe em uma linha na largura do visor. Mede o próprio elemento: scrollWidth
// maior que clientWidth quer dizer que o texto estourou. Se nem 40px cabe, fica em 40px e o CSS corta com reticências.
function fitDisplay() {
  if (!display) {
    return;
  }
  for (const className of [null, ...DISPLAY_FONT_CLASSES]) {
    // Cada passo tem uma só classe de tamanho: tira a do passo anterior antes de pôr a próxima.
    display.classList.remove(...DISPLAY_FONT_CLASSES);
    if (className !== null) {
      display.classList.add(className);
    }
    if (display.scrollWidth <= display.clientWidth) {
      return;
    }
  }
}

// Desenha o visor e os indicadores a partir do estado recebido (quem chama guarda o estado).
function render(state) {
  if (display) {
    display.textContent = state.current;
    fitDisplay();
  }

  // Linha de expressão (CALC-11): o texto vem do motor (liveExpression); aqui só se desenha. Escondida quando vazia.
  if (expressionLine) {
    const text = liveExpression(state);
    expressionLine.textContent = text;
    expressionLine.hidden = text === "";
  }

  // Operador destacado (aria-pressed="true", estilizado no CSS): só enquanto o segundo número não começou.
  // ʸ√x (2nd do xʸ, CALC-71) é o operador pendente da tecla xʸ, então destaca essa tecla.
  const pendingOperator = state.waitingForOperand ? trailingOperator(state) : null;
  const selectedOperator = pendingOperator === "root" ? "power" : pendingOperator;
  for (const button of operatorButtons) {
    button.setAttribute("aria-pressed", String(button.dataset.action === selectedOperator));
  }

  // Tecla 2nd: aria-pressed="true" (estilizado no CSS) enquanto ativa. Os botões com função secundária mostram o rótulo dela nesse caso.
  if (secondaryToggle) {
    secondaryToggle.setAttribute("aria-pressed", String(state.secondary));
  }
  for (const { action, button, primaryAriaLabel } of secondaryButtons) {
    const label = state.secondary ? action.secondary.label : action.label;
    const name = state.secondary ? action.secondary.ariaLabel : (primaryAriaLabel ?? action.label);
    button.textContent = label;
    button.setAttribute("aria-label", name);
  }

  // Indicador de memória: visível só enquanto houver valor guardado.
  if (memoryIndicator) {
    memoryIndicator.hidden = state.memory === 0;
  }

  // Unidade angular: o botão DEG/RAD mostra a unidade atual o tempo todo, e o rótulo acessível diz a atual e a próxima.
  if (angleUnitButton) {
    const unit = ANGLE_UNITS[state.angleUnit];
    angleUnitButton.textContent = unit.label;
    angleUnitButton.setAttribute("aria-label", `${unit.label} (${unit.name}), trocar para ${unit.next}`);
  }

  // Indicador de parênteses: visível só com grupo aberto. Os "(" aparecem no visor da linha e o texto vai para o leitor de tela.
  if (parenIndicator) {
    const depth = openDepth(state);
    parenIndicator.hidden = depth === 0;
    if (parenSymbols) {
      parenSymbols.textContent = OPEN_PAREN.repeat(depth);
    }
    if (parenText) {
      parenText.textContent = depth === 1 ? "1 parêntese aberto" : `${depth} parênteses abertos`;
    }
  }
}

// Painel do histórico (mobile). Enquanto aberto, a calculadora fica inerte: foco e toque não chegam aos botões.
function isHistoryPanelShown() {
  return historyPanel !== null && historyPanel.classList.contains("is-open");
}

function showHistoryPanel() {
  if (!historyPanel) {
    return;
  }
  historyPanel.classList.add("is-open");
  if (calculatorElement) {
    calculatorElement.inert = true;
  }
  if (historyOpen) {
    historyOpen.setAttribute("aria-expanded", "true");
  }
  if (historyClose) {
    historyClose.focus();
  }
}

// Legenda de atalhos: aria-expanded e hidden andam juntos, para o leitor de tela e a árvore de acessibilidade verem o mesmo estado.
function setShortcutsOpen(open) {
  shortcutsOpen = open;
  if (shortcutsToggle) {
    shortcutsToggle.setAttribute("aria-expanded", String(open));
  }
  if (shortcutsBody) {
    shortcutsBody.hidden = !open;
  }
}

// Fecha o painel e devolve o foco ao botão Histórico, de onde o usuário veio.
function hideHistoryPanel() {
  if (!historyPanel || !isHistoryPanelShown()) {
    return;
  }
  historyPanel.classList.remove("is-open");
  if (calculatorElement) {
    calculatorElement.inert = false;
  }
  if (historyOpen) {
    historyOpen.setAttribute("aria-expanded", "false");
    historyOpen.focus();
  }
}
