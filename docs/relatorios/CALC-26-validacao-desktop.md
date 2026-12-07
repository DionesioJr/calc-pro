# CALC-26: validação da interface em desktop (1366, 1920 e 3440 px)

## Método e limite desta entrega

- Esta rodada não tem navegador nem shell para rodar o Chrome nem o `npm test`. Nada foi renderizado, medido com ferramenta nem executado. Os testes novos foram conferidos só por leitura: a execução fica para o runner.
- Verificado por leitura do código-fonte (HTML, CSS, JS), por cálculo de contraste a partir dos hexadecimais declarados e por testes automatizados sem navegador:
  - `test/contraste-desktop.test.js`: razões WCAG calculadas a partir das cores lidas no CSS.
  - `test/foco-e-aria-desktop.test.js`: foco por teclado e rótulos ARIA, lidos do markup montado (index.html com o teclado gerado por `src/keypad.js`) e do código-fonte.
- Os cálculos de contraste seguem a fórmula WCAG 2.x (a mesma usada pelo WCAG 2.2). São cálculos, não medições com ferramenta de contraste.
- Não foi possível gerar o diff contra a `main` (commit 872e83f) nesta sessão, porque o git não está disponível aqui. Os itens que dependem dessa comparação estão em "Pendências".

## Contraste (cálculo a partir das cores declaradas)

| Par (texto sobre fundo) | Uso | Razão | Situação |
|---|---|---|---|
| #ffffff sobre #000000 | visor | 21,0:1 | passa |
| #a5a5a5 sobre #000000 | 2nd, DEG, linha de expressão, atalhos, histórico vazio | 8,5:1 | passa |
| #ff9f0a sobre #000000 | indicadores M e parênteses, título, título do histórico | 10,2:1 | passa |
| #ffffff sobre #000000 | tecla dos atalhos (`kbd`), texto de confirmação | 21,0:1 | passa |
| #000000 sobre #ff9f0a | operadores | 10,2:1 | passa |
| #000000 sobre #a5a5a5 | funções | 8,5:1 | passa |
| #ffffff sobre #333333 | dígitos, científicas, resultado do item do histórico (`historico.css:155`) | 12,6:1 | passa |
| #a5a5a5 sobre #333333 | expressão do item do histórico (`historico.css:147`) | 5,1:1 | passa |
| #ffffff sobre #333333 | texto do item do histórico (`historico.css:129`) | 12,6:1 | passa |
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

Contorno de foco e estados (3:1 no mínimo):

| Par | Razão | Situação |
|---|---|---|
| #ffffff (contorno de foco) sobre #000000 (painel e histórico) | 21,0:1 | passa |
| #ffffff (fundo de 2nd ativa, operador pendente, xʸ destacado) sobre #000000 | 21,0:1 | passa |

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
| 1366 px | visor: 316 px úteis (360 px menos padding e margens do visor). "123456789" em 64 px estimado em ~317 px | **borda: pode não caber em 64 px**, mas não corta: `fitDisplay` (`src/ui.js:98`) mede `scrollWidth` contra `clientWidth` e passa a 48 px, depois a 40 px | estimativa, não medida |
| 1920 px | mesmo layout do 1366 px (larguras fixas, sem breakpoint novo acima de 900 px) | sem overflow-x; sem sobreposição por CSS | igual ao 1366 px |
| 1920 px | visor | mesma estimativa; mesma regra de fallback | estimativa, não medida |
| 3440 px | `.layout` continua em 1200 px, centralizado pelo `body` (flex) | sem overflow-x; sem sobreposição por CSS | 1200 px de painel |
| 3440 px | visor | mesma estimativa; mesma regra de fallback | estimativa, não medida |

Sobre o visor: a regra de fallback garante que o texto não é cortado (a fonte diminui), mas a largura exata em que cada tamanho passa não foi medida. Se "123456789" ficar em 48 px em alguma largura, isso é o comportamento previsto, não defeito. A medição real diz qual tamanho aparece.

Altura em 1366x768 e 3440x1440: estimada em cerca de 512 px para o teclado mais visor e status (ADR `docs/adr/0001-teclado-desktop-por-grade-css.md`). Não medida.

## Foco por teclado

| Verificação | Resultado |
|---|---|
| `tabindex` positivo no HTML, no CSS e no código que monta a página | não há (`test/foco-e-aria-desktop.test.js`) |
| `tabindex` válido (0 ou -1) em todo elemento com `tabindex` | passa (`test/foco-e-aria-desktop.test.js`) |
| `visibility: hidden` no CSS | não há |
| `display: none` no CSS | só em `.history` (fora do desktop, o histórico é coluna), `.history-open` e `.history-close` (só no mobile), `.shortcuts` (só no mobile), e `.history-list[hidden]`, `.history-actions[hidden]`, `.history-confirm[hidden]`, `.history-clear[hidden]` (atributo `hidden`). Lista fixa no teste |
| `outline: none` ou `outline: 0` | não há |
| Regra `:focus-visible` com contorno em cada elemento focável | passa, depois do ajuste de `.history-empty` (abaixo) |
| Ordem de Tab igual à da `main` | não verificado: sem git nem navegador. O teste confere só a ordem de leitura do DOM (2nd, DEG, científico, memória, numérico, lista, Limpar histórico) |
| Enter ou Espaço disparam a ação uma vez | `src/keyboard.js` é o único `keydown`; trata Enter nos botões do teclado com `preventDefault`, e não há tecla de Espaço mapeada. Lido, sem clique duplicado. Confirmação no navegador pendente |

## Rótulos ARIA (leitura do markup e do JS)

- Todo botão tem nome acessível (`aria-label`, texto visível ou `title`): passa (`test/foco-e-aria-desktop.test.js`).
- Visor: `#display` é o único `aria-live`, com `polite`. Nenhum código cria outra região viva (`setAttribute` de `aria-live` ou `role` não existe em `src/`).
- `aria-pressed`: `src/ui.js` põe o valor no operador pendente, no xʸ destacado e na 2nd, a cada desenho. Começa em `false` no HTML.
- `aria-expanded` do Histórico: `src/ui.js` põe `"true"` ao abrir e `"false"` ao fechar; começa em `false` no HTML.
- Nomes do indicador de memória (`M` oculto + "Memória com valor guardado"), do histórico e de Fechar histórico: conferidos no markup. Nomes acessíveis iguais aos da `main`: **não verificado** (sem diff). Só a árvore de acessibilidade no Chrome confirma.

## Ajustes visuais (lista com situação)

| Largura | Elemento | Problema | Situação |
|---|---|---|---|
| 1366, 1920, 3440 px | teclas selecionadas pressionadas (operador, xʸ, 2nd) | contraste 4,15:1 no estado pressionado | corrigido nesta entrega (`filter: none`); nova razão 4,72:1 calculada; medida no Chrome pendente |
| 1366, 1920, 3440 px | `.history-empty` ("Ainda não há cálculos") | recebe foco por script (`src/history.js:155`) e não tinha regra `:focus-visible`, então o contorno dependia do padrão do navegador | corrigido nesta entrega (`css/historico.css`, contorno de 3px branco); verificação visual pendente |
| 1366, 1920, 3440 px | visor "123456789" | estimativa de 317 px contra 316 px úteis em 64 px | não corta: `fitDisplay` reduz a fonte; tamanho final pendente de medição |

Nenhum outro problema foi encontrado por leitura do CSS e do JS. Como nada foi renderizado, isso não significa que a tela esteja validada.

## Testes

- `test/contraste-desktop.test.js`: contraste de texto (visor, indicadores, teclas, histórico), contorno de foco (teclas, memória, histórico), fundo dos estados selecionados lido do CSS, e a regra `filter: none` do estado pressionado.
- `test/foco-e-aria-desktop.test.js`: tabindex, `display: none`/`visibility: hidden`, `outline`, `:focus-visible` por elemento focável, Enter/Espaço, ordem do DOM, nome dos botões, `aria-live`, `aria-pressed`, `aria-expanded`.
- **Não executados nesta rodada** (sem shell). Antes de aprovar, o runner deve rodar `npm test` e `npm run lint`.

## Pendências (dependem de renderização real)

Rodar no Chrome atual, em 1366x768, 1920x1080 e 3440x1440, comparando com a `main` (872e83f):

1. Rolagem horizontal: confirmar ausência.
2. Visor: "123456789" inteiro e sem corte, e em que tamanho (64, 48 ou 40 px).
3. Os três blocos do teclado completos e sem sobreposição; histórico sem sobrepor o teclado.
4. Redimensionar 1366 → 3440 → 1366 sem sobreposição nem botão cortado.
5. Contraste medido com ferramenta sobre o visor, teclas, histórico e indicadores (2nd, DEG, M), e sobre os estados (2nd ativo, operador selecionado, xʸ destacado) e contornos de foco.
6. Tab de cima até o fim: todo elemento recebe foco e o contorno aparece; ordem igual à da `main`.
7. Enter e Espaço em uma tecla focada: ação uma vez.
8. Árvore de acessibilidade: nomes iguais aos da `main`; `aria-live`, `aria-expanded` e `aria-pressed` conforme a lista acima.
9. Decisão de feedback: as teclas selecionadas pressionadas perderam o escurecimento. Confirmar se o feedback basta.
10. Execução de `npm test` e `npm run lint` pelo runner, com a saída dos dois.
11. Registro no card CALC-26: uma linha por largura com cada verificação, o resultado e a medida. Esta sessão não tem comando para comentar no card.
