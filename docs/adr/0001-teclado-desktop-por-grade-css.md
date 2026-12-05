# ADR 0001: teclado desktop em grade de 7 colunas, só por CSS

- Status: aceita
- Ficha: CALC-16 (aprovação da limitação de tabulação registrada na ficha em 03/12/2026)
- Follow-up: CALC-19 (correção da ordem de tabulação)

## Contexto

No desktop, o bloco científico (3 colunas, 16 teclas) era mais alto que o teclado numérico (4 colunas, 20 teclas). As últimas linhas ficavam incompletas, com `x!`, `√x`, `(`, `)`, `Ans` e `⌫` soltos, os parênteses em linhas diferentes e as teclas de memória misturadas às funções científicas.

## Decisão

Acima de 768px, `css/teclado.css` põe o `.panel` numa grade de 7 colunas de `--cell`. Colunas 1 a 3 são o científico, colunas 4 a 7 são o numérico, e a linha 1 é só a memória (MC, MR, M+, M-). `.scientific` e `.keypad` viram `display: contents`, e cada tecla recebe `grid-area` pelo seu `data-action` ou `data-value`.

Nada muda em HTML, em `keypad.js` (além de comentários), em ids, `data-*`, ações ou atalhos. Abaixo de 768px, nenhuma regra nova se aplica, então o mobile fica igual.

## Alternativas descartadas

- **Reordenar `FUNCTION_ROW` e `KEYPAD` no `keypad.js`:** muda a ordem do DOM, que vale também no mobile e para a tabulação. Exigiria dois arranjos para o mesmo markup.
- **Posicionar só dentro de cada bloco:** a memória não cabe numa grade de 3 colunas, e um elemento de `.scientific` não pode ocupar uma célula de `.keypad`.
- **Novo contêiner para a memória:** muda o contrato entre módulos (`.keypad` é consultado em três arquivos). Fica como evolução futura.

## Consequências

- **Ordem de tabulação no desktop:** segue o DOM (científico, depois numérico, com a memória primeiro), e não a ordem visual. Visualmente a memória fica no topo do lado direito, então o `Tab` vai da linha 1 à linha 2 da esquerda. Isso é uma limitação aceita e registrada, não escondida. A correção fica na CALC-19.
- **Ordem do DOM como contrato:** o comentário do topo de `src/keypad.js` diz que a ordem do DOM é a da tela só no mobile.
- **Seletores por atributo:** as posições dependem de `data-action` e `data-value`, não de `nth-child`, então reordenar o array não quebra o layout desktop. Adicionar uma tecla exige uma regra nova em `css/teclado.css`.
- **Não verificado em navegador:** a altura igual e o alinhamento foram conferidos pela aritmética das regras (`--cell` = 44px, `--gap` = 4px, 7 colunas = 332px). A renderização em 1440×900, 1920×1080 e a comparação em 767px ainda precisam de checagem visual.
