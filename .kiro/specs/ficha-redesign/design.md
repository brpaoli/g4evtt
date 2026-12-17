# Design — Redesign Visual da Ficha de Personagem (GURPS 4e)

## Visão Geral

Substituição completa do HTML e CSS da ficha de personagem por um layout medieval/fantasia de duas páginas, mantendo toda a lógica existente em `actor.mjs` e `actor-sheet.mjs` intacta.

---

## Arquitetura de Arquivos

| Arquivo | Ação |
|---|---|
| `templates/actor/sheet.html` | Reescrita completa |
| `styles/gurps4e.css` | Reescrita completa (mantém variáveis CSS) |
| `template.json` | Adição de 4 campos em `identificacao` |
| `actor-sheet.mjs` | Apenas `defaultOptions` (width/height) |
| `assets/bg-ficha.jpg` | Imagem de fundo a ser salva pelo usuário |

---

## Estrutura HTML

```
<form class="gurps4e-sheet">

  <!-- CABEÇALHO GLOBAL -->
  <header class="gs-header">
    <div class="gs-header-title">
      <input class="gs-name" name="name" />         <!-- New Rocker, dourado -->
      <div class="gs-subtitle">jogador · raça · TL · pts</div>
    </div>
    <div class="gs-header-pontos">
      Atributos: X | Vantagens: X | Desvantagens: X | ...
      Restantes: X  ← vermelho se < 0
    </div>
    <nav class="gs-page-nav">
      <button data-page="personagem">👤 PERSONAGEM</button>
      <button data-page="equipamentos">⚔️ EQUIPAMENTOS</button>
    </nav>
    <div class="gs-experiencia">
      EXPERIÊNCIA
      <input name="system.identificacao.experiencia" />
    </div>
  </header>

  <!-- PÁGINA 1: PERSONAGEM -->
  <section class="gs-page" data-page="personagem">
    <div class="gs-col gs-col-left">
      <img class="gs-portrait" />
      <!-- 4 hexágonos grandes: ST DX IQ HT -->
      <div class="gs-hex-primarios">...</div>
      <!-- hexágonos derivados: 3 linhas de 4 -->
      <div class="gs-hex-derivados">...</div>
      <!-- ataque base -->
      <div class="gs-ataque-base">
        Golpe de Balanço (sw): ...
        Golpe de Perfuração (thr): ...
      </div>
      <!-- peso -->
      <div class="gs-peso">
        BL / Peso Total / Encumbrance / Mov. Efetivo
      </div>
    </div>
    <div class="gs-col gs-col-mid">
      <!-- perícias -->
      <div class="gs-secao gs-pericias">...</div>
      <!-- magias -->
      <div class="gs-secao gs-magias">...</div>
    </div>
    <div class="gs-col gs-col-right">
      <!-- vantagens -->
      <div class="gs-secao gs-vantagens">...</div>
      <!-- desvantagens -->
      <div class="gs-secao gs-desvantagens">...</div>
      <!-- raça -->
      <div class="gs-secao gs-racas">...</div>
    </div>
  </section>

  <!-- PÁGINA 2: EQUIPAMENTOS -->
  <section class="gs-page" data-page="equipamentos">
    <div class="gs-col gs-col-left">
      <img class="gs-portrait" />
      <div class="gs-secao gs-historia">
        <textarea name="system.identificacao.historia" />
      </div>
    </div>
    <div class="gs-col gs-col-mid-wide">
      <!-- equipamentos, consumíveis, mochila -->
    </div>
    <div class="gs-col gs-col-right-narrow">
      <!-- recursos (dinheiro) -->
      <!-- anotações -->
    </div>
  </section>

</form>
```

---

## Hexágonos — Implementação CSS

```css
.gs-hex {
  position: relative;
  width: 90px;
  height: 80px;
  clip-path: polygon(50% 0%, 100% 25%, 100% 75%, 50% 100%, 0% 75%, 0% 25%);
  background: var(--hex-bg);
  border: none; /* borda via pseudo-elemento maior */
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
}

/* Borda dourada via elemento wrapper maior */
.gs-hex-wrapper {
  position: relative;
  width: 96px;
  height: 86px;
  clip-path: polygon(50% 0%, 100% 25%, 100% 75%, 50% 100%, 0% 75%, 0% 25%);
  background: var(--hex-border);
  display: flex;
  align-items: center;
  justify-content: center;
}
```

---

## Navegação entre Páginas

Implementada via JavaScript puro no `activateListeners`:

```js
html.find(".gs-page-nav button").click(ev => {
  const page = ev.currentTarget.dataset.page;
  html.find(".gs-page").removeClass("active");
  html.find(`.gs-page[data-page="${page}"]`).addClass("active");
  html.find(".gs-page-nav button").removeClass("active");
  ev.currentTarget.classList.add("active");
});
// Ativar página padrão
html.find('.gs-page-nav button[data-page="personagem"]').click();
```

---

## Novos Campos no template.json

```json
"identificacao": {
  ...campos existentes...,
  "experiencia": 0,
  "status":     0,
  "reacao":     0,
  "reputacao":  0,
  "historia":   ""
}
```

---

## Tipografia via Google Fonts

Importar no topo do CSS:
```css
@import url('https://fonts.googleapis.com/css2?family=New+Rocker&family=Roboto+Condensed:wght@300;400;700&display=swap');
```

---

## Responsividade

A ficha é uma janela de aplicação desktop (Foundry VTT). Largura fixa de 1050px, altura 750px com scroll interno por coluna. Não é necessário layout responsivo para mobile.
