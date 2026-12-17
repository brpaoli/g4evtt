/**
 * GURPS 4e — Classe de Item
 */

import { GURPS4eConfig } from "./config.mjs";

function normalizarTexto(valor) {
  return String(valor ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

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
   * Calcula nível efetivo a partir dos pontos gastos (qualquer valor).
   * Tabela GURPS oficial:
   *   E:  1pt=base-0, 2pt=+1, 4pt=+2, cada +4pt=+1
   *   A:  1pt=base-1, 2pt=base, 4pt=+1, cada +4pt=+1
   *   H:  1pt=base-2, 2pt=base-1, 4pt=base, cada +4pt=+1
   *   VH: 1pt=base-3, 2pt=base-2, 4pt=base-1, cada +4pt=+1
   */
  _prepararPericia() {
    const system = this.system;
    const actor  = this.actor;
    if (!actor) return;

    const base  = system.atributo_base ?? "DX";
    const diff  = system.dificuldade   ?? "A";
    const pts   = Math.max(0, system.pontos_gastos ?? 1);

    // Valor do atributo base
    let baseVal = 10;
    const attrs = actor.system?.atributos;
    const der   = actor.system?.derivados;
    if      (base === "ST")   baseVal = attrs?.ST?.effective ?? attrs?.ST?.value ?? 10;
    else if (base === "DX")   baseVal = attrs?.DX?.effective ?? attrs?.DX?.value ?? 10;
    else if (base === "IQ")   baseVal = attrs?.IQ?.effective ?? attrs?.IQ?.value ?? 10;
    else if (base === "HT")   baseVal = attrs?.HT?.effective ?? attrs?.HT?.value ?? 10;
    else if (base === "Per")  baseVal = der?.per  ?? 10;
    else if (base === "Will") baseVal = der?.will ?? 10;

    system.nivel_efetivo = baseVal + this._pontosParaNivel(pts, diff);
  }

  /**
   * Calcula nível efetivo a partir dos pontos gastos (qualquer valor).
   * Magias são sempre VH com base IQ.
   */
  _prepararMagia() {
    const system = this.system;
    const actor  = this.actor;
    if (!actor) return;

    const IQ  = actor.system?.atributos?.IQ?.effective
             ?? actor.system?.atributos?.IQ?.value
             ?? 10;
    const pts = Math.max(0, system.pontos_gastos ?? 1);
    const bonusMagico = this._bonusAptidaoMagica(actor);

    system.nivel_efetivo = IQ + this._pontosParaNivel(pts, "VH") + bonusMagico;
  }

  _bonusAptidaoMagica(actor) {
    let bonus = 0;

    actor.items?.forEach(item => {
      if (item.type !== "vantagem") return;

      const nome = normalizarTexto(item.name);
      const niveis = Math.max(0, Number(item.system?.niveis) || 0);

      if (nome === "aptidao magica") {
        bonus = Math.max(bonus, niveis);
        return;
      }

      const magery = nome.match(/^magery\s*(\d+)$/);
      if (magery) {
        bonus = Math.max(bonus, Number(magery[1]) || 0);
        return;
      }

      if (nome === "talento (magico)") {
        bonus += niveis;
      }
    });

    return bonus;
  }

  /**
   * Converte pontos gastos em bônus de nível conforme dificuldade.
   * Retorna o modificador a somar ao atributo base.
   */
  _pontosParaNivel(pts, diff) {
    // Penalidades base por dificuldade (com 1 ponto)
    const penBase = { E: 0, A: -1, H: -2, VH: -3 };
    const pen     = penBase[diff] ?? -1;

    if (pts <= 0)  return pen - 1;   // menos de 1 pt
    if (pts === 1) return pen;        // 1 pt  → base + pen
    if (pts === 2) return pen + 1;    // 2 pts → +1
    if (pts <= 3)  return pen + 1;    // 3 pts → ainda +1
    // 4 pts → +2, depois a cada 4 pts +1 adicional
    // nível = pen + 2 + floor((pts - 4) / 4)
    return pen + 2 + Math.floor((pts - 4) / 4);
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
