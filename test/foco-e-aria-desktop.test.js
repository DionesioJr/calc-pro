// Testes do CALC-26: foco por teclado e rótulos ARIA, lidos do markup montado (index.html com o teclado gerado por keypad.js)
// e do código-fonte de src/ e css/. Não há navegador nem jsdom aqui: a árvore de acessibilidade real e a ordem de Tab
// no Chrome continuam pendentes (ver docs/relatorios/CALC-26-validacao-desktop.md).
// Sem dependências: rodar com `npm test` (node --test, Node 18+).

import { describe, test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const SRC_DIR = path.join(ROOT, "src");

function lerRaiz(...partes) {
  return fs.readFileSync(path.join(ROOT, ...partes), "utf8");
}

// src/ são scripts clássicos (sem import/export): calculator.js e keypad.js entram no mesmo escopo, como em keypad.test.js.
function carregarScripts(arquivos, nomes) {
  const codigo = arquivos.map((arquivo) => fs.readFileSync(path.join(SRC_DIR, arquivo), "utf8")).join("\n;\n");
  return new Function(`${codigo}\nreturn { ${nomes.join(", ")} };`)();
}
const { fillKeypadMarkup } = carregarScripts(["calculator.js", "keypad.js"], ["fillKeypadMarkup"]);

const HTML = fillKeypadMarkup(lerRaiz("index.html"));
const FONTES_JS = ["calculator.js", "history.js", "keypad.js", "ui.js", "keyboard.js", "main.js"]
  .map((arquivo) => fs.readFileSync(path.join(SRC_DIR, arquivo), "utf8"))
  .join("\n");
const KEYBOARD_JS = fs.readFileSync(path.join(SRC_DIR, "keyboard.js"), "utf8");
const UI_JS = fs.readFileSync(path.join(SRC_DIR, "ui.js"), "utf8");
const CALCULATOR_JS = fs.readFileSync(path.join(SRC_DIR, "calculator.js"), "utf8");
const CSS = ["tema.css", "display.css", "teclado.css", "historico.css"].map((arquivo) => lerRaiz("css", arquivo)).join("\n");
const CSS_SEM_COMENTARIOS = CSS.replace(/\/\*[\s\S]*?\*\//g, "");

// Classes de elementos criados por src/history.js em tempo de execução (não existem no HTML estático).
const CLASSES_DINAMICAS = ["history-item"];

// Botões do bloco científico não têm classe de foco própria: o contorno deles vem de `.scientific > button:focus-visible`.
const BLOCO_CIENTIFICO = HTML.match(/<div class="scientific">([\s\S]*?)<\/div>\s*<div class="memory">/)?.[1] ?? "";
const IDS_CIENTIFICOS = new Set(botoes(BLOCO_CIENTIFICO).map((botao) => atributo(botao.attrs, "id")));

// Aberturas de tag do HTML, na ordem do documento: nome da tag e a string de atributos.
function elementos(html) {
  return [...html.matchAll(/<([a-zA-Z][\w-]*)\b([^>]*)>/g)].map((m) => ({ tag: m[1].toLowerCase(), attrs: m[2] }));
}

function atributo(attrs, nome) {
  const m = attrs.match(new RegExp(`\\s${nome}="([^"]*)"`));
  return m ? m[1] : undefined;
}

// Cada botão com os atributos da abertura e o conteúdo até </button>.
function botoes(html) {
  return [...html.matchAll(/<button\b([^>]*)>([\s\S]*?)<\/button>/g)].map((m) => ({ attrs: m[1], conteudo: m[2] }));
}

// Elementos que recebem foco pela ordem de Tab: botões, inputs e qualquer elemento com tabindex.
function focaveis(html) {
  return elementos(html).filter((el) => ["button", "input", "select", "textarea", "a"].includes(el.tag) || atributo(el.attrs, "tabindex") !== undefined);
}

// Regras do CSS sem comentários: seletores separados por vírgula e o corpo da declaração.
const REGRAS = [...CSS_SEM_COMENTARIOS.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({
  seletores: m[1].split(",").map((seletor) => seletor.replace(/\s+/g, " ").trim()),
  corpo: m[2],
}));

// Há regra de :focus-visible com contorno para esse seletor, mesmo quando ele divide a regra com outros (lista separada por vírgula).
function temContornoDeFoco(seletor) {
  return REGRAS.some(
    (regra) =>
      regra.seletores.includes(seletor) && /outline\s*:/.test(regra.corpo) && !/outline\s*:\s*(none|0)\b/.test(regra.corpo),
  );
}

describe("CALC-26: foco por teclado (markup e código-fonte)", () => {
  test("todo elemento com tabindex tem valor válido (0 ou -1), e não há papel de botão em elemento que não é botão", () => {
    for (const el of elementos(HTML)) {
      const tabindex = atributo(el.attrs, "tabindex");
      if (tabindex !== undefined) {
        assert.ok(["0", "-1"].includes(tabindex), `<${el.tag}> com tabindex="${tabindex}"`);
      }
    }
    assert.doesNotMatch(HTML, /\srole="(button|link|checkbox)"/);
  });

  test("nenhum tabindex positivo, no HTML nem no código que monta e liga a página", () => {
    assert.doesNotMatch(HTML, /tabindex="[1-9]/);
    assert.doesNotMatch(FONTES_JS, /tabindex["'\s,:=]*["']?[1-9]/i);
  });

  test("visibility: hidden não aparece no CSS, e display: none só existe em elementos de mobile ou escondidos pelo atributo hidden", () => {
    assert.doesNotMatch(CSS_SEM_COMENTARIOS, /visibility\s*:\s*hidden/);
    // Lista fixa: qualquer seletor novo com display: none faz este teste falhar e precisa de revisão de foco.
    // .history e .history-open/.history-close são o desktop e o mobile do histórico; .shortcuts só some no celular.
    const seletores = [...CSS_SEM_COMENTARIOS.matchAll(/([^{}]+)\{[^{}]*\bdisplay\s*:\s*none/g)].map((m) =>
      m[1].replace(/\s+/g, " ").trim(),
    );
    assert.deepEqual(seletores, [
      ".shortcuts",
      ".history",
      ".history-open, .history-close",
      ".history-list[hidden]",
      ".history-actions[hidden], .history-confirm[hidden]",
      ".history-clear[hidden]",
    ]);
  });

  test("outline: none (ou 0) não aparece no CSS, então nenhum foco some sem substituto", () => {
    assert.doesNotMatch(CSS_SEM_COMENTARIOS, /outline\s*:\s*(none|0)\b/);
  });

  test("cada elemento focável do markup montado tem regra :focus-visible com contorno, e os itens do histórico também", () => {
    const semRegra = [];
    for (const el of focaveis(HTML)) {
      const classes = (atributo(el.attrs, "class") ?? "").split(/\s+/).filter(Boolean);
      const id = atributo(el.attrs, "id") ?? "(sem id)";
      const coberto =
        classes.some((classe) => temContornoDeFoco(`.${classe}:focus-visible`)) ||
        (el.tag === "button" && IDS_CIENTIFICOS.has(id) && temContornoDeFoco(".scientific > button:focus-visible"));
      if (!coberto) {
        semRegra.push(`<${el.tag} id="${id}" class="${classes.join(" ")}">`);
      }
    }
    for (const classe of CLASSES_DINAMICAS) {
      if (!temContornoDeFoco(`.${classe}:focus-visible`)) semRegra.push(`.${classe} (criado por history.js)`);
    }
    assert.deepEqual(semRegra, []);
  });

  test("Enter e Espaço: um único listener de keydown, que cancela o padrão ao tratar a tecla, e nenhuma ação em Espaço", () => {
    const listenersKeydown = FONTES_JS.match(/addEventListener\("keydown"/g) ?? [];
    assert.equal(listenersKeydown.length, 1);
    assert.match(KEYBOARD_JS, /addEventListener\("keydown"/);
    assert.match(KEYBOARD_JS, /event\.preventDefault\(\);/);
    // Espaço não é tecla de ação: o clique nativo do botão focado dispara a ação uma vez.
    assert.doesNotMatch(CALCULATOR_JS, /keys:\s*\[[^\]]*" "/);
    assert.doesNotMatch(KEYBOARD_JS, /" "|"Space"/);
  });

  test("ordem de Tab no DOM segue a ordem de leitura: 2nd, DEG, científico, memória, numérico, lista e Limpar histórico", () => {
    const marcas = [
      'id="secondary-toggle"',
      'id="angle-unit"',
      'id="square-button"',
      'id="memory-clear"',
      'id="memory-recall"',
      "btn-all-clear",
      'data-action="backspace"',
      'id="history-list"',
      'id="history-clear"',
    ];
    let anterior = -1;
    for (const marca of marcas) {
      const posicao = HTML.indexOf(marca);
      assert.ok(posicao >= 0, `${marca} não está no HTML montado`);
      assert.ok(posicao > anterior, `${marca} aparece antes do item anterior da ordem de leitura`);
      anterior = posicao;
    }
  });
});

describe("CALC-26: rótulos ARIA (markup e código-fonte)", () => {
  test("todo botão tem nome acessível: aria-label não vazio, texto visível ou title", () => {
    const semNome = botoes(HTML).filter(({ attrs, conteudo }) => {
      const label = (atributo(attrs, "aria-label") ?? "").trim();
      const texto = conteudo.replace(/<[^>]*>/g, "").trim();
      const title = (atributo(attrs, "title") ?? "").trim();
      return label === "" && texto === "" && title === "";
    });
    assert.equal(semNome.length, 0, `${semNome.length} botão(ões) sem nome acessível`);
  });

  test("visor é a única região viva: <output id=\"display\"> com aria-live=\"polite\", e nenhum código cria outra região de anúncio", () => {
    assert.match(HTML, /<output id="display" class="display" aria-live="polite">/);
    assert.deepEqual([...HTML.matchAll(/aria-live="([^"]+)"/g)].map((m) => m[1]), ["polite"]);
    assert.doesNotMatch(HTML, /\srole="(status|alert|log|timer)"/);
    assert.doesNotMatch(FONTES_JS, /setAttribute\(\s*["'](aria-live|role)["']/);
  });

  test("nomes do indicador de memória, do histórico e do botão Fechar histórico estão no markup", () => {
    assert.match(HTML, /<span class="sr-only">Memória com valor guardado<\/span>/);
    assert.match(HTML, /<span aria-hidden="true">M<\/span>/);
    assert.match(HTML, /<section class="history" id="history-panel" aria-labelledby="history-title">/);
    assert.match(HTML, /<h2 id="history-title" class="history-title">Histórico<\/h2>/);
    assert.match(HTML, /id="history-close" class="history-close" aria-label="Fechar histórico"/);
  });

  test("2nd e operadores: aria-pressed começa em false e é recalculado a cada desenho", () => {
    assert.match(HTML, /id="secondary-toggle"[^>]*aria-pressed="false"/);
    assert.ok(UI_JS.includes('setAttribute("aria-pressed", String(state.secondary))'));
    assert.ok(UI_JS.includes('setAttribute("aria-pressed", String(button.dataset.action === selectedOperator))'));
    // Operadores: os botões do teclado com ação binária, mais o xʸ (que fica fora do teclado).
    assert.ok(UI_JS.includes("BINARY_ACTION_IDS.has(button.dataset.action)"));
    assert.ok(UI_JS.includes('doc.getElementById("power-button")'));
  });

  test("Histórico: aria-expanded começa em false e vai a true ao abrir e volta a false ao fechar", () => {
    assert.match(HTML, /id="history-open"[^>]*aria-expanded="false"/);
    assert.ok(UI_JS.includes('historyOpen.setAttribute("aria-expanded", "true")'));
    assert.ok(UI_JS.includes('historyOpen.setAttribute("aria-expanded", "false")'));
  });
});
