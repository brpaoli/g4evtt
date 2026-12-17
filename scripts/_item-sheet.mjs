/**
 * GURPS 4e — Ficha de Item
 */

import { GURPS4eConfig } from "./config.mjs";

function normalizarTexto(valor) {
  return String(valor ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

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
    const item = this.item;

    // Expor explicitamente — necessário no Foundry v12
    context.item   = item;
    context.system = item.system;

    context.config    = GURPS4eConfig;
    context.isOwner   = item.isOwner;
    context.isEditable = this.isEditable;
    const tags = Array.isArray(item.system?.tags)
      ? item.system.tags
      : String(item.system?.tags ?? "").split(",").map(t => t.trim()).filter(Boolean);
    const tagsNorm = tags.map(normalizarTexto);
    const empunhaduras = item.system?.empunhaduras ?? {};
    context.equipTags = {
      umaMao:   tagsNorm.includes("uma mao")   || !!empunhaduras.umaMao?.dano,
      duasMaos: tagsNorm.includes("duas maos") || !!empunhaduras.duasMaos?.dano,
    };

    // Tags de metadado para exibição no header (todos os equipamentos)
    if (item.type === "equipamento") {
      const s = item.system ?? {};
      context.metaTags = [];
      if (s.tl  != null && s.tl !== "") context.metaTags.push({ label: `TL ${s.tl}`,      cls: "tag-tl"    });
      if (s.peso != null && s.peso > 0) context.metaTags.push({ label: `${s.peso} kg`,     cls: "tag-peso"  });
      if (s.custo != null && s.custo > 0) context.metaTags.push({ label: `$${s.custo}`,    cls: "tag-custo" });
      if (s.DR   != null && s.DR    > 0) context.metaTags.push({ label: `DR ${s.DR}`,      cls: "tag-dr"    });
      if (s.dano)                         context.metaTags.push({ label: s.dano,             cls: "tag-dano"  });
      if (s.alcance)                      context.metaTags.push({ label: `Alcance: ${s.alcance}`, cls: "tag-alcance" });
    }

    // Labels de dificuldade para perícias e magias
    if (item.type === "pericia" || item.type === "magia") {
      context.niveisRelativo = [1, 2, 3, 4];
      context.tabelaCustos   = GURPS4eConfig.custoPericias;
    }

    return context;
  }

  /** @override */
  activateListeners(html) {
    super.activateListeners(html);

    html.find(".equip-tag-empunhadura").change(async () => {
      const tags = Array.isArray(this.item.system?.tags)
        ? [...this.item.system.tags]
        : String(this.item.system?.tags ?? "").split(",").map(t => t.trim()).filter(Boolean);
      const outrasTags = tags.filter(t => !["uma mao", "duas maos"].includes(normalizarTexto(t)));

      if (html.find(".equip-tag-uma-mao").is(":checked")) outrasTags.push("uma mão");
      if (html.find(".equip-tag-duas-maos").is(":checked")) outrasTags.push("duas mãos");

      await this.item.update({ "system.tags": outrasTags });
    });
  }
}
