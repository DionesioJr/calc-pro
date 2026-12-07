# CALC-26: validação da interface em desktop (1366, 1920 e 3440 px)

## Método e limite desta entrega

- Esta rodada não tem navegador nem shell para rodar o Chrome. Nada foi renderizado nem medido com ferramenta.
- Verificado por leitura do código-fonte (HTML, CSS, JS), por cálculo de contraste a partir dos hexadecimais declarados e por teste automatizado (`test/contraste-desktop.test.js`, que calcula a razão WCAG a partir das cores lidas no CSS).
- Os cálculos de contraste seguem a fórmula WCAG 2.x (a mesma usada pelo WCAG 2.2). São cálculos, não medições com ferramenta de contraste.
- Não foi possível gerar o diff contra a `main` (commit 872e83f) nesta sessão, porque o git não está disponível aqui. Os itens que dependem dessa comparação estão em "Pendências".

## Contraste (cálculo a partir das cores declaradas)

| Par (texto sobre fundo) | Uso | Razão | Situação |
|---|---|---|---|
| #ffffff sobre #000000 | visor | 21,0:1 | passa |
| #a5a5a5 sobre #000000 | 2nd, DEG, linha de expressão | 8,5:1 | passa |
| #ff9f0a sobre #000000 | indicadores M e parênteses, título | 10,2:1 | passa |
| #000000 sobre #ff9f0a | operadores | 10,2:1 | passa |
| #000000 sobre #a5a5a5 | funções | 8,5:1 | passa |
| #ffffff sobre #333333 | dígitos | 12,6:1 | passa |
| #ffffff sobre #b3261e | AC | 6,5:1 | passa |
| #b35c00 sobre #ffffff | 2nd ativa, operador pendente, xʸ destacado | 4,7:1 | passa |

Estados pressionados (`filter: brightness(0,8)`):

| Par | Razão | Situação |
|---|---|---|
| #000000 sobre #ff9f0a escurecido | 6,6:1 | passa |
| #000000 sobre #a5a5a5 escurecido | 5,6:1 | passa |
| #ffffff sobre #b3261e escurecido | 8,9:1 | passa |
| #ffffff sobre #333333 escurecido | 14,7:1 | passa |
| **#b35c00 sobre #ffffff escurecido (tecla selecionada pressionada)** | **antes: 4,15:1** | **falhava (4,5:1)** |
| #b35c00 sobre #ffffff, sem filtro (tecla selecionada pressionada) | depois: 4,72:1 | passa |

### Ajuste de contraste feito nesta entrega

- **Elemento:** teclas com `aria-pressed="true"` (operador pendente e xʸ destacado) e a tecla 2nd ativa.
- **Causa:** o `filter: brightness(0.8)` do `:active` escurece o fundo branco e o texto laranja juntos. A razão caía de 4,72:1 para 4,15:1.
- **Correção:** `filter: none` nas regras `.btn[aria-pressed="true"]:active`, `.btn[aria-pressed="true"].is-pressed`, `.power-add[aria-pressed="true"]:active` (`css/teclado.css`) e `.secondary-toggle[aria-pressed="true"]:active` (`css/display.css`).
- **Nova razão:** 4,72:1, calculada de novo com a fórmula. Medida no Chrome: pendente.
- **Efeito colateral:** o escurecimento ao pressionar some nessas teclas. O estado pressionado continua visível pela cor do próprio estado selecionado, que não muda. Decisão de feedback em aberto (ver Pendências).

## Layout

Verificação estática: sem `overflow-x` em nenhum arquivo de `css/`; sem `grid-area` nem `grid-template-areas`; `position: absolute` de layout só no histórico do mobile (`css/historico.css`, bloco `max-width: 767px`).

| Largura | Verificação estática | Resultado | Medida |
|---|---|---|---|
| 1366 px | `.layout` com `min(1200px, 100%)`; calculadora fixa em 360px; histórico em coluna da grade (900px ou mais) | sem largura fixa maior que a viewport; sem overflow-x declarado | 1200 px de painel, 360 px de calculadora |
| 1366 px | visor: 360 px menos 2 × 14 px de padding do painel menos 2 × 8 px do visor = 316 px úteis; "123456789" em 64 px estimado em ~317 px | **borda: pode não caber em 64 px** (ui.js reduz para 48 px se não couber) | estimativa, não medida |
| 1920 px | mesmo layout do 1366 px (larguras fixas, sem breakpoint novo acima de 900 px) | sem overflow-x; sem sobreposição por CSS | igual ao 1366 px |
| 1920 px | visor | mesma estimativa de borda | estimativa, não medida |
| 3440 px | `.layout` continua em 1200 px, centralizado pelo `body` (flex) | sem overflow-x; sem sobreposição por CSS | 1200 px de painel |
| 3440 px | visor | mesma estimativa de borda | estimativa, não medida |

Altura em 1366x768 e 3440x1440: estimada em cerca de 512 px para o teclado mais visor e status (ADR `docs/adr/0001-teclado-desktop-por-grade-css.md`). Não medida.

## Foco por teclado

| Verificação | Resultado |
|---|---|
| `tabindex` positivo no HTML, no CSS e nos 40 botões montados | não há (teste existente em `test/calculadora.test.js`) |
| `display: none` ou `visibility: hidden` em elementos focáveis no desktop | não há. `.history-open` e `.history-close` ficam com `display: none` no desktop e só aparecem no mobile |
| `:focus-visible` com contorno | presente em todos os botões (`.btn`, `.scientific > button`, `.power-add`, `.paren-add`, `.memory-*`, `.square-add`, etc.), em `.angle-unit`, `.secondary-toggle`, `.history-item`, `.history-list`, `.history-clear`, `.history-cancel` e `.history-confirm-yes` |
| `outline: none` sem substituto | não há (busca em `css/`) |
| Contorno branco sobre o preto vizinho | 21,0:1 (passa em 3:1) |
| Ordem de Tab igual à da `main` e à de leitura | não verificado em navegador. O DOM tem a mesma ordem em todas as larguras (`src/keypad.js`), sem reordenação por JS |
| Enter ou Espaço disparam a ação uma vez | `src/keyboard.js` chama `preventDefault` no `keydown` das teclas tratadas, o que evita o clique duplo com Enter. Espaço não foi conferido no navegador |

## Rótulos ARIA (leitura do markup e do JS)

- Botões com nome: os botões do teclado têm `aria-label` ou texto visível; `#secondary-toggle`, `#angle-unit`, `#history-open` e `#history-close` têm `aria-label` ou texto. Nomes gerados por `src/keypad.js` e `src/ui.js`.
- Visor: `#display` tem `aria-live="polite"`. A linha de expressão (`#live-expression`) fica fora da região viva (teste existente).
- `aria-expanded` do Histórico: `src/ui.js` põe `"true"` ao abrir e `"false"` ao fechar.
- `aria-pressed`: `src/ui.js` põe o valor no operador pendente, no xʸ destacado e na 2nd. O CSS dos três estados não foi alterado.
- Nomes acessíveis iguais aos da `main`: não verificado (sem diff). A ficha diz que não houve reescrita de rótulos; isso só se confirma com o diff ou com a árvore de acessibilidade.

## Ajustes visuais (lista com situação)

| Largura | Elemento | Problema | Situação |
|---|---|---|---|
| 1366, 1920, 3440 px | teclas selecionadas pressionadas (operador, xʸ, 2nd) | contraste 4,15:1 no estado pressionado | corrigido nesta entrega (filter none); nova razão 4,72:1 calculada; medida no Chrome pendente |
| 1366, 1920, 3440 px | visor "123456789" | estimativa de 317 px contra 316 px úteis em 64 px (a calculadora tem 360 px nas três larguras) | não confirmado; pendente de medição (se não couber, ui.js usa 48 px, sem corte) |

Nenhum outro problema foi encontrado por leitura do CSS e do JS. Como nada foi renderizado, isso não significa que a tela esteja validada.

## Pendências (dependem de renderização real)

Rodar no Chrome atual, em 1366x768, 1920x1080 e 3440x1440, comparando com a `main` (872e83f):

1. Rolagem horizontal: confirmar ausência.
2. Visor: "123456789" inteiro e sem corte em 64 px ou 48 px.
3. Os três blocos do teclado completos e sem sobreposição; histórico sem sobrepor o teclado.
4. Redimensionar 1366 → 3440 → 1366 sem sobreposição nem botão cortado.
5. Contraste medido com ferramenta sobre o visor, teclas, histórico e indicadores (2nd, DEG, M), e sobre os estados (2nd ativo, operador selecionado, xʸ destacado) e contornos de foco.
6. Tab de cima até o fim: todo elemento recebe foco e o contorno aparece; ordem igual à da `main`.
7. Enter e Espaço em uma tecla focada: ação uma vez.
8. Árvore de acessibilidade: nomes iguais aos da `main`; `aria-live`, `aria-expanded` e `aria-pressed` conforme a lista acima.
9. Decisão de feedback: as teclas selecionadas pressionadas perderam o escurecimento. Confirmar se o feedback basta.
10. Registro no card CALC-26: uma linha por largura com cada verificação, o resultado e a medida. Esta sessão não tem comando para comentar no card.
