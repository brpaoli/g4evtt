/**
 * GURPS 4e — Ficha do Personagem
 */

import { rollVs } from "./main.mjs";
import { GURPS4eConfig } from "./config.mjs";

function prepararFormulaDano(formula) {
  const displayFormula = String(formula ?? "")
    .replace(/[−–—]/g, "-")
    .replace(/[＋]/g, "+")
    .replace(/\s+/g, " ")
    .trim();

  const partes = displayFormula ? displayFormula.split(/\s+/) : [];
  let tipoDano = "";

  if (partes.length > 1 && /^[^\d+\-*/]+$/u.test(partes[partes.length - 1])) {
    tipoDano = partes.pop();
  }

  const rollFormula = partes
    .join(" ")
    .replace(/\b(\d*)d(?!\d)/gi, (_match, qtd) => `${qtd || "1"}d6`)
    .replace(/\s*([+\-*/])\s*/g, "$1")
    .trim();

  return { displayFormula, rollFormula, tipoDano };
}

function normalizarTexto(valor) {
  return String(valor ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

function normalizarChave(valor) {
  return normalizarTexto(valor).replace(/\s+/g, "");
}

export class GURPS4eActorSheet extends ActorSheet {

  /** @override */
  static get defaultOptions() {
    return foundry.utils.mergeObject(super.defaultOptions, {
      classes: ["gurps4e", "sheet", "actor"],
      template: "systems/gurps4e-sistema/templates/actor/sheet.html",
      width: 1050,
      height: 750,
      tabs: [],
      dragDrop: [{ dragSelector: ".item-list .item, .gs-tr, .gs-tr-li, .gs-raca-item", dropSelector: null }],
    });
  }

  /** @override */
  getData() {
    const context = super.getData();
    const actor   = this.actor;

    // No Foundry v11/v12, system deve ser lido direto do actor
    const system = actor.system;

    // Expor explicitamente no contexto do template
    context.system = system;
    context.actor  = actor;

    // Separar itens por tipo
    context.vantagens    = actor.items.filter(i => i.type === "vantagem");
    context.desvantagens = actor.items.filter(i => i.type === "desvantagem");
    context.pericias     = actor.items.filter(i => i.type === "pericia");
    context.magias       = actor.items.filter(i => i.type === "magia");
    context.racas        = actor.items.filter(i => i.type === "raca");

    // Separar equipamentos por categoria
    const todosEquip = actor.items.filter(i => i.type === "equipamento");
    context.equipamentos     = todosEquip; // retrocompat
    context.itensEquipamento = todosEquip.filter(i => {
      const tipo = i.system?.tipo ?? "misc";
      const cat  = i.system?.categoria;
      return cat === "equipamento" || (!cat && ["arma","armadura","escudo"].includes(tipo));
    });
    context.itensConsumivel  = todosEquip.filter(i => {
      const tipo = i.system?.tipo ?? "misc";
      const cat  = i.system?.categoria;
      return cat === "consumivel" || (!cat && ["municao","pocao","scroll","alimento"].includes(tipo));
    });
    context.itensMochila     = todosEquip.filter(i => {
      const tipo = i.system?.tipo ?? "misc";
      const cat  = i.system?.categoria;
      if (cat) return cat === "mochila";
      return !["arma","armadura","escudo","municao","pocao","scroll","alimento"].includes(tipo);
    });

    // Configurações do sistema
    context.config      = GURPS4eConfig;
    context.isOwner     = actor.isOwner;
    context.isEditable  = this.isEditable;

    // Pontos totais da campanha
    context.pontosCampanha = game.settings.get("gurps4e-sistema", "pontosPadrao") ?? 150;

    // Calcular peso carregado
    context.pesoTotal = actor.items
      .filter(i => i.type === "equipamento")
      .reduce((sum, i) => sum + (i.system.peso ?? 0) * (i.system.quantidade ?? 1), 0)
      .toFixed(1);

    // Status de encumbrance
    const BL   = system.derivados?.BL ?? 20;
    const peso = parseFloat(context.pesoTotal);
    if      (peso <= BL)        context.encumbrance = { label: "Nenhum (0)",       pen: 0 };
    else if (peso <= BL * 2)    context.encumbrance = { label: "Leve (1)",         pen: 1 };
    else if (peso <= BL * 3)    context.encumbrance = { label: "Medio (2)",        pen: 2 };
    else if (peso <= BL * 6)    context.encumbrance = { label: "Pesado (3)",       pen: 3 };
    else                        context.encumbrance = { label: "Extra-Pesado (4)", pen: 4 };

    // Esquiva ajustada por encumbrance
    context.dodgeEff = (system.derivados?.dodge ?? 8) - context.encumbrance.pen;

    // Movimento efetivo (penalizado pelo encumbrance)
    context.movEfetivo = Math.max(1, (system.derivados?.basicMove ?? 5) - context.encumbrance.pen);

    // Colegios de magia agrupados
    context.magiasPorColegio = {};
    context.magias.forEach(m => {
      const col = m.system.colegio || "Sem Colegio";
      if (!context.magiasPorColegio[col]) context.magiasPorColegio[col] = [];
      context.magiasPorColegio[col].push(m);
    });

    // Cor do HP bar
    const hp = system.derivados?.hp;
    if (hp) {
      const pct = hp.value / hp.max;
      context.hpColor = pct > 0.5 ? "green" : pct > 0.25 ? "yellow" : "red";
    }

    return context;
  }

  /** @override */
  activateListeners(html) {
    super.activateListeners(html);

    if (!this.isEditable) return;

    // --- Navegação entre páginas ---
    html.find(".gs-page-btn").click(ev => {
      const page = ev.currentTarget.dataset.page;
      html.find(".gs-page").removeClass("active");
      html.find(`.gs-page[data-page="${page}"]`).addClass("active");
      html.find(".gs-page-btn").removeClass("active");
      ev.currentTarget.classList.add("active");
    });

    // --- Popup de detalhes ao clicar na imagem do item ---
    html.find(".item-img-small, .item-img-tiny").click(ev => {
      const id   = ev.currentTarget.closest(".item, tr.item, li.item").dataset.itemId;
      const item = this.actor.items.get(id);
      if (!item) return;
      this._mostrarPopupItem(item);
    });

    // --- Rolagens ---
html.find(".rolar-atributo").click(ev => {

  const attr =
    ev.currentTarget.dataset.attr;

  let valor;

  // Atributos principais
  if (["ST", "DX", "IQ", "HT"].includes(attr)) {

    const atributo =
      this.actor.system.atributos[attr];

    valor =
      atributo.effective ??
      atributo.value;
  }

  // Derivados
  else if (attr === "Will") {
    valor = this.actor.system.derivados.will;
  }

  else if (attr === "Per") {
    valor = this.actor.system.derivados.per;
  }

  else {
    valor = 10;
  }

  rollVs(valor, attr);
});

    html.find(".rolar-pericia").click(ev => {
      const li   = ev.currentTarget.closest(".item, tr.item");
      const id   = li?.dataset.itemId;
      const item = this.actor.items.get(id);
      if (!item) return;
      this._popupRolarPericia(item);
    });

    html.find(".rolar-esquiva").click(() => this.actor.rolarEsquiva());
    html.find(".rolar-aparar").click(() => this.actor.rolarAparar());
    html.find(".rolar-bloqueio").click(() => this.actor.rolarBloqueio());

    html.find(".rolar-livre").click(() => {
      const alvo  = parseInt(html.find(".rolar-livre-alvo").val()) || 10;
      const label = html.find(".rolar-livre-label").val() || "Rolagem Livre";
      rollVs(alvo, label);
    });

    // --- Atributos primários: editar valor efetivo preservando bônus gratuitos ---
    html.find(".atrib-effective-input").change(ev => {
      const attr = ev.currentTarget.dataset.attr;
      const atributo = this.actor.system.atributos?.[attr];
      if (!attr || !atributo) return;

      const valorAtual = Number(atributo.value) || 10;
      const valorEfetivo = Number(atributo.effective ?? atributo.value) || valorAtual;
      const bonusGratuito = valorEfetivo - valorAtual;
      const novoEfetivo = Number(ev.currentTarget.value) || valorEfetivo;
      const novoValorBase = novoEfetivo - bonusGratuito;

      this.actor.update({ [`system.atributos.${attr}.value`]: novoValorBase });
    });

    // --- Abrir compêndio ---
    html.find(".open-compendium").click(ev => {
      const packName = ev.currentTarget.dataset.pack;
      const pack = game.packs.get(`gurps4e-sistema.${packName}`);
      if (pack) {
        pack.render(true);
      } else {
        ui.notifications.warn(`Compêndio "${packName}" não encontrado.`);
      }
    });

    // --- CRUD Itens ---
    html.find(".item-create").click(ev => this._onItemCreate(ev));
    html.find(".item-edit").click(ev => {
      const id = ev.currentTarget.closest(".item").dataset.itemId;
      this.actor.items.get(id)?.sheet.render(true);
    });
    html.find(".item-delete").click(ev => {
      const id = ev.currentTarget.closest(".item").dataset.itemId;
      this.actor.items.get(id)?.delete();
    });

    // --- Equipar/Desequipar ---
    html.find(".item-equip").click(ev => {
      const id   = ev.currentTarget.closest(".item").dataset.itemId;
      const item = this.actor.items.get(id);
      if (item) item.update({ "system.equipped": !item.system.equipped });
    });

    // --- Pontos de perícia/magia inline ---
    html.find(".pericia-pts").change(ev => {
      const li  = ev.currentTarget.closest(".item, tr.item");
      const id  = li?.dataset.itemId;
      const val = Math.max(1, parseInt(ev.currentTarget.value) || 1);
      this.actor.items.get(id)?.update({ "system.pontos_gastos": val });
    });

    // --- Níveis de vantagens/desvantagens inline ---
    html.find(".item-nivel-input").change(ev => {
      const li = ev.currentTarget.closest(".item");
      const id = li?.dataset.itemId;
      const val = Math.max(0, parseInt(ev.currentTarget.value) || 0);
      this.actor.items.get(id)?.update({ "system.niveis": val });
    });

    // --- Quantidade de equipamento ---
    html.find(".equip-qtd").change(ev => {
      const id  = ev.currentTarget.closest(".item").dataset.itemId;
      const val = parseInt(ev.currentTarget.value) || 1;
      this.actor.items.get(id)?.update({ "system.quantidade": val });
    });

    // --- Abrir loja ---
    html.find(".btn-abrir-loja").click(() => {
      import("./shop.mjs").then(({ GURPS4eShop }) => {
        GURPS4eShop.abrir(this.actor);
      });
    });

    // --- Abrir compêndio ---
    html.find(".compendium-open").click(ev => {
      const packName = ev.currentTarget.dataset.pack;
      const pack = game.packs.get(`gurps4e-sistema.${packName}`);
      if (pack) pack.render(true);
    });

    // --- Enviar item para chat ---
    html.find(".item-to-chat").click(ev => {
      const id = ev.currentTarget.closest(".item").dataset.itemId;
      this.actor.items.get(id)?.toChat();
    });
  }

  async _onItemCreate(ev) {
    const type      = ev.currentTarget.dataset.type;
    const categoria = ev.currentTarget.dataset.categoria ?? "mochila";
    const itemData  = {
      name: `Novo(a) ${GURPS4eConfig.tiposItem[type] ?? type}`,
      type,
      system: type === "equipamento" ? { categoria } : {},
    };
    await Item.create(itemData, { parent: this.actor });
  }

  /* ---------------------------------------------------------- */
  /*  Popup de Rolagem de Perícia                               */
  /* ---------------------------------------------------------- */

  _popupRolarPericia(item) {
    const nivelBase = item.system?.nivel_efetivo ?? 10;

    const armasEquipadas = this.actor.items.filter(
      i => i.type === "equipamento" && i.system?.tipo === "arma" && i.system?.equipped && i.system?.dano
    );

    const opcoesArmas = armasEquipadas.length
      ? `<div class="form-group" style="margin-top:8px">
           <label style="font-size:0.85em;color:var(--gurps-muted,#aaa)">Arma para dano (se atacar):</label>
           <select class="popup-arma-sel" style="width:100%;margin-top:2px">
             <option value="">— Nenhuma / não é ataque —</option>
             ${armasEquipadas.map(a => `<option value="${a.id}">${a.name} (${a.system.dano})</option>`).join("")}
           </select>
         </div>`
      : "";

    const conteudo = `
      <div class="gurps4e-item-popup">
        <div class="popup-header">
          <img src="${item.img}" class="popup-img" />
          <div>
            <div class="popup-name">${item.name}</div>
            <div class="popup-type">Nível efetivo: <strong>${nivelBase}</strong></div>
          </div>
        </div>
        <div class="popup-detalhes" style="margin-top:6px">
          <div class="form-group">
            <label>Modificador (bônus/penalidade):</label>
            <input class="popup-mod-input" type="number" value="0"
              style="width:80px;text-align:center;margin-top:4px;font-size:1.1em" />
          </div>
          <div class="popup-row" style="margin-top:6px">
            <span class="popup-label">Alvo ajustado:</span>
            <span class="popup-alvo-display" style="font-size:1.2em;font-weight:bold;color:var(--gurps-gold,#c9a227)">${nivelBase}</span>
          </div>
          ${opcoesArmas}
        </div>
      </div>`;

    new Dialog({
      title: `${item.name} — Rolagem`,
      content: conteudo,
      buttons: {
        rolar: {
          label: "🎲 Rolar",
          callback: html => {
            const mod    = parseInt(html.find(".popup-mod-input").val()) || 0;
            const alvo   = nivelBase + mod;
            const armaId = html.find(".popup-arma-sel").val();
            const arma   = armaId ? this.actor.items.get(armaId) : null;
            this._executarRolagemPericia(item, alvo, mod, arma);
          },
        },
        cancelar: { label: "Cancelar" },
      },
      default: "rolar",
      render: html => {
        html.find(".popup-mod-input").on("input", ev => {
          const mod = parseInt(ev.currentTarget.value) || 0;
          html.find(".popup-alvo-display").text(nivelBase + mod);
        });
      },
    }, { classes: ["gurps4e", "item-popup-dialog"], width: 400 }).render(true);
  }

  async _executarRolagemPericia(item, alvo, mod, arma) {
    const { rollVs } = await import("./main.mjs");
    const label = mod !== 0
      ? `${item.name} (${mod > 0 ? "+" : ""}${mod})`
      : item.name;

    const resultado = await rollVs(alvo, label);

    // Se havia arma selecionada e a rolagem foi sucesso, perguntar se quer rolar dano
    if (arma && resultado.success) {
      setTimeout(() => this._popupAtaque(arma, item), 400);
    }
  }

  /* ---------------------------------------------------------- */
  /*  Popup de Ataque com Arma                                  */
  /* ---------------------------------------------------------- */

  async _popupAtaque(arma, pericia = null, empunhaduraForcada = null) {
    const thr       = this.actor.system.derivados?.thrust ?? "1d-2";
    const sw        = this.actor.system.derivados?.swing  ?? "1d";
    const empunhaduras = this._getEmpunhaduras(arma);
    const tagsEmpunhadura = this._getTagsEmpunhadura(arma);

    if (empunhaduras.length && !empunhaduraForcada && tagsEmpunhadura.umaMao && tagsEmpunhadura.duasMaos) {
      return this._popupEscolherEmpunhadura(arma, pericia, empunhaduras);
    }

    const empunhadura =
      empunhaduraForcada ??
      this._selecionarEmpunhaduraPorTags(arma) ??
      this._selecionarEmpunhaduraPorPericia(arma, pericia);

    if (empunhaduras.length && !empunhadura) {
      return this._popupEscolherEmpunhadura(arma, pericia, empunhaduras);
    }

    const danoBruto = empunhadura?.dano ?? arma.system.dano ?? "";
    const empunhaduraLabel = empunhadura?.label ? ` (${empunhadura.label})` : "";

    const usaThr = /\bthr\b/i.test(danoBruto);
    const usaSw  = /\bsw\b/i.test(danoBruto);

    const danoImpulso = this._resolverDano(danoBruto, thr, sw, "thr");
    const danoGolpe   = this._resolverDano(danoBruto, thr, sw, "sw");

    if (usaThr && !usaSw) return this._popupDano(arma, `Impulso${empunhaduraLabel}`, danoImpulso);
    if (usaSw && !usaThr) return this._popupDano(arma, `Golpe${empunhaduraLabel}`,   danoGolpe);

    // Arma usa os dois tipos — perguntar
    const conteudo = `
      <div class="gurps4e-item-popup">
        <div class="popup-header">
          <img src="${arma.img}" class="popup-img" />
          <div>
            <div class="popup-name">${arma.name}</div>
            <div class="popup-type">Escolha o tipo de dano${empunhaduraLabel}</div>
          </div>
        </div>
        <div class="popup-detalhes" style="margin-top:8px">
          <div class="popup-row">
            <span class="popup-label">⚡ Impulso (thr)</span>
            <span class="popup-val">${danoImpulso}</span>
          </div>
          <div class="popup-row">
            <span class="popup-label">⚔️ Golpe (sw)</span>
            <span class="popup-val">${danoGolpe}</span>
          </div>
        </div>
      </div>`;

    new Dialog({
      title: `${arma.name} — Tipo de Dano`,
      content: conteudo,
      buttons: {
        impulso: {
          label: `⚡ Impulso — ${danoImpulso}`,
          callback: () => this._popupDano(arma, `Impulso${empunhaduraLabel}`, danoImpulso),
        },
        golpe: {
          label: `⚔️ Golpe — ${danoGolpe}`,
          callback: () => this._popupDano(arma, `Golpe${empunhaduraLabel}`, danoGolpe),
        },
        cancelar: { label: "Cancelar" },
      },
      default: "golpe",
    }, { classes: ["gurps4e", "item-popup-dialog"], width: 420 }).render(true);
  }

  _getEmpunhaduras(arma) {
    const dados = arma.system?.empunhaduras;
    if (!dados) return [];

    const entradas = Array.isArray(dados)
      ? dados
      : Object.entries(dados).map(([id, valor]) => ({ id, ...valor }));

    return entradas
      .filter(e => e?.dano)
      .map(e => ({
        id: e.id ?? e.modo ?? e.label ?? e.nome ?? "",
        label: e.label ?? e.nome ?? e.id ?? e.modo ?? "Empunhadura",
        dano: e.dano,
        pericias: Array.isArray(e.pericias)
          ? e.pericias
          : String(e.pericias ?? "").split(",").map(p => p.trim()).filter(Boolean),
      }));
  }

  _getTagsEmpunhadura(arma) {
    const tags = Array.isArray(arma.system?.tags)
      ? arma.system.tags
      : String(arma.system?.tags ?? "").split(",");
    const chaves = tags.map(normalizarChave);

    return {
      umaMao: chaves.includes("umamao"),
      duasMaos: chaves.includes("duasmaos"),
    };
  }

  _selecionarEmpunhaduraPorTags(arma) {
    const empunhaduras = this._getEmpunhaduras(arma);
    const tags = this._getTagsEmpunhadura(arma);
    if (!empunhaduras.length || (tags.umaMao && tags.duasMaos)) return null;

    if (tags.umaMao) {
      return empunhaduras.find(emp => normalizarChave(emp.id).includes("umamao")) ?? null;
    }
    if (tags.duasMaos) {
      return empunhaduras.find(emp => normalizarChave(emp.id).includes("duasmaos")) ?? null;
    }

    return null;
  }

  _selecionarEmpunhaduraPorPericia(arma, pericia) {
    const empunhaduras = this._getEmpunhaduras(arma);
    if (!empunhaduras.length || !pericia?.name) return null;

    const nomePericia = normalizarTexto(pericia.name);
    const matches = empunhaduras.filter(emp =>
      emp.pericias.some(p => normalizarTexto(p) === nomePericia)
    );

    return matches.length === 1 ? matches[0] : null;
  }

  _popupEscolherEmpunhadura(arma, pericia, empunhaduras) {
    const linhas = empunhaduras.map(emp => `
      <div class="popup-row">
        <span class="popup-label">${emp.label}</span>
        <span class="popup-val">${emp.dano}</span>
      </div>`).join("");

    const buttons = {};
    empunhaduras.forEach((emp, index) => {
      const key = emp.id || `empunhadura${index}`;
      buttons[key] = {
        label: `${emp.label} - ${emp.dano}`,
        callback: () => this._popupAtaque(arma, pericia, emp),
      };
    });
    buttons.cancelar = { label: "Cancelar" };

    new Dialog({
      title: `${arma.name} - Empunhadura`,
      content: `
        <div class="gurps4e-item-popup">
          <div class="popup-header">
            <img src="${arma.img}" class="popup-img" />
            <div>
              <div class="popup-name">${arma.name}</div>
              <div class="popup-type">Escolha a empunhadura</div>
            </div>
          </div>
          <div class="popup-detalhes" style="margin-top:8px">${linhas}</div>
        </div>`,
      buttons,
      default: empunhaduras[0]?.id || empunhaduras[0]?.label,
    }, { classes: ["gurps4e", "item-popup-dialog"], width: 430 }).render(true);
  }

  async _popupDano(arma, tipoAtaque, formulaDano) {
    const dano = prepararFormulaDano(formulaDano);
    let rollDano, totalDano;
    try {
      rollDano  = await new Roll(dano.rollFormula).evaluate();
      totalDano = rollDano.total;
    } catch(e) {
      console.warn("GURPS 4e | Formula de dano invalida:", formulaDano, dano.rollFormula, e);
      totalDano = "?";
    }

    const corAtaque = tipoAtaque === "Impulso" ? "#2a4a6a" : "#4a2a2a";
    const speaker   = ChatMessage.getSpeaker({ actor: this.actor });

    const dadosFaces = rollDano
      ? rollDano.terms.filter(t => t.results).flatMap(t => t.results)
          .map(r => `<span class="die-face">${r.result}</span>`).join("")
      : "";

    await ChatMessage.create({
      speaker,
      content: `
        <div class="gurps4e-roll-card">
          <div class="roll-header" style="background:${corAtaque};">
            <span class="roll-label">⚔️ ${this.actor.name} — ${arma.name} (${tipoAtaque})</span>
          </div>
          <div class="roll-body">
            <div class="roll-details" style="text-align:center;padding:8px 0">
              <div style="font-size:0.85em;color:#aaa">Fórmula: ${dano.displayFormula}</div>
              <div style="font-size:1.6em;font-weight:bold;color:#e8c96a;margin-top:4px">
                ${totalDano}
                ${dano.tipoDano ? `<span style="font-size:0.6em;color:#aaa"> ${dano.tipoDano}</span>` : ""}
              </div>
            </div>
            ${dadosFaces ? `<div class="roll-dice" style="justify-content:center">${dadosFaces}</div>` : ""}
          </div>
        </div>`,
      rolls: rollDano ? [rollDano] : [],
      sound: CONFIG.sounds.dice,
    });
  }

  _resolverDano(formula, thr, sw, tipo) {
    const opcoes = String(formula ?? "")
      .split("/")
      .map(opcao => opcao.trim())
      .filter(Boolean);
    const formulaEscolhida =
      opcoes.find(opcao => new RegExp(`\\b${tipo}\\b`, "i").test(opcao)) ??
      opcoes[0] ??
      "";

    const partes   = formulaEscolhida.trim().split(/\s+/);
    const tipoDano = partes.length > 1 ? partes[partes.length - 1] : "";
    const base     = partes.slice(0, partes.length > 1 ? -1 : undefined).join(" ");
    let resolvido  = base
      .replace(/\bthr\b/gi, thr)
      .replace(/\bsw\b/gi,  sw);
    return tipoDano ? `${resolvido} ${tipoDano}` : resolvido;
  }

  /* ---------------------------------------------------------- */
  /*  Popup de Detalhes do Item                                 */
  /* ---------------------------------------------------------- */

  _mostrarPopupItem(item) {
    const s      = item.system ?? {};
    const linhas = [];
    const add    = (label, valor) => {
      if (valor !== undefined && valor !== null && valor !== "" && valor !== 0)
        linhas.push(`<div class="popup-row"><span class="popup-label">${label}</span><span class="popup-val">${valor}</span></div>`);
    };

    switch (item.type) {
      case "vantagem":
      case "desvantagem":
        add("Pontos",     s.pontos);
        add("Níveis",     s.niveis > 1 ? s.niveis : null);
        add("Categoria",  s.categoria);
        break;
      case "pericia":
        add("Atributo Base",  s.atributo_base);
        add("Dificuldade",    s.dificuldade);
        add("Nível Efetivo",  s.nivel_efetivo);
        add("Pontos Gastos",  s.pontos_gastos);
        add("Especialização", s.especializacao);
        break;
      case "magia":
        add("Colégio",        s.colegio);
        add("Custo Mana",     s.custo_mana);
        add("Manutenção",     s.custo_mana_manutencao);
        add("Conjuração",     s.tempo_conjuracao);
        add("Duração",        s.duracao);
        add("Alcance",        s.alcance);
        add("Nível Efetivo",  s.nivel_efetivo);
        add("Pontos Gastos",  s.pontos_gastos);
        add("Pré-requisitos", s.pre_requisitos);
        break;
      case "equipamento":
        add("Tipo",       s.tipo);
        add("Dano",       s.dano);
        if (s.empunhaduras?.umaMao?.dano) add("Dano 1 mao", s.empunhaduras.umaMao.dano);
        if (s.empunhaduras?.duasMaos?.dano) add("Dano 2 maos", s.empunhaduras.duasMaos.dano);
        add("DR",         s.DR > 0 ? s.DR : null);
        add("Alcance",    s.alcance);
        add("Cadência",   s.cadencia);
        add("Peso",       s.peso ? `${s.peso} kg` : null);
        add("Custo",      s.custo ? `$${s.custo}` : null);
        add("Quantidade", s.quantidade);
        break;
      case "raca": {
        add("Custo em Pontos", s.pontos);
        const mods   = s.modificadores ?? {};
        const modStr = Object.entries(mods)
          .filter(([, v]) => v !== 0)
          .map(([k, v]) => `${k} ${v > 0 ? "+" : ""}${v}`)
          .join(", ");
        add("Modificadores", modStr || null);
        break;
      }
    }

    const descricao = s.descricao || s.notas || "";
    new Dialog({
      title: item.name,
      content: `
        <div class="gurps4e-item-popup">
          <div class="popup-header">
            <img src="${item.img}" class="popup-img" />
            <div>
              <div class="popup-name">${item.name}</div>
              <div class="popup-type">${GURPS4eConfig.tiposItem?.[item.type] ?? item.type}</div>
            </div>
          </div>
          ${linhas.length ? `<div class="popup-detalhes">${linhas.join("")}</div>` : ""}
          ${descricao ? `<div class="popup-descricao">${descricao}</div>` : ""}
        </div>`,
      buttons: { fechar: { label: "Fechar" } },
      default: "fechar",
    }, { classes: ["gurps4e", "item-popup-dialog"], width: 400 }).render(true);
  }

  /** @override */
  async _onDropItemCreate(itemData) {

    // Para magias, resolver e adicionar toda a cadeia de pré-requisitos
    if (itemData.type === "magia") {
      return this._criarMagiaComPreRequisitos(itemData);
    }

    // Impede múltiplas raças
    if (itemData.type === "raca") {

      const racas = this.actor.items.filter(
        i => i.type === "raca"
      );

      if (racas.length > 0) {

        ui.notifications.warn(
          "O personagem já possui uma raça."
        );

        return;
      }
    }

    // Cria item
    const created =
      await super._onDropItemCreate(itemData);

    // Foundry retorna ARRAY
    const itemCriado = Array.isArray(created)
      ? created[0]
      : created;

    // Aplicar vantagens/desvantagens
    if (itemCriado?.type === "raca") {

      await this.actor.aplicarRaca(
        itemCriado
      );
    }

    return created;
  }

  /**
   * Ao adicionar uma magia, percorre recursivamente a cadeia de
   * pré-requisitos e adiciona as magias/vantagens faltantes na ficha,
   * do mais básico ao mais avançado.
   */
  async _criarMagiaComPreRequisitos(itemData) {
    const magiasNaFicha = new Set(
      this.actor.items
        .filter(i => i.type === "magia")
        .map(i => normalizarTexto(i.name))
    );

    const vantagensNaFicha = new Map(
      this.actor.items
        .filter(i => i.type === "vantagem")
        .map(i => [normalizarTexto(i.name), i])
    );

    const cadeia = {
      magias: [],
      vantagens: new Map(),
    };

    await this._resolverCadeiaPreRequisitos(
      itemData.name,
      itemData.system?.pre_requisitos ?? "",
      magiasNaFicha,
      cadeia,
      new Set()
    );

    const magiasFaltantes = cadeia.magias.filter(m => !magiasNaFicha.has(normalizarTexto(m.name)));
    const vantagensFaltantes = [];
    const vantagensParaAtualizar = [];

    for (const req of cadeia.vantagens.values()) {
      const itemExistente = vantagensNaFicha.get(normalizarTexto(req.name));
      const nivelNecessario = Math.max(1, Number(req.nivel) || 1);

      if (!itemExistente) {
        const data = foundry.utils.deepClone(req.data);
        if (!data.system) data.system = {};
        data.system.niveis = Math.max(Number(data.system.niveis) || 1, nivelNecessario);
        vantagensFaltantes.push(data);
        continue;
      }

      const nivelAtual = Math.max(0, Number(itemExistente.system?.niveis) || 0);
      if (nivelAtual < nivelNecessario) {
        vantagensParaAtualizar.push({
          item: itemExistente,
          nivel: nivelNecessario,
        });
      }
    }

    const faltam = [...vantagensFaltantes, ...magiasFaltantes];
    const precisaAtualizarVantagem = vantagensParaAtualizar.length > 0;

    if (faltam.length > 0 || precisaAtualizarVantagem) {
      const listaVantagens = vantagensFaltantes
        .map(v => `<li><strong>${v.name}</strong> nível ${v.system?.niveis ?? 1}</li>`)
        .join("");
      const listaAtualizacoes = vantagensParaAtualizar
        .map(v => `<li><strong>${v.item.name}</strong> para nível ${v.nivel}</li>`)
        .join("");
      const listaMagias = magiasFaltantes
        .map(m => `<li><strong>${m.name}</strong></li>`)
        .join("");

      const confirmar = await Dialog.confirm({
        title: `Pré-requisitos — ${itemData.name}`,
        content: `
          <p>A magia <strong>${itemData.name}</strong> exige os seguintes pré-requisitos:</p>
          ${listaVantagens ? `<p><strong>Vantagens:</strong></p><ul style="margin:8px 0 12px 16px">${listaVantagens}</ul>` : ""}
          ${listaAtualizacoes ? `<p><strong>Atualizações:</strong></p><ul style="margin:8px 0 12px 16px">${listaAtualizacoes}</ul>` : ""}
          ${listaMagias ? `<p><strong>Magias:</strong></p><ul style="margin:8px 0 12px 16px">${listaMagias}</ul>` : ""}
          <p>Deseja adicioná-las automaticamente à ficha?</p>
        `,
        yes: () => true,
        no:  () => false,
      });

      if (confirmar) {
        for (const vantagemData of vantagensFaltantes) {
          await Item.create(vantagemData, { parent: this.actor });
        }

        for (const atualizacao of vantagensParaAtualizar) {
          await atualizacao.item.update({ "system.niveis": atualizacao.nivel });
        }

        for (const magiaData of magiasFaltantes) {
          await Item.create(magiaData, { parent: this.actor });
        }
      }
    }

    return super._onDropItemCreate(itemData);
  }

  async _resolverCadeiaPreRequisitos(nomeMagia, preRequisito, naFicha, cadeia, visitados) {
    if (!preRequisito || preRequisito === "—" || preRequisito === "") return [];
    const chaveMagia = normalizarTexto(nomeMagia);
    if (visitados.has(chaveMagia)) return [];
    visitados.add(chaveMagia);

    const requisitos = preRequisito
      .split(/,|;| e /i)
      .map(s => s.trim())
      .filter(Boolean);

    for (const requisito of requisitos) {
      const aptidao = this._extrairAptidaoMagica(requisito);
      if (aptidao) {
        const doc = await this._buscarVantagemNoCompendio("Aptidão Mágica");
        if (!doc) continue;

        const chave = normalizarTexto(doc.name);
        const atual = cadeia.vantagens.get(chave);
        if (!atual || atual.nivel < aptidao.nivel) {
          cadeia.vantagens.set(chave, {
            name: doc.name,
            nivel: aptidao.nivel,
            data: doc.toObject(),
          });
        }
        continue;
      }

      const doc = await this._buscarMagiaNoCompendio(requisito);
      if (!doc) continue;

      await this._resolverCadeiaPreRequisitos(
        doc.name,
        doc.system?.pre_requisitos ?? "",
        naFicha,
        cadeia,
        visitados
      );

      const chave = normalizarTexto(doc.name);
      if (!naFicha.has(chave) && !cadeia.magias.some(m => normalizarTexto(m.name) === chave)) {
        cadeia.magias.push(doc.toObject());
      }
    }
  }

  async _buscarMagiaNoCompendio(nome) {
    const pack = game.packs.get("gurps4e-sistema.magias");
    if (!pack) return null;
    await pack.getIndex();
    const alvo = normalizarTexto(nome);
    const entrada = pack.index.find(e => normalizarTexto(e.name) === alvo);
    if (!entrada) return null;
    return pack.getDocument(entrada._id);
  }

  async _buscarVantagemNoCompendio(nome) {
    const pack = game.packs.get("gurps4e-sistema.vantagens");
    if (!pack) return null;
    await pack.getIndex();
    const alvo = normalizarTexto(nome);
    const entrada = pack.index.find(e => normalizarTexto(e.name) === alvo);
    if (!entrada) return null;
    return pack.getDocument(entrada._id);
  }

  _extrairAptidaoMagica(texto) {
    const requisito = normalizarTexto(texto);
    const match = requisito.match(/\b(?:aptidao magica|magery)\s*(\d+)?\b/);
    if (!match) return null;
    return { nivel: Math.max(1, Number(match[1]) || 1) };
  }
}

/* ============================================================ */
/*  Ficha de Monstro                                            */
/* ============================================================ */

export class GURPS4eMonsterSheet extends ActorSheet {

  static get defaultOptions() {
    return foundry.utils.mergeObject(super.defaultOptions, {
      classes: ["gurps4e", "sheet", "actor", "monster"],
      template: "systems/gurps4e-sistema/templates/actor/monster-sheet.html",
      width: 700,
      height: 560,
      tabs: [{ navSelector: ".sheet-tabs", contentSelector: ".sheet-body", initial: "stats" }],
    });
  }

  getData() {
    const context = super.getData();
    const actor   = this.actor;
    context.system = actor.system;
    context.actor  = actor;
    return context;
  }

  activateListeners(html) {
    super.activateListeners(html);
    if (!this.isEditable) return;

    // Rolar atributo
    html.find(".rolar-atributo").click(ev => {
      const attr = ev.currentTarget.dataset.attr;
      this.actor.rolarAtributo(attr);
    });

    // Rolar esquiva
    html.find(".rolar-esquiva").click(() => this.actor.rolarEsquiva());

    // Rolagem livre
    html.find(".rolar-livre").click(() => {
      const alvo  = parseInt(html.find(".rolar-livre-alvo").val()) || 10;
      const label = html.find(".rolar-livre-label").val() || "Rolagem";
      import("./main.mjs").then(({ rollVs }) => rollVs(alvo, label));
    });

    // Adicionar ataque
    html.find(".btn-criar-ataque").click(() => this._adicionarAtaque());

    // Rolar ataque
    html.find(".btn-rolar-ataque").click(ev => {
      const idx    = parseInt(ev.currentTarget.closest(".ataque-row").dataset.ataqueIdx);
      const ataque = this.actor.system.ataques[idx];
      if (ataque) this._popupAtaqueMonstro(ataque);
    });

    // Deletar ataque
    html.find(".btn-deletar-ataque").click(ev => {
      const idx    = parseInt(ev.currentTarget.closest(".ataque-row").dataset.ataqueIdx);
      const ataques = foundry.utils.deepClone(this.actor.system.ataques ?? []);
      ataques.splice(idx, 1);
      this.actor.update({ "system.ataques": ataques });
    });

    // Salvar campo de ataque ao sair do input
    html.find(".ataque-campo").change(ev => {
      const row    = ev.currentTarget.closest(".ataque-row");
      const idx    = parseInt(row.dataset.ataqueIdx);
      const campo  = ev.currentTarget.dataset.campo;
      const valor  = campo === "nivel" ? parseInt(ev.currentTarget.value) || 10 : ev.currentTarget.value;
      const ataques = foundry.utils.deepClone(this.actor.system.ataques ?? []);
      if (ataques[idx]) {
        ataques[idx][campo] = valor;
        this.actor.update({ "system.ataques": ataques });
      }
    });
  }

  async _adicionarAtaque() {
    const ataques = foundry.utils.deepClone(this.actor.system.ataques ?? []);
    ataques.push({ nome: "Novo Ataque", nivel: 10, dano: "1d-1 conc", alcance: "C", notas: "" });
    await this.actor.update({ "system.ataques": ataques });
  }

  async _popupAtaqueMonstro(ataque) {
    const { rollVs } = await import("./main.mjs");
    const thr = this.actor.system.derivados?.thrust ?? "1d-2";
    const sw  = this.actor.system.derivados?.swing  ?? "1d";

    const danoBruto   = ataque.dano ?? "";
    const danoResolvido = danoBruto
      .replace(/\bthr\b/gi, thr)
      .replace(/\bsw\b/gi,  sw);

    const conteudo = `
      <div class="gurps4e-item-popup">
        <div class="popup-header">
          <img src="${this.actor.img}" class="popup-img" />
          <div>
            <div class="popup-name">${ataque.nome}</div>
            <div class="popup-type">${this.actor.name}</div>
          </div>
        </div>
        <div class="popup-detalhes">
          <div class="popup-row">
            <span class="popup-label">Nível de ataque</span>
            <span class="popup-val">${ataque.nivel}</span>
          </div>
          <div class="popup-row">
            <span class="popup-label">Dano</span>
            <span class="popup-val">${danoResolvido}</span>
          </div>
          ${ataque.alcance ? `<div class="popup-row"><span class="popup-label">Alcance</span><span class="popup-val">${ataque.alcance}</span></div>` : ""}
          ${ataque.notas  ? `<div class="popup-row"><span class="popup-label">Notas</span><span class="popup-val">${ataque.notas}</span></div>` : ""}
        </div>
        <div class="form-group form-rolagem" style="margin-top:8px">
          <label>Modificador:</label>
          <input class="popup-mod-input" type="number" value="0" style="width:70px;text-align:center;margin-left:8px" />
          <span style="margin-left:8px;color:var(--gurps-muted,#aaa);font-size:0.85em">
            Nível de Habilidade: <strong class="popup-alvo-display">${ataque.nivel}</strong>
          </span>
        </div>
      </div>`;

    new Dialog({
      title: `${this.actor.name} — ${ataque.nome}`,
      content: conteudo,
      buttons: {
        ataque: {
          label: "🎲 Rolar Ataque",
          callback: async html => {
            const mod  = parseInt(html.find(".popup-mod-input").val()) || 0;
            const alvo = ataque.nivel + mod;
            const res  = await rollVs(alvo, `${this.actor.name} — ${ataque.nome}`);
            if (res.success) {
              setTimeout(() => this._rolarDanoMonstro(ataque, danoResolvido), 400);
            }
          },
        },
        dano: {
          label: "🩸 Só Dano",
          callback: () => this._rolarDanoMonstro(ataque, danoResolvido),
        },
        cancelar: { label: "Cancelar" },
      },
      default: "ataque",
      render: html => {
        html.find(".popup-mod-input").on("input", ev => {
          const mod = parseInt(ev.currentTarget.value) || 0;
          html.find(".popup-alvo-display").text(ataque.nivel + mod);
        });
      },
    }, { classes: ["gurps4e", "item-popup-dialog"], width: 400 }).render(true);
  }

  async _rolarDanoMonstro(ataque, danoResolvido) {
    const dano    = prepararFormulaDano(danoResolvido);
    const speaker = ChatMessage.getSpeaker({ actor: this.actor });

    let rollDano, totalDano;
    try {
      rollDano  = await new Roll(dano.rollFormula).evaluate();
      totalDano = rollDano.total;
    } catch(e) {
      console.warn("GURPS 4e | Formula de dano invalida:", danoResolvido, dano.rollFormula, e);
      totalDano = "?";
    }

    const dadosFaces = rollDano
      ? rollDano.terms.filter(t => t.results).flatMap(t => t.results)
          .map(r => `<span class="die-face">${r.result}</span>`).join("")
      : "";

    await ChatMessage.create({
      speaker,
      content: `
        <div class="gurps4e-roll-card">
          <div class="roll-header" style="background:#4a2a2a;">
            <span class="roll-label">🩸 ${this.actor.name} — ${ataque.nome} (Dano)</span>
          </div>
          <div class="roll-body">
            <div class="roll-details" style="text-align:center;padding:8px 0">
              <div style="font-size:0.85em;color:#aaa">Fórmula: ${dano.displayFormula}</div>
              <div style="font-size:1.6em;font-weight:bold;color:#e8c96a;margin-top:4px">
                ${totalDano}${dano.tipoDano ? ` <span style="font-size:0.6em;color:#aaa">${dano.tipoDano}</span>` : ""}
              </div>
            </div>
            ${dadosFaces ? `<div class="roll-dice" style="justify-content:center">${dadosFaces}</div>` : ""}
          </div>
        </div>`,
      rolls: rollDano ? [rollDano] : [],
      sound: CONFIG.sounds.dice,
    });
  }
}
