// Testes do CALC-37: os cálculos do histórico são uma lista separada por linhas finas, sem blocos cinza.
// Lê as regras do CSS (não renderiza no navegador). Sem dependências: rodar com `npm test` (node --test, Node 18+).

import { describe, test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const HISTORICO_CSS = fs
  .readFileSync(path.join(ROOT, "css", "historico.css"), "utf8")
  .replace(/\/\*[\s\S]*?\*\//g, "");

// Todas as regras do arquivo como { seletores, corpo }, com o seletor normalizado (espaços únicos).
const REGRAS = [...HISTORICO_CSS.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({
  seletores: m[1].trim().replace(/\s+/g, " "),
  corpo: m[2],
}));

// Regras cujo seletor (numa lista separada por vírgula) é exatamente o informado.
function regrasDe(seletor) {
  const achadas = REGRAS.filter((r) => r.seletores.split(",").map((s) => s.trim()).includes(seletor));
  assert.ok(achadas.length > 0, `${seletor} sem regra no CSS`);
  return achadas;
}

// Regra base de .history-list: a que define a lista em coluna. Os blocos de @media (768px e 900px) repetem o seletor,
// mas não declaram flex-direction, então não são confundidos com ela.
const baseDaLista = () => regrasDe(".history-list").find((r) => /flex-direction:/.test(r.corpo));

describe("CALC-37: cálculos separados por linha fina", () => {
  test("a partir do segundo cálculo, cada item tem linha horizontal de 1px #333333 no topo", () => {
    const regra = regrasDe(".history-list > li + li")[0];
    assert.match(regra.corpo, /border-top:\s*1px solid #333333;/);
  });

  test("o último cálculo não tem linha abaixo: nenhuma regra põe borda inferior nos itens da lista", () => {
    const bordaInferior = REGRAS.filter((r) => /\bli\b/.test(r.seletores) && /border-bottom/.test(r.corpo));
    assert.equal(bordaInferior.length, 0);
  });

  test("não há espaço entre os cálculos: a lista tem gap 0, para a linha ficar colada ao conteúdo", () => {
    assert.ok(baseDaLista(), ".history-list precisa de regra base com flex-direction");
    assert.match(baseDaLista().corpo, /gap:\s*0;/);
  });
});

describe("CALC-37: itens sem moldura cinza", () => {
  // A regra base do item é a que declara fundo; as outras regras de .history-item são só de transição.
  const base = () => regrasDe(".history-item").find((r) => /background:/.test(r.corpo));

  test("em repouso o item não tem fundo (transparent) e não tem cantos arredondados", () => {
    assert.match(base().corpo, /background:\s*transparent;/);
    assert.match(base().corpo, /border-radius:\s*0;/);
  });

  test("o botão ocupa a largura da linha inteira, então qualquer ponto dela é clicável", () => {
    assert.match(base().corpo, /width:\s*100%;/);
  });

  test("o padding interno do item é o de antes (0.75rem na lateral), sem mexer no valor declarado", () => {
    assert.match(base().corpo, /padding:\s*0\.625rem 0\.75rem;/);
  });

  test("o texto mantém a posição de antes: a borda lateral transparente de 1rem soma ao padding (1rem + 0.75rem = 1.75rem)", () => {
    assert.match(base().corpo, /border-inline:\s*1rem solid transparent;/);
  });
});

describe("CALC-37: foco por teclado cobre a linha inteira", () => {
  test("contorno branco de 3px com offset negativo: fica dentro do item, sem ser cortado pela rolagem", () => {
    const foco = regrasDe(".history-item:focus-visible")[0];
    assert.match(foco.corpo, /outline:\s*3px solid #ffffff;/);
    assert.match(foco.corpo, /outline-offset:\s*-3px;/);
  });

  test("a lista sangra até as bordas do painel (margem lateral de -1rem), para o item ir da borda esquerda à direita", () => {
    assert.ok(baseDaLista(), ".history-list precisa de regra base com flex-direction");
    assert.match(baseDaLista().corpo, /margin:\s*0 -1rem;/);
  });
});
