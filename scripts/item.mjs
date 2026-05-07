/**
 * GURPS 4e — Classe de Item
 */

import { GURPS4eConfig } from "./config.mjs";

export class GURPS4eItem extends Item {

  /** @override */
  prepareBaseData() {
    super.prepareBaseData();
  }

  /** @override */
  prepareDerivedData() {
    if (this.type === "pericia")  this._prepararPericia();
    if (this.type === "magia")    this._prepararMagia();
  }

  /**
   * Calcula nível efetivo e pontos gastos de uma perícia
   */
  _prepararPericia() {
    const system = this.system;
    const actor  = this.actor;
    if (!actor) return;

    const base  = system.atributo_base ?? "DX";
    const diff  = system.dificuldade ?? "A";
    const relLv = system.nivel_relativo ?? 1;

    // Valor do atributo base
    let baseVal = 10;
    const attrs = actor.system?.atributos;
    const der   = actor.system?.derivados;
    if      (base === "ST")   baseVal = attrs?.ST?.value  ?? 10;
    else if (base === "DX")   baseVal = attrs?.DX?.value  ?? 10;
    else if (base === "IQ")   baseVal = attrs?.IQ?.value  ?? 10;
    else if (base === "HT")   baseVal = attrs?.HT?.value  ?? 10;
    else if (base === "Per")  baseVal = der?.per           ?? 10;
    else if (base === "Will") baseVal = der?.will          ?? 10;

    // Penalidade por dificuldade e nível relativo
    const penal = GURPS4eConfig.penalDificuldade[diff] ?? [0,1,2,3];
    const idx   = Math.min(relLv - 1, penal.length - 1);
    system.nivel_efetivo = baseVal + penal[idx];

    // Pontos gastos
    const tabela = GURPS4eConfig.custoPericias[diff] ?? [2,4,8,16];
    system.pontos_gastos = tabela[Math.min(relLv - 1, tabela.length - 1)];
  }

  /**
   * Calcula nível efetivo e pontos de uma magia
   */
  _prepararMagia() {
    const system = this.system;
    const actor  = this.actor;
    if (!actor) return;

    const IQ = actor.system?.atributos?.IQ?.value ?? 10;
    const relLv = system.nivel_relativo ?? 1;

    // Magias usam IQ - 15 como base com custo VH
    const penal = GURPS4eConfig.penalDificuldade["VH"] ?? [-3,-2,-1,0];
    const idx   = Math.min(relLv - 1, penal.length - 1);
    system.nivel_efetivo = IQ + penal[idx];

    const tabela = GURPS4eConfig.custoPericias["VH"] ?? [8,12,16,20];
    system.pontos_gastos = tabela[Math.min(relLv - 1, tabela.length - 1)];
  }

  /* -------------------------------------------- */
  /*  Chat                                         */
  /* -------------------------------------------- */

  async toChat() {
    const content = await renderTemplate(
      "systems/gurps4e-sistema/templates/chat/item-card.html",
      { item: this, system: this.system }
    );
    await ChatMessage.create({
      speaker: this.actor ? ChatMessage.getSpeaker({ actor: this.actor }) : {},
      content,
    });
  }
}
