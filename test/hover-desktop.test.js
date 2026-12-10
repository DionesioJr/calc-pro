// Testes do CALC-33: hover e transição das teclas e dos itens do histórico, só no desktop com mouse.
// Lê as regras do CSS (não renderiza no navegador) e confere o contexto de @media de cada uma.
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

const HOVER_MEDIA = /\(hover:\s*hover\)/;
const DESKTOP_MEDIA = /\(min-width:\s*768px\)/;
const REDUCED_MEDIA = /prefers-reduced-motion:\s*reduce/;

// Cada regra de estilo com a lista de @media que a envolvem (de fora para dentro). Comentários são ignorados.
function regras(css) {
  const texto = css.replace(/\/\*[\s\S]*?\*\//g, "");
  const pilha = [];
  const achadas = [];
  let inicio = 0;
  for (let i = 0; i < texto.length; i++) {
    if (texto[i] === "{") {
      pilha.push({ prelude: texto.slice(inicio, i).trim(), abre: i + 1 });
      inicio = i + 1;
    } else if (texto[i] === "}") {
      const bloco = pilha.pop();
      if (!bloco.prelude.startsWith("@")) {
        achadas.push({
          seletor: bloco.prelude.replace(/\s+/g, " "),
          contexto: pilha.map((ancestral) => ancestral.prelude),
          corpo: texto.slice(bloco.abre, i),
        });
      }
      inicio = i + 1;
    }
  }
  return achadas;
}

const TODAS = regras(CSS_SOURCE);

// Regras que declaram o seletor exato (numa lista separada por vírgula) e estão dentro de @media (hover: hover) e (min-width: 768px).
function noDesktopComHover(seletor) {
  return TODAS.filter(
    (regra) =>
      regra.seletor.split(",").map((s) => s.trim()).includes(seletor) &&
      regra.contexto.some((c) => HOVER_MEDIA.test(c)) &&
      regra.contexto.some((c) => DESKTOP_MEDIA.test(c)),
  );
}

// Seletores de hover do escopo: teclas numéricas, de operador, de função, científicas, da memória e itens do histórico.
const HOVER_TECLAS = [
  ".btn:hover:not(:active):not(.is-pressed)",
  ".scientific > button:hover:not(:active)",
  ".memory > button:hover:not(:active)",
];
const HOVER_HISTORICO = ".history-item:hover:not(:active)";
const SELETORES_DE_TECLA = [".btn", ".scientific > button", ".memory > button"];
const SELETORES_SELECIONADOS = [
  '.btn[aria-pressed="true"]:hover:not(:active):not(.is-pressed)',
  '.power-add[aria-pressed="true"]:hover:not(:active)',
];

describe("CALC-33: hover só com dispositivo de hover", () => {
  test("todas as regras de hover estão dentro de @media (hover: hover)", () => {
    const hovers = TODAS.filter((regra) => regra.seletor.includes(":hover"));
    assert.ok(hovers.length > 0, "precisa existir regra de hover no CSS");
    for (const regra of hovers) {
      assert.ok(
        regra.contexto.some((c) => HOVER_MEDIA.test(c)),
        `${regra.seletor} está fora de @media (hover: hover)`,
      );
    }
  });
});

describe("CALC-33: clareamento no hover (fundo #333333, +8 unidades por canal no mínimo)", () => {
  // Fator do brightness() declarado no hover de cada seletor, no bloco desktop com mouse.
  function fatorDoHover(seletor) {
    const regra = noDesktopComHover(seletor)[0];
    assert.ok(regra, `${seletor} precisa de hover no bloco desktop com mouse`);
    const fator = regra.corpo.match(/filter:\s*brightness\(([\d.]+)\)/)?.[1];
    assert.ok(fator, `${seletor} precisa de filter: brightness(...) no hover`);
    return Number(fator);
  }

  test("teclas numéricas, de operador, científicas e da memória clareiam #333333 em 8 unidades por canal ou mais", () => {
    const canal = 0x33;
    for (const seletor of HOVER_TECLAS) {
      const clareado = Math.round(canal * fatorDoHover(seletor));
      assert.ok(clareado - canal >= 8, `${seletor}: #333333 vira ${clareado} por canal (${clareado - canal} a mais)`);
    }
  });
});

describe("CALC-37: item do histórico no hover tem fundo #333333 (no lugar do brilho de CALC-33)", () => {
  test("o hover do item declara background #333333 no bloco desktop com mouse, e não filter de brilho", () => {
    const regra = noDesktopComHover(HOVER_HISTORICO)[0];
    assert.ok(regra, `${HOVER_HISTORICO} precisa de hover no bloco desktop com mouse`);
    assert.match(regra.corpo, /background:\s*#333333;/);
    assert.doesNotMatch(regra.corpo, /filter:/);
  });

  test("em repouso o item não tem fundo: a regra base declara background transparent", () => {
    const base = TODAS.find((r) => r.seletor === ".history-item" && r.contexto.length === 0);
    assert.ok(base, ".history-item precisa de regra base fora de @media");
    assert.match(base.corpo, /background:\s*transparent;/);
  });
});

describe("CALC-33: transição de 120 ms em curva ease-out, sem movimento para quem reduz animações", () => {
  test("a troca de cor dura 120 ms em ease-out nas teclas, no bloco desktop com mouse", () => {
    for (const seletor of SELETORES_DE_TECLA) {
      const regra = noDesktopComHover(seletor).find((r) => /transition:\s*filter 120ms ease-out;/.test(r.corpo));
      assert.ok(regra, `${seletor} precisa de transition: filter 120ms ease-out no bloco desktop com mouse`);
    }
  });

  test("o fundo do item do histórico muda em 120 ms em ease-out (CALC-37), no bloco desktop com mouse", () => {
    const regra = noDesktopComHover(".history-item").find((r) =>
      /transition:\s*background-color 120ms ease-out, filter 120ms ease-out;/.test(r.corpo),
    );
    assert.ok(regra, ".history-item precisa de transition de background-color 120ms ease-out no bloco desktop com mouse");
  });

  test("com prefers-reduced-motion: reduce a transição das teclas e dos itens do histórico é none", () => {
    for (const seletor of [...SELETORES_DE_TECLA, ".history-item"]) {
      const regra = TODAS.find(
        (r) =>
          r.seletor.split(",").map((s) => s.trim()).includes(seletor) &&
          r.contexto.some((c) => REDUCED_MEDIA.test(c)) &&
          r.contexto.some((c) => HOVER_MEDIA.test(c)) &&
          /transition:\s*none;/.test(r.corpo),
      );
      assert.ok(regra, `${seletor} precisa de transition: none com prefers-reduced-motion: reduce`);
    }
  });
});

describe("CALC-33: teclas selecionadas e foco", () => {
  test("operador pendente e xʸ pendente não clareiam no hover: filter none, para manter as cores do repouso", () => {
    for (const seletor of SELETORES_SELECIONADOS) {
      const regra = noDesktopComHover(seletor)[0];
      assert.ok(regra, `${seletor} precisa de regra de hover no bloco desktop com mouse`);
      assert.match(regra.corpo, /filter:\s*none;/);
    }
  });

  test("as regras de hover não declaram outline: o contorno de foco de 3px do teclado continua o do :focus-visible", () => {
    const hovers = TODAS.filter(
      (regra) => regra.seletor.includes(":hover") && regra.contexto.some((c) => DESKTOP_MEDIA.test(c)),
    );
    assert.ok(hovers.length > 0);
    for (const regra of hovers) {
      assert.doesNotMatch(regra.corpo, /outline/, `${regra.seletor} não pode mexer no contorno de foco`);
    }
  });
});
