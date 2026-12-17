# Tarefas — Redesign Visual da Ficha de Personagem

## Task 1 — Preparação: novos campos e assets

- [ ] 1.1 Adicionar campos `experiencia`, `status`, `reacao`, `reputacao`, `historia` em `template.json` → `Actor.personagem.identificacao`
- [ ] 1.2 Salvar a imagem de fundo como `assets/bg-ficha.jpg`
- [ ] 1.3 Atualizar `defaultOptions` em `actor-sheet.mjs`: `width: 1050, height: 750`

## Task 2 — CSS: base, variáveis, tipografia, fundo

- [ ] 2.1 Importar fontes New Rocker e Roboto Condensed via Google Fonts
- [ ] 2.2 Definir variáveis CSS expandidas (incluindo `--hex-bg`, `--hex-border`)
- [ ] 2.3 Estilizar fundo com `bg-ficha.jpg` + overlay escuro
- [ ] 2.4 Estilizar cabeçalho global (nome, subtítulo, barra de pontos, nav de páginas, caixa experiência)
- [ ] 2.5 Implementar sistema de hexágonos (wrapper + inner via clip-path)
- [ ] 2.6 Estilizar layout de três colunas para cada página
- [ ] 2.7 Estilizar tabelas de perícias, magias, equipamentos
- [ ] 2.8 Estilizar painéis de vantagens, desvantagens, recursos, anotações
- [ ] 2.9 Manter estilos de chat, popups e dialogs existentes

## Task 3 — HTML: Cabeçalho e navegação

- [ ] 3.1 Reescrever `<header>` com nome (New Rocker), subtítulo, barra de pontos e experiência
- [ ] 3.2 Implementar botões de navegação `PERSONAGEM` / `EQUIPAMENTOS`

## Task 4 — HTML: Página 1 — PERSONAGEM (coluna esquerda)

- [ ] 4.1 Retrato (`actor.img`) com `data-edit="img"`
- [ ] 4.2 Grid 2×2 de hexágonos grandes para ST, DX, IQ, HT (input editável + custo pts + botão 🎲)
- [ ] 4.3 Grid 4×3 de hexágonos médios para derivados (Esquiva, Bloqueio, DR, Aparar / FP, HP, Vel, Per / Status, Reação, Reputação, Vontade)
- [ ] 4.4 Bloco de ataque base (Golpe de Balanço sw, Golpe de Perfuração thr)
- [ ] 4.5 Bloco de peso (BL, Peso Total, Encumbrance, Movimento Efetivo)

## Task 5 — HTML: Página 1 — PERSONAGEM (coluna central)

- [ ] 5.1 Seção PERÍCIAS: cabeçalho com pts badge + botões compêndio/adicionar, tabela (Nome, Pts, NH, 🎲)
- [ ] 5.2 Seção MAGIAS: agrupadas por colégio, tabela (Nome, Mana, Pts, NH, 🎲)

## Task 6 — HTML: Página 1 — PERSONAGEM (coluna direita)

- [ ] 6.1 Painel VANTAGENS: lista (Nome, Pts) com editar/remover/níveis
- [ ] 6.2 Painel DESVANTAGENS: lista (Nome, Pts) com editar/remover/níveis
- [ ] 6.3 Painel RAÇA: nome e custo

## Task 7 — HTML: Página 2 — EQUIPAMENTOS

- [ ] 7.1 Coluna esquerda: retrato + textarea HISTÓRIA (`system.identificacao.historia`)
- [ ] 7.2 Coluna central: tabelas EQUIPAMENTOS, CONSUMÍVEIS, MOCHILA (com loja, compêndio, adicionar)
- [ ] 7.3 Coluna direita: painel RECURSOS (inicial, gasto, restante) + textarea ANOTAÇÕES + botão LOJA

## Task 8 — JS: activateListeners e navegação de páginas

- [ ] 8.1 Adicionar listener para navegação entre páginas (mostrar/ocultar `.gs-page`)
- [ ] 8.2 Verificar que todos os seletores CSS renomeados ainda funcionam nos listeners existentes
- [ ] 8.3 Adicionar listeners para novos campos (status, reacao, reputacao, experiencia) se necessário

## Task 9 — Verificação Final

- [ ] 9.1 Confirmar que rolagens funcionam (atributos, perícias, esquiva, aparar, bloqueio)
- [ ] 9.2 Confirmar que drag-and-drop de itens funciona
- [ ] 9.3 Confirmar que cálculo de pontos e dinheiro continua automático
- [ ] 9.4 Confirmar que HP/FP editáveis salvam corretamente
- [ ] 9.5 Confirmar que equipar/desequipar atualiza DR total
