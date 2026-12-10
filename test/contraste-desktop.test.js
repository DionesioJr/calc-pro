// Testes do CALC-26: contraste WCAG 2.2 AA calculado a partir das cores declaradas no CSS (não medido no navegador),
// e estado pressionado das teclas selecionadas sem escurecimento, que deixaria o texto laranja abaixo de 4,5:1.
// Sem dependências: rodar com `npm test` (node --test, Node 18+).

import { describe, test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const CSS_SOURCE = ["tema.css", "display.css", "teclado.css", "historico.css"]
  .map((name) => fs.readFileSync(path.join(ROOT, "css", name), "utf8"))
  .join("\n");
const TECLADO_CSS = fs.readFileSync(path.join(ROOT, "css", "teclado.css"), "utf8");
const DISPLAY_CSS = fs.readFileSync(path.join(ROOT, "css", "display.css"), "utf8");

const TEXTO_MIN = 4.5;
const NAO_TEXTO_MIN = 3;

function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// Último valor declarado da propriedade no seletor exato, como a cascata faz (mesma regra de identidade-visual.test.js).
// Lê listas de seletores separadas por vírgula (ex.: `.a:focus-visible, .b:focus-visible { ... }`), sem comentários.
function declared(selector, prop) {
  const semComentarios = CSS_SOURCE.replace(/\/\*[\s\S]*?\*\//g, "");
  const regra = /([^{}]*)\{([^{}]*)\}/g;
  let value;
  for (const match of semComentarios.matchAll(regra)) {
    const seletores = match[1].split(",").map((s) => s.trim());
    if (!seletores.includes(selector)) continue;
    const decl = new RegExp(`(?:^|[\\s;])${escapeRegex(prop)}:\\s*([^;]+);`, "g");
    for (const found of match[2].matchAll(decl)) value = found[1].trim();
  }
  return value;
}

function cor(selector, prop) {
  const value = declared(selector, prop);
  const hex = value?.match(/#[0-9a-fA-F]{6}\b/)?.[0];
  assert.ok(hex, `${selector} sem ${prop} em hexadecimal (valor: ${value})`);
  return hex;
}

// Luminância relativa do WCAG 2.2 (sRGB linearizado).
function luminancia(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function razao(a, b) {
  const [claro, escuro] = [luminancia(a), luminancia(b)].sort((x, y) => y - x);
  return (claro + 0.05) / (escuro + 0.05);
}

// Cor como o filtro brightness(0,8) a deixa: cada canal vezes 0,8.
function escurecida(hex) {
  const canais = [1, 3, 5].map((i) =>
    Math.round(parseInt(hex.slice(i, i + 2), 16) * 0.8).toString(16).padStart(2, "0"),
  );
  return `#${canais.join("")}`;
}

function afirmaRazao(texto, fundo, minimo, rotulo) {
  const valor = razao(texto, fundo);
  assert.ok(valor >= minimo, `${rotulo}: ${texto} sobre ${fundo} dá ${valor.toFixed(2)}:1, abaixo de ${minimo}:1`);
}

describe("CALC-26: contraste do texto (4,5:1 no mínimo)", () => {
  const PAINEL = cor(".calculator", "background");

  test("visor e indicadores (M, parênteses, título) sobre o preto do painel", () => {
    afirmaRazao(cor(".display", "color"), PAINEL, TEXTO_MIN, "visor");
    afirmaRazao(cor(".memory-indicator", "color"), PAINEL, TEXTO_MIN, "indicador M");
    afirmaRazao(cor(".paren-indicator", "color"), PAINEL, TEXTO_MIN, "indicador de parênteses");
    afirmaRazao(cor(".calculator-title", "color"), PAINEL, TEXTO_MIN, "título");
  });

  test("2nd, DEG e a linha de expressão sobre o preto do painel", () => {
    afirmaRazao(cor(".secondary-toggle", "color"), PAINEL, TEXTO_MIN, "2nd");
    afirmaRazao(cor(".angle-unit", "color"), PAINEL, TEXTO_MIN, "DEG");
    afirmaRazao(cor(".live-expression", "color"), PAINEL, TEXTO_MIN, "expressão");
  });

  test("teclas: cada tipo de tecla tem texto de pelo menos 4,5:1 com o próprio fundo", () => {
    for (const tipo of [".btn-digit", ".btn-function", ".btn-operator"]) {
      afirmaRazao(cor(tipo, "color"), cor(tipo, "background"), TEXTO_MIN, tipo);
    }
  });

  test("o AC (btn-all-clear) não declara cor própria: herda o estilo de .btn-function, então o contraste dele é o da função", () => {
    assert.equal(declared(".btn-all-clear", "background"), undefined);
    assert.equal(declared(".btn-all-clear", "color"), undefined);
    assert.equal(cor(".btn-function", "color"), "#000000");
    assert.equal(cor(".btn-function", "background"), "#a5a5a5");
    afirmaRazao(cor(".btn-function", "color"), cor(".btn-function", "background"), TEXTO_MIN, "AC (btn-function)");
  });

  test("linha da memória: MC, MR, M+ e M- com o mesmo fundo 333333 e texto ffffff (branco sobre 333333 dá cerca de 12,6:1)", () => {
    const seletor = ".memory > button";
    afirmaRazao(cor(seletor, "color"), cor(seletor, "background"), TEXTO_MIN, "teclas da memória");
    assert.equal(cor(seletor, "background"), "#333333");
    assert.equal(cor(seletor, "color"), "#ffffff");
    assert.ok(Math.abs(razao("#ffffff", "#333333") - 12.6) < 0.1);
    // Nenhuma tecla da memória redefine fundo, texto ou contorno no próprio seletor de classe.
    assert.doesNotMatch(TECLADO_CSS, /\.memory-(clear|recall|add|subtract)\s*\{[^}]*(background|color|border:|border-color|border-width)/);
  });

  test("histórico: título, texto vazio, confirmação, atalhos, expressão e resultado sobre o preto do painel (o item não tem fundo em repouso, CALC-37)", () => {
    const PRETO_HISTORICO = cor(".history", "background");
    afirmaRazao(cor(".history-title", "color"), PRETO_HISTORICO, TEXTO_MIN, "título do histórico");
    afirmaRazao(cor(".history-empty", "color"), PRETO_HISTORICO, TEXTO_MIN, "histórico vazio");
    afirmaRazao(cor(".history-confirm-text", "color"), PRETO_HISTORICO, TEXTO_MIN, "confirmação de limpar");
    afirmaRazao(cor(".shortcuts", "color"), PRETO_HISTORICO, TEXTO_MIN, "atalhos");
    afirmaRazao(cor(".shortcuts kbd", "color"), PRETO_HISTORICO, TEXTO_MIN, "tecla dos atalhos");
    assert.equal(declared(".history-item", "background"), "transparent", "em repouso o item é transparente; o #333333 só vem no hover");
    afirmaRazao(cor(".history-expression", "color"), PRETO_HISTORICO, TEXTO_MIN, "expressão do item do histórico");
    afirmaRazao(cor(".history-result", "color"), PRETO_HISTORICO, TEXTO_MIN, "resultado do item do histórico");
  });

  test("estados selecionados (2nd ativa, operador pendente, xʸ destacado): laranja sobre branco", () => {
    const seletores = [
      '.secondary-toggle[aria-pressed="true"]',
      '.btn-operator[aria-pressed="true"]',
      '.power-add[aria-pressed="true"]',
    ];
    for (const seletor of seletores) {
      afirmaRazao(cor(seletor, "color"), cor(seletor, "background"), TEXTO_MIN, seletor);
    }
  });
});

describe("CALC-26: contorno de foco e estados (3:1 no mínimo)", () => {
  const PAINEL = cor(".calculator", "background");

  test("contorno de foco das teclas, do 2nd/DEG e dos botões de memória contra o preto vizinho", () => {
    const seletores = [
      ".btn:focus-visible",
      ".secondary-toggle:focus-visible",
      ".angle-unit:focus-visible",
      ".memory-add:focus-visible",
      ".memory > button:focus-visible",
      ".scientific > button:focus-visible",
    ];
    for (const seletor of seletores) {
      afirmaRazao(cor(seletor, "outline"), PAINEL, NAO_TEXTO_MIN, seletor);
    }
  });

  test("contorno de foco do histórico (itens, lista e texto vazio) contra o preto do painel", () => {
    const PRETO_HISTORICO = cor(".history", "background");
    for (const seletor of [".history-item:focus-visible", ".history-list:focus-visible", ".history-empty:focus-visible"]) {
      afirmaRazao(cor(seletor, "outline"), PRETO_HISTORICO, NAO_TEXTO_MIN, seletor);
    }
  });

  test("fundo de cada estado selecionado contra o preto vizinho", () => {
    const seletores = [
      '.secondary-toggle[aria-pressed="true"]',
      '.btn-operator[aria-pressed="true"]',
      '.power-add[aria-pressed="true"]',
    ];
    for (const seletor of seletores) {
      afirmaRazao(cor(seletor, "background"), PAINEL, NAO_TEXTO_MIN, `fundo de ${seletor}`);
    }
  });
});

describe("CALC-26: estado pressionado das teclas selecionadas", () => {
  test("a regra de :active de tecla selecionada não aplica brightness (filter: none)", () => {
    assert.match(
      TECLADO_CSS,
      /\.btn\[aria-pressed="true"\]:active,\s*\.btn\[aria-pressed="true"\]\.is-pressed,\s*\.power-add\[aria-pressed="true"\]:active\s*\{\s*filter:\s*none;\s*\}/,
    );
    assert.match(DISPLAY_CSS, /\.secondary-toggle\[aria-pressed="true"\]:active\s*\{\s*filter:\s*none;\s*\}/);
  });

  test("o motivo da regra: com brightness(0,8) o laranja sobre branco ficaria abaixo de 4,5:1", () => {
    const laranja = cor('.btn-operator[aria-pressed="true"]', "color");
    const fundo = cor('.btn-operator[aria-pressed="true"]', "background");
    assert.ok(razao(escurecida(laranja), escurecida(fundo)) < TEXTO_MIN);
  });
});
