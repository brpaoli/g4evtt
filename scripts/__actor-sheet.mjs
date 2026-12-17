/**
 * GURPS 4e — Ficha do Personagem
 */

import { rollVs } from "./main.mjs";
import { GURPS4eConfig } from "./config.mjs";

export class GURPS4eActorSheet extends ActorSheet {

  /** @override */
  static get defaultOptions() {
    return foundry.utils.mergeObject(super.defaultOptions, {
      classes: ["gurps4e", "sheet", "actor"],
      template: "systems/gurps4e-sistema/templates/actor/sheet.html",
      width: 820,
      height: 700,
      tabs: [
        {
          navSelector: ".sheet-tabs",
          contentSelector: ".sheet-body",
          initial: "atributos",
        },
      ],
      dragDrop: [{ dragSelector: ".item-list .item", dropSelector: null }],
    });
  }

  /** @override */
  getData() {
    const context = super.getData();
    const system  = context.system;
    const actor   = this.actor;

    // Separar itens por tipo
    context.vantagens    = actor.items.filter(i => i.type === "vantagem");
    context.desvantagens = actor.items.filter(i => i.type === "desvantagem");
    context.pericias     = actor.items.filter(i => i.type === "pericia");
    context.magias       = actor.items.filter(i => i.type === "magia");
    context.equipamentos = actor.items.filter(i => i.type === "equipamento");
    context.racas        = actor.items.filter(i => i.type === "raca");

    // Configurações do sistema
    context.config      = GURPS4eConfig;
    context.isOwner     = this.actor.isOwner;
    context.isEditable  = this.isEditable;

    // Pontos totais da campanha
    context.pontosCampanha = game.settings.get("gurps4e-sistema", "pontosPadrao") ?? 150;

    // Calcular peso carregado
    context.pesoTotal = actor.items
      .filter(i => i.type === "equipamento")
      .reduce((sum, i) => sum + (i.system.peso ?? 0) * (i.system.quantidade ?? 1), 0)
      .toFixed(1);

    // Status de encumbrance
    const BL = system.derivados?.BL ?? 20;
    const peso = parseFloat(context.pesoTotal);
    if      (peso <= BL)        context.encumbrance = { label: "Nenhum (0)",    pen: 0 };
    else if (peso <= BL * 2)    context.encumbrance = { label: "Leve (1)",      pen: 1 };
    else if (peso <= BL * 3)    context.encumbrance = { label: "Médio (2)",     pen: 2 };
    else if (peso <= BL * 6)    context.encumbrance = { label: "Pesado (3)",    pen: 3 };
    else                        context.encumbrance = { label: "Extra-Pesado (4)", pen: 4 };

    // Esquiva ajustada por encumbrance
    context.dodgeEff = (system.derivados?.dodge ?? 8) - context.encumbrance.pen;

    // Colégios de magia agrupados
    context.magiasPorColegio = {};
    context.magias.forEach(m => {
      const col = m.system.colegio || "Sem Colégio";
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

    // --- Rolagens ---
    html.find(".rolar-atributo").click(ev => {
      const attr = ev.currentTarget.dataset.attr;
      this.actor.rolarAtributo(attr);
    });

    html.find(".rolar-pericia").click(ev => {
      const id = ev.currentTarget.closest(".item").dataset.itemId;
      this.actor.rolarPericia(id);
    });

    html.find(".rolar-esquiva").click(() => this.actor.rolarEsquiva());

    html.find(".rolar-livre").click(() => {
      const alvo = parseInt(html.find(".rolar-livre-alvo").val()) || 10;
      const label = html.find(".rolar-livre-label").val() || "Rolagem Livre";
      rollVs(alvo, label);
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
      const id = ev.currentTarget.closest(".item").dataset.itemId;
      const item = this.actor.items.get(id);
      if (item) item.update({ "system.equipped": !item.system.equipped });
    });

    // --- Nível de perícia/magia inline ---
    html.find(".pericia-nivel").change(ev => {
      const id  = ev.currentTarget.closest(".item").dataset.itemId;
      const val = parseInt(ev.currentTarget.value) || 1;
      this.actor.items.get(id)?.update({ "system.nivel_relativo": val });
    });

    // --- Quantidade de equipamento ---
    html.find(".equip-qtd").change(ev => {
      const id  = ev.currentTarget.closest(".item").dataset.itemId;
      const val = parseInt(ev.currentTarget.value) || 1;
      this.actor.items.get(id)?.update({ "system.quantidade": val });
    });

    // --- Pontos totais da campanha inline ---
    html.find(".pontos-totais-input").change(ev => {
      const val = parseInt(ev.currentTarget.value) || 150;
      this.actor.update({ "system.identificacao.pontos_totais": val });
    });

    // --- Dinheiro inicial inline ---
    html.find(".dinheiro-inicial-input").change(ev => {
      const val = parseInt(ev.currentTarget.value) || 1000;
      this.actor.update({ "system.identificacao.dinheiro_inicial": val });
    });

    // --- Drag do compêndio ---
    html.find(".compendium-open").click(ev => {
      const packName = ev.currentTarget.dataset.pack;
      const pack = game.packs.get(`gurps4e-sistema.${packName}`);
      if (pack) pack.render(true);
    });

    // Enviar item para chat
    html.find(".item-to-chat").click(ev => {
      const id = ev.currentTarget.closest(".item").dataset.itemId;
      this.actor.items.get(id)?.toChat();
    });
  }

  async _onItemCreate(ev) {
    const type = ev.currentTarget.dataset.type;
    const itemData = {
      name: `Novo(a) ${GURPS4eConfig.tiposItem[type] ?? type}`,
      type,
    };
    await Item.create(itemData, { parent: this.actor });
  }

  /** @override — aceita drop de itens do compêndio */
  async _onDropItemCreate(itemData) {
    // Para magias, resolver e adicionar toda a cadeia de pré-requisitos
    if (itemData.type === "magia") {
      return this._criarMagiaComPreRequisitos(itemData);
    }
    return super._onDropItemCreate(itemData);
  }

  /**
   * Ao adicionar uma magia, percorre recursivamente a cadeia de pré-requisitos
   * e adiciona todas as magias faltantes na ficha, do mais básico ao mais avançado.
   */
  async _criarMagiaComPreRequisitos(itemData) {
    // Nomes de magias já na ficha
    const magicsNaFicha = new Set(
      this.actor.items
        .filter(i => i.type === "magia")
        .map(i => i.name)
    );

    // Resolver cadeia completa de pré-requisitos
    const cadeia = await this._resolverCadeiaPreRequisitos(
      itemData.name,
      itemData.system?.pre_requisitos ?? "",
      magicsNaFicha,
      new Set()
    );

    // Separar o que falta adicionar (pré-requisitos) da magia principal
    const faltam = cadeia.filter(m => !magicsNaFicha.has(m.name));

    if (faltam.length === 0) {
      // Nenhum pré-req faltando, adicionar direto
      return super._onDropItemCreate(itemData);
    }

    // Montar texto do diálogo
    const lista = faltam
      .map(m => `<li><strong>${m.name}</strong></li>`)
      .join("");

    const confirmar = await Dialog.confirm({
      title: `Pré-requisitos — ${itemData.name}`,
      content: `
        <p>A magia <strong>${itemData.name}</strong> exige as seguintes magias como pré-requisito:</p>
        <ul style="margin:8px 0 12px 16px">${lista}</ul>
        <p>Deseja adicioná-las automaticamente à ficha?</p>
      `,
      yes: () => true,
      no:  () => false,
    });

    if (confirmar) {
      // Adicionar na ordem correta: base → derivada
      for (const magiaData of faltam) {
        await Item.create(magiaData, { parent: this.actor });
      }
    }

    // Adicionar a magia principal
    return super._onDropItemCreate(itemData);
  }

  /**
   * Percorre recursivamente os pré-requisitos de uma magia,
   * buscando nos compêndios do sistema.
   * Retorna lista ordenada do mais básico ao mais derivado.
   */
  async _resolverCadeiaPreRequisitos(nomeMagia, preRequisito, naFicha, visitados) {
    if (!preRequisito || preRequisito === "—" || preRequisito === "") return [];
    if (visitados.has(nomeMagia)) return [];
    visitados.add(nomeMagia);

    // Separar múltiplos pré-requisitos (vírgula ou "e")
    const nomes = preRequisito
      .split(/,| e /)
      .map(s => s.trim())
      .filter(Boolean);

    const resultado = [];

    for (const nomePreReq of nomes) {
      // Se já está na ficha, não precisa adicionar (mas ainda percorre a cadeia)
      const doc = await this._buscarMagiaNoCompendio(nomePreReq);
      if (!doc) continue;

      const preReqDoPreReq = doc.system?.pre_requisitos ?? "";

      // Primeiro resolver os pré-requisitos DO pré-requisito (recursão)
      const subCadeia = await this._resolverCadeiaPreRequisitos(
        nomePreReq,
        preReqDoPreReq,
        naFicha,
        visitados
      );
      resultado.push(...subCadeia);

      // Então adicionar este pré-requisito (se não está na ficha)
      if (!naFicha.has(nomePreReq)) {
        resultado.push(doc.toObject());
      }
    }

    return resultado;
  }

  /** Busca uma magia pelo nome nos compêndios do sistema. */
  async _buscarMagiaNoCompendio(nome) {
    const packIds = ["gurps4e-sistema.magias"];
    for (const pid of packIds) {
      const pack = game.packs.get(pid);
      if (!pack) continue;
      // Buscar por nome no índice (mais rápido que carregar tudo)
      await pack.getIndex();
      const entrada = pack.index.find(e => e.name === nome);
      if (entrada) {
        return await pack.getDocument(entrada._id);
      }
    }
    return null;
  }
}
