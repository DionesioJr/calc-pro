// Testes do CALC-10: título "Calculadora" no painel da calculadora, contorno/sombra nos dois painéis
// e paleta sem cores novas. Sem dependências: rodar com `npm test` (node --test, Node 18+).

import { describe, test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const HTML_SOURCE = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");

// Os arquivos de css/ na ordem em que index.html os carrega: essa ordem é a cascata.
const CSS_FILES = ["tema.css", "display.css", "teclado.css", "historico.css"].map((name) =>
  fs.readFileSync(path.join(ROOT, "css", name), "utf8"),
);
const TEMA_CSS = fs.readFileSync(path.join(ROOT, "css", "tema.css"), "utf8");
const CSS_SOURCE = CSS_FILES.join("\n");

// Cores já usadas na versão atual da paleta (inclui o laranja escuro dos estados pressionado/hover
// e o vermelho #b3261e do botão de apagar, já documentado em teclado.css).
const PALETTE = ["#000000", "#333333", "#686868", "#a5a5a5", "#ffffff", "#ff9f0a", "#b35c00", "#b3261e"];

function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// Valor da propriedade no seletor exato (ex.: ".history"), pegando a última regra que a declara, como a cascata faz.
function propValue(selector, prop) {
  const rule = new RegExp(`(?:^|[\\s}])${escapeRegex(selector)}\\s*\\{([^}]*)\\}`, "g");
  let value;
  for (const match of CSS_SOURCE.matchAll(rule)) {
    const decl = new RegExp(`(?:^|[\\s;])${escapeRegex(prop)}:\\s*([^;]+);`, "g");
    for (const found of match[1].matchAll(decl)) value = found[1].trim();
  }
  return value;
}

describe("CALC-10: título da calculadora", () => {
  test('o painel da calculadora tem um h2 com o texto exato "Calculadora"', () => {
    const main = HTML_SOURCE.match(/<main[\s\S]*?<\/main>/)[0];
    assert.match(main, /<h2 id="calculator-title" class="calculator-title">Calculadora<\/h2>/);
  });

  test("o título da calculadora aparece uma única vez no HTML (id não duplicado)", () => {
    assert.equal(HTML_SOURCE.match(/id="calculator-title"/g).length, 1);
  });

  test('o título "Histórico" mantém o texto exatamente igual', () => {
    assert.match(HTML_SOURCE, /<h2 id="history-title" class="history-title">Histórico<\/h2>/);
  });

  test('o título da calculadora usa a mesma tag e as mesmas propriedades de fonte do "Histórico"', () => {
    assert.match(HTML_SOURCE, /<h2 id="calculator-title"/);
    for (const prop of ["font-size", "font-weight"]) {
      assert.equal(propValue(".calculator-title", prop), propValue(".history-title", prop), `${prop} diferente`);
    }
    assert.equal(propValue(".calculator-title", "font-size"), "1rem");
    assert.equal(propValue(".calculator-title", "font-weight"), "600");
    // Nenhum dos dois declara font-family: ambos herdam do body. A igualdade acima seria vazia se isso não fosse verdade.
    assert.equal(propValue(".calculator-title", "font-family"), undefined);
    assert.equal(propValue(".history-title", "font-family"), undefined);
    assert.match(TEMA_CSS, /body\s*\{[^}]*font-family:/);
  });

  test("o título da calculadora nunca é escondido com clip, nem no mobile nem no desktop", () => {
    assert.doesNotMatch(TEMA_CSS, /\.calculator-title\s*\{[^}]*clip:/);
  });

  test("o título fica dentro da linha de status, em fluxo, e nunca é posicionado de forma absoluta", () => {
    assert.match(HTML_SOURCE, /<div class="status">\s*<h2 id="calculator-title"/);
    assert.doesNotMatch(TEMA_CSS, /\.calculator-title\s*\{[^}]*position:\s*absolute/);
  });

  test("o título encolhe e corta com reticências em vez de sobrepor os indicadores da linha de status", () => {
    assert.equal(propValue(".calculator-title", "flex"), "1 1 auto");
    assert.equal(propValue(".calculator-title", "min-width"), "0");
    assert.equal(propValue(".calculator-title", "text-overflow"), "ellipsis");
  });

  test("no mobile o título continua visível na linha de status e não entra no cálculo de --cell, para os botões não mudarem de tamanho", () => {
    const mobile = TEMA_CSS.match(/@media \(max-width: 767px\) \{[\s\S]*$/)[0];
    assert.doesNotMatch(mobile, /\.calculator-title\s*\{[^}]*display:\s*none/);
    assert.doesNotMatch(CSS_SOURCE, /\.calculator-title\s*\{[^}]*display:\s*none/);
    assert.doesNotMatch(TEMA_CSS, /--title-height/);
    assert.match(TEMA_CSS, /var\(--display-min\)\s*-\s*var\(--status-height\)\)\s*\/\s*5\)/);
  });

  test("no mobile o título recua para depois do botão Histórico, que é absoluto no canto superior esquerdo", () => {
    const mobile = TEMA_CSS.match(/@media \(max-width: 767px\) \{[\s\S]*$/)[0];
    assert.match(mobile, /\.calculator-title\s*\{[^}]*margin-left:\s*6\.5rem/);
    assert.match(HTML_SOURCE, /<button type="button" id="history-open" class="history-open"/);
  });
});

describe("CALC-10: contorno ou sombra nos dois painéis", () => {
  test("o contêiner da calculadora tem box-shadow diferente de none", () => {
    const value = propValue(".calculator", "box-shadow");
    assert.ok(value && value !== "none", `box-shadow de .calculator: ${value}`);
  });

  test("o contêiner do histórico tem box-shadow diferente de none", () => {
    const value = propValue(".history", "box-shadow");
    assert.ok(value && value !== "none", `box-shadow de .history: ${value}`);
  });
});

describe("CALC-10: paleta inalterada", () => {
  test("todas as cores hex do CSS já estavam na paleta atual", () => {
    const colors = CSS_SOURCE.match(/#[0-9a-fA-F]{3,6}\b/g) ?? [];
    const unknown = colors.filter((color) => !PALETTE.includes(color.toLowerCase()));
    assert.deepEqual(unknown, []);
  });

  test("as sombras não criam cor nova com transparência (rgba)", () => {
    assert.doesNotMatch(CSS_SOURCE, /rgba?\(/);
  });
});
