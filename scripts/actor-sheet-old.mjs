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
    context.equipamentos = actor.items.filter(i => i.type === "equipamento");
    context.racas        = actor.items.filter(i => i.type === "raca");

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

    // --- Popup de detalhes ao clicar na imagem do item ---
    html.find(".item-img-small, .item-img-tiny").click(ev => {
      const id   = ev.currentTarget.closest(".item, tr.item").dataset.itemId;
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
      const id = ev.currentTarget.closest(".item").dataset.itemId;
      this.actor.rolarPericia(id);
    });

    html.find(".rolar-esquiva").click(() => this.actor.rolarEsquiva());

    html.find(".rolar-livre").click(() => {
      const alvo  = parseInt(html.find(".rolar-livre-alvo").val()) || 10;
      const label = html.find(".rolar-livre-label").val() || "Rolagem Livre";
      rollVs(alvo, label);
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

    // --- Nivel de pericia/magia inline ---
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

    // --- Abrir compendio ---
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
    const type = ev.currentTarget.dataset.type;
    const itemData = {
      name: `Novo(a) ${GURPS4eConfig.tiposItem[type] ?? type}`,
      type,
    };
    await Item.create(itemData, { parent: this.actor });
  }

  _mostrarPopupItem(item) {
    const s = item.system ?? {};

    // Montar linhas de detalhe conforme o tipo
    const linhas = [];

    const add = (label, valor) => {
      if (valor !== undefined && valor !== null && valor !== "")
        linhas.push(`<div class="popup-row"><span class="popup-label">${label}</span><span class="popup-val">${valor}</span></div>`);
    };

    switch (item.type) {
      case "vantagem":
      case "desvantagem":
        add("Pontos",    s.pontos);
        add("Níveis",    s.niveis > 1 ? s.niveis : null);
        add("Categoria", s.categoria);
        break;

      case "pericia":
        add("Atributo Base", s.atributo_base);
        add("Dificuldade",   s.dificuldade);
        add("Nível Efetivo", s.nivel_efetivo);
        add("Pontos Gastos", s.pontos_gastos);
        add("Especialização", s.especializacao);
        break;

      case "magia":
        add("Colégio",       s.colegio);
        add("Custo Mana",    s.custo_mana);
        add("Manutenção",    s.custo_mana_manutencao);
        add("Conjuração",    s.tempo_conjuracao);
        add("Duração",       s.duracao);
        add("Alcance",       s.alcance);
        add("Nível Efetivo", s.nivel_efetivo);
        add("Pontos Gastos", s.pontos_gastos);
        add("Pré-requisitos", s.pre_requisitos);
        break;

      case "equipamento":
        add("Tipo",       s.tipo);
        add("Dano",       s.dano);
        add("DR",         s.DR > 0 ? s.DR : null);
        add("Alcance",    s.alcance);
        add("Cadência",   s.cadencia);
        add("Peso",       s.peso ? `${s.peso} kg` : null);
        add("Custo",      s.custo ? `$${s.custo}` : null);
        add("Quantidade", s.quantidade);
        break;

      case "raca":
        add("Custo em Pontos", s.pontos);
        const mods = s.modificadores ?? {};
        const modStr = Object.entries(mods)
          .filter(([, v]) => v !== 0)
          .map(([k, v]) => `${k} ${v > 0 ? "+" : ""}${v}`)
          .join(", ");
        add("Modificadores", modStr || null);
        break;
    }

    const descricao = s.descricao || s.notas || "";

    const conteudo = `
      <div class="gurps4e-item-popup">
        <div class="popup-header">
          <img src="${item.img}" class="popup-img" />
          <div>
            <div class="popup-name">${item.name}</div>
            <div class="popup-type">${GURPS4eConfig.tiposItem[item.type] ?? item.type}</div>
          </div>
        </div>
        ${linhas.length ? `<div class="popup-detalhes">${linhas.join("")}</div>` : ""}
        ${descricao ? `<div class="popup-descricao">${descricao}</div>` : ""}
      </div>
    `;

    new Dialog({
      title: item.name,
      content: conteudo,
      buttons: {
        fechar: { label: "Fechar" },
      },
      default: "fechar",
    }, {
      classes: ["gurps4e", "item-popup-dialog"],
      width: 400,
    }).render(true);
  }

  /** @override */
  async _onDropItemCreate(itemData) {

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
}
