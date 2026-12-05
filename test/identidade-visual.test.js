// Testes da identidade visual dos painéis (CALC-10): título "Calculadora" visível acima do visor e destaque sutil
// (box-shadow) nos dois painéis, sem alterar a paleta. Leitura por regex do HTML e do CSS-fonte.
// Sem dependências: rodar com `npm test` (node --test, Node 18+).

import { describe, test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const HTML_SOURCE = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
const TEMA_CSS = fs.readFileSync(path.join(ROOT, "css", "tema.css"), "utf8");
const HISTORICO_CSS = fs.readFileSync(path.join(ROOT, "css", "historico.css"), "utf8");

describe("CALC-10: título da calculadora", () => {
  test('o painel da calculadora tem um h2 com o texto exato "Calculadora"', () => {
    assert.match(HTML_SOURCE, /<main class="calculator"[\s\S]*?<h2 id="calculator-title" class="calculator-title">Calculadora<\/h2>/);
  });

  test('o título "Histórico" continua com o texto original', () => {
    assert.match(HTML_SOURCE, /<h2 id="history-title" class="history-title">Histórico<\/h2>/);
  });

  test("o título da calculadora usa o mesmo estilo de fonte do título do Histórico (1rem, peso 600, sem font-family)", () => {
    assert.match(TEMA_CSS, /\.calculator-title\s*\{[^}]*font-size:\s*1rem;[^}]*font-weight:\s*600;[^}]*\}/);
    assert.match(HISTORICO_CSS, /\.history-title\s*\{[^}]*font-size:\s*1rem;[^}]*font-weight:\s*600;[^}]*\}/);
    assert.doesNotMatch(TEMA_CSS, /\.calculator-title\s*\{[^}]*font-family:/);
    assert.doesNotMatch(HISTORICO_CSS, /\.history-title\s*\{[^}]*font-family:/);
  });

  test("o título da calculadora não é escondido por clip nem por position absolute", () => {
    assert.doesNotMatch(TEMA_CSS, /\.calculator-title\s*\{[^}]*(clip|position:\s*absolute)[^}]*\}/);
  });

  test("no mobile, o título fica oculto e não entra no cálculo de --cell, para os botões não mudarem de tamanho", () => {
    const mobile = TEMA_CSS.match(/@media \(max-width: 767px\) \{[\s\S]*$/)[0];
    assert.match(mobile, /\.calculator-title\s*\{\s*display:\s*none;\s*\}/);
    assert.doesNotMatch(TEMA_CSS, /--title-height/);
    assert.match(TEMA_CSS, /var\(--display-min\)\s*-\s*var\(--status-height\)\)\s*\/\s*5\)/);
  });
});

describe("CALC-10: destaque dos painéis com box-shadow", () => {
  test("o contêiner da calculadora tem box-shadow diferente de none no desktop", () => {
    assert.match(TEMA_CSS, /@media \(min-width: 768px\)[\s\S]*?\.calculator\s*\{[^}]*box-shadow:\s*(?!none)[^;]+;[^}]*\}/);
  });

  test("o contêiner do Histórico tem box-shadow diferente de none no desktop", () => {
    assert.match(HISTORICO_CSS, /@media \(min-width: 768px\)[\s\S]*?\.history\s*\{[^}]*box-shadow:\s*(?!none)[^;]+;[^}]*\}/);
  });

  test("a sombra usa só cores já presentes na paleta (sem cor nova)", () => {
    const shadows = [...(TEMA_CSS + HISTORICO_CSS).matchAll(/box-shadow:\s*([^;]+);/g)].map((match) => match[1]);
    assert.ok(shadows.length >= 2, "esperava uma sombra em cada painel");
    for (const value of shadows) {
      assert.doesNotMatch(value, /rgba?\(|hsl/, `sombra com cor fora da paleta: ${value}`);
    }
  });
});
