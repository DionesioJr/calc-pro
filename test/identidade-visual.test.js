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

// Cores já usadas na versão atual da paleta (inclui o laranja escuro dos estados pressionado/hover).
// O vermelho #b3261e do AC foi removido na CALC-35: a paleta é preto, cinzas e laranja.
// #1c1c1e é o fundo do desktop (CALC-42).
const PALETTE = ["#000000", "#1c1c1e", "#333333", "#686868", "#a5a5a5", "#ffffff", "#ff9f0a", "#b35c00"];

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

// Blocos por faixa de largura: 768px a 899px (cartões separados) e a partir de 900px (painel único).
const TEMA_BASE = CSS_FILES[0].split("@media (min-width: 768px)")[0];
const TEMA_768 = CSS_FILES[0].split("@media (min-width: 768px)")[1].split("@media (min-width: 900px)")[0];
const TEMA_900 = CSS_FILES[0].split("@media (min-width: 900px)")[1].split("@media (max-width: 767px)")[0];
const HISTORICO_768 = CSS_FILES[3].split("@media (min-width: 768px)")[1].split("@media (min-width: 900px)")[0];
const HISTORICO_900 = CSS_FILES[3].split("@media (min-width: 900px)")[1].split("@media (max-width: 767px)")[0];
const SOMBRA_CARTAO = /box-shadow:\s*0 0 0 1px #333333, 0 8px 24px #000000;/;

describe("CALC-29: contorno, sombra e cantos do desktop", () => {
  test("entre 768px e 899px a calculadora e o histórico são cartões: cada um com a sua sombra e cantos arredondados", () => {
    assert.match(TEMA_BASE, /\.calculator\s*\{[^}]*box-shadow:\s*0 0 0 1px #333333, 0 8px 24px #000000;[^}]*\}/);
    assert.match(HISTORICO_768, /\.history\s*\{[^}]*box-shadow:\s*0 0 0 1px #333333, 0 8px 24px #000000;[^}]*\}/);
    assert.match(TEMA_768, /\.calculator\s*\{[^}]*border-radius:\s*1\.5rem;[^}]*\}/);
    assert.match(HISTORICO_768, /\.history\s*\{[^}]*border-radius:\s*1\.5rem;[^}]*\}/);
  });

  test("a partir de 900px o contorno e a sombra ficam só no painel externo (.layout), com a mesma aparência da calculadora de antes", () => {
    assert.match(TEMA_900, /\.layout\s*\{[^}]*box-shadow:\s*0 0 0 1px #333333, 0 8px 24px #000000;[^}]*\}/);
    assert.match(TEMA_900, /\.layout\s*\{[^}]*overflow:\s*clip;[^}]*\}/);
  });

  test("a partir de 900px a calculadora e o histórico não têm cantos nem sombra próprios", () => {
    assert.match(TEMA_900, /\.calculator\s*\{[^}]*border-radius:\s*0;[^}]*box-shadow:\s*none;[^}]*\}/);
    assert.match(HISTORICO_900, /\.history\s*\{[^}]*border-radius:\s*0;[^}]*box-shadow:\s*none;[^}]*\}/);
  });

  test("a partir de 900px uma linha de 1px #333333 separa as colunas, do topo à base do painel", () => {
    assert.match(HISTORICO_900, /\.history\s*\{[^}]*border-left:\s*1px solid #333333;[^}]*\}/);
    assert.match(HISTORICO_900, /\.history\s*\{[^}]*align-self:\s*stretch;[^}]*\}/);
  });

  test("a sombra do painel não aparece em nenhuma faixa mobile nem no bloco de 768px a 899px do .layout", () => {
    const mobile = CSS_FILES[0].match(/@media \(max-width: 767px\) \{[\s\S]*?\n\}/)[0];
    assert.doesNotMatch(mobile, SOMBRA_CARTAO);
    assert.doesNotMatch(TEMA_768.match(/\.layout\s*\{[^}]*\}/)?.[0] ?? "", SOMBRA_CARTAO);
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

// Luminosidade HSL de uma cor hex (0 a 1): (máximo + mínimo) / 2.
function hslLightness(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  return (Math.max(r, g, b) + Math.min(r, g, b)) / 2;
}

describe("CALC-42: fundo da página escurecido no desktop", () => {
  // A regra base de body vale de 768px para cima (as faixas de desktop não sobrescrevem o fundo).
  const BODY_DESKTOP = TEMA_BASE.match(/body\s*\{[^}]*\}/)[0];
  const BODY_MOBILE = CSS_FILES[0].match(/@media \(max-width: 767px\) \{[\s\S]*?\n\}/)[0].match(/body\s*\{[^}]*\}/)[0];

  test("o fundo do desktop é cinza escuro, com luminosidade HSL de no máximo 15% e diferente de #686868", () => {
    const color = BODY_DESKTOP.match(/background:\s*(#[0-9a-fA-F]{6});/)[1].toLowerCase();
    assert.notEqual(color, "#686868");
    assert.ok(hslLightness(color) <= 0.15, `luminosidade ${hslLightness(color)} acima de 15%`);
  });

  test("a cor do fundo do desktop está na paleta de identidade visual", () => {
    const color = BODY_DESKTOP.match(/background:\s*(#[0-9a-fA-F]{6});/)[1].toLowerCase();
    assert.ok(PALETTE.includes(color));
  });

  test("no mobile (até 767px) o fundo continua preto (#000000)", () => {
    assert.match(BODY_MOBILE, /background:\s*#000000;/);
  });
});

describe("CALC-35: sem vermelho na calculadora", () => {
  test("nenhum arquivo de css/ usa o vermelho antigo do AC (#b3261e)", () => {
    assert.doesNotMatch(CSS_SOURCE, /#b3261e/i);
  });
});
