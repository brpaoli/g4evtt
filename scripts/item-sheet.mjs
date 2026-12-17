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

function calcularCustoItem(item) {
  const s = item?.system ?? {};
  const pontos = Number(s.pontos) || 0;
  const niveis = Math.max(0, Number(s.niveis) || 0);
  const pontosPorNivel = Number(s.pontos_por_nivel) || 0;

  if (!itemTemNiveis(item)) return pontos;
  if (pontosPorNivel > 0) return pontos + (pontosPorNivel * niveis);
  if (niveis > 1) return pontos * niveis;
  return pontos;
}

function itemTemNiveis(item) {
  const s = item?.system ?? {};
  const descricao = String(s.descricao ?? "");
  return (Number(s.pontos_por_nivel) || 0) > 0
    || /por n[ií]vel|por n[ií]veis|cada n[ií]vel|n[ií]vel adquirido|n[ií]veis adquiridos/i.test(descricao);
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
    context.custoTotal = calcularCustoItem(item);
    context.temNiveis = itemTemNiveis(item);
    const tags = Array.isArray(item.system?.tags)
      ? item.system.tags
      : String(item.system?.tags ?? "").split(",").map(t => t.trim()).filter(Boolean);
    const tagsNorm = tags.map(normalizarTexto);
    const empunhaduras = item.system?.empunhaduras ?? {};
    context.equipTags = {
      umaMao: tagsNorm.includes("uma mao") || !!empunhaduras.umaMao?.dano,
      duasMaos: tagsNorm.includes("duas maos") || !!empunhaduras.duasMaos?.dano,
    };

    // Tags de metadado para equipamentos
    if (item.type === "equipamento") {
      const s = item.system ?? {};
      context.metaTags = [];
      if (s.tl   != null && s.tl !== "")  context.metaTags.push({ label: `TL ${s.tl}`,           cls: "tag-tl"       });
      if (s.peso  > 0)                     context.metaTags.push({ label: `${s.peso} kg`,           cls: "tag-peso"     });
      if (s.custo > 0)                     context.metaTags.push({ label: `$${s.custo}`,            cls: "tag-custo"    });
      if (s.DR    > 0)                     context.metaTags.push({ label: `DR ${s.DR}`,             cls: "tag-dr"       });
      if (s.dano)                          context.metaTags.push({ label: s.dano,                   cls: "tag-dano"     });
      if (s.alcance)                       context.metaTags.push({ label: `Alcance: ${s.alcance}`,  cls: "tag-alcance"  });
    }

    // Tags de metadado para magias
    if (item.type === "magia") {
      const s = item.system ?? {};
      context.magiaTags = [];
      if (s.colegio)               context.magiaTags.push({ label: `🔮 ${s.colegio}`,                        cls: "tag-colegio"  });
      if (s.tempo_conjuracao)      context.magiaTags.push({ label: `⏱ ${s.tempo_conjuracao}`,               cls: "tag-tempo"    });
      if (s.custo_mana)            context.magiaTags.push({ label: `✨ ${s.custo_mana} PF`,                  cls: "tag-custo"    });
      if (s.custo_mana_manutencao && s.custo_mana_manutencao !== "0")
                                   context.magiaTags.push({ label: `🔁 ${s.custo_mana_manutencao} PF/mnt`,   cls: "tag-manut"    });
      if (s.duracao)               context.magiaTags.push({ label: `⌛ ${s.duracao}`,                       cls: "tag-duracao"  });
      if (s.alcance)               context.magiaTags.push({ label: `📏 ${s.alcance}`,                       cls: "tag-alcance"  });
      if (s.pre_requisitos && s.pre_requisitos !== "—")
                                   context.magiaTags.push({ label: `📋 ${s.pre_requisitos}`,                 cls: "tag-prereq"   });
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
