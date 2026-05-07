/**
 * GURPS 4e — Ficha de Item
 */

import { GURPS4eConfig } from "./config.mjs";

export class GURPS4eItemSheet extends ItemSheet {

  /** @override */
  static get defaultOptions() {
    return foundry.utils.mergeObject(super.defaultOptions, {
      classes: ["gurps4e", "sheet", "item"],
      template: "systems/gurps4e-sistema/templates/item/sheet.html",
      width: 520,
      height: 420,
      tabs: [],
    });
  }

  /** @override */
  getData() {
    const context = super.getData();
    context.config = GURPS4eConfig;
    context.isOwner = this.item.isOwner;

    // Labels de dificuldade para perícias
    if (this.item.type === "pericia" || this.item.type === "magia") {
      context.niveisRelativo = [1, 2, 3, 4];
      context.tabelaCustos   = GURPS4eConfig.custoPericias;
    }

    return context;
  }

  /** @override */
  activateListeners(html) {
    super.activateListeners(html);
  }
}
