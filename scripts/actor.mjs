/**
 * GURPS 4e — Classe de Ator (Personagem)
 */

import { GURPS4eConfig } from "./config.mjs";

export class GURPS4eActor extends Actor {

  /** @override */
  prepareDerivedData() {
    const system = this.system;
    if (!system) return;
    if (this.type === "personagem") {
      this._calcularDerivados(system);
      this._calcularPontos(system);
      this._calcularDinheiro(system);
    } else if (this.type === "monstro") {
      this._calcularDerivadosMonstro(system);
    }
  }

  /* -------------------------------------------- */
  _calcularDerivados(system) {
    const attr = system.atributos   ?? {};
    const sec  = system.secundarios ?? {};

    // --- Coletar modificadores de raça ---
    const modRaca = { ST: 0, DX: 0, IQ: 0, HT: 0, SM: 0 };
    this.items?.forEach(item => {
      if (item.type === "raca") {
        const m = item.system?.modificadores ?? {};
        modRaca.ST += m.ST ?? 0;
        modRaca.DX += m.DX ?? 0;
        modRaca.IQ += m.IQ ?? 0;
        modRaca.HT += m.HT ?? 0;
        modRaca.SM += m.SM ?? 0;
      }
    });

    // --- Atributos base + raça ---
    const ST = (attr.ST?.value ?? 10) + modRaca.ST;
    const DX = (attr.DX?.value ?? 10) + modRaca.DX;
    const IQ = (attr.IQ?.value ?? 10) + modRaca.IQ;
    const HT = (attr.HT?.value ?? 10) + modRaca.HT;

    // --- Modificadores de vantagens/desvantagens nos secundários ---
    // Vantagens que afetam secundários devem ter campos específicos no system:
    // sec_ST_bonus, sec_DX_bonus, sec_IQ_bonus, sec_HT_bonus,
    // sec_HP_bonus, sec_FP_bonus, sec_Will_bonus, sec_Per_bonus,
    // sec_Speed_bonus, sec_Move_bonus
    const modVant = {
      HP: 0, FP: 0, Will: 0, Per: 0, Speed: 0, Move: 0,
      ST: 0, DX: 0, IQ: 0, HT: 0,
    };
    this.items?.forEach(item => {
      if (item.type !== "vantagem" && item.type !== "desvantagem") return;
      const s = item.system ?? {};
      modVant.HP    += s.mod_HP    ?? 0;
      modVant.FP    += s.mod_FP    ?? 0;
      modVant.Will  += s.mod_Will  ?? 0;
      modVant.Per   += s.mod_Per   ?? 0;
      modVant.Speed += s.mod_Speed ?? 0;
      modVant.Move  += s.mod_Move  ?? 0;
      modVant.ST    += s.mod_ST    ?? 0;
      modVant.DX    += s.mod_DX    ?? 0;
      modVant.IQ    += s.mod_IQ    ?? 0;
      modVant.HT    += s.mod_HT    ?? 0;
    });

    // ST/DX/IQ/HT efetivos (base + raça + vantagens)
    const STef = ST + modVant.ST;
    const DXef = DX + modVant.DX;
    const IQef = IQ + modVant.IQ;
    const HTef = HT + modVant.HT;

    // Atributos efetivos disponíveis globalmente — só escrever se o objeto existir
    if (system.atributos?.ST) system.atributos.ST.effective = STef;
    if (system.atributos?.DX) system.atributos.DX.effective = DXef;
    if (system.atributos?.IQ) system.atributos.IQ.effective = IQef;
    if (system.atributos?.HT) system.atributos.HT.effective = HTef;

    const HP_max     = STef + (sec.HP_bonus  ?? 0) + modVant.HP;
    const FP_max     = HTef + (sec.FP_bonus  ?? 0) + modVant.FP;
    const Will       = IQef + (sec.Will_bonus ?? 0) + modVant.Will;
    const Per        = IQef + (sec.Per_bonus  ?? 0) + modVant.Per;
    const basicSpeed = ((DXef + HTef) / 4) + (sec.Speed_bonus ?? 0) + modVant.Speed;
    const basicMove  = Math.floor(basicSpeed) + (sec.Move_bonus ?? 0) + modVant.Move;
    const dodge      = Math.floor(basicSpeed) + 3;
    const BL         = Math.round((STef * STef) / 5);

    // SM efetivo (raça)
    if (system.identificacao) {
      system.identificacao.SM = (system.identificacao.SM_base ?? 0) + modRaca.SM;
    }

    const hasReflexos = this.items?.some(
      i => (i.type === "vantagem") && i.name === "Reflexos de Combate"
    ) ?? false;

    let DR_total = 0;
    this.items?.forEach(item => {
      if (item.type === "equipamento" && item.system?.equipped)
        DR_total += item.system.DR ?? 0;
    });

    const stIdx  = Math.max(1, Math.min(STef, 20));
    const thrust = GURPS4eConfig.danoBasico?.[stIdx]?.thr ?? "1d-2";
    const swing  = GURPS4eConfig.danoBasico?.[stIdx]?.sw  ?? "1d";

    const der = system.derivados;
    if (!der) return;

    if (der.hp) {
      der.hp.max = HP_max;
      if (der.hp.value == null) der.hp.value = HP_max;
    }
    if (der.fp) {
      der.fp.max = FP_max;
      if (der.fp.value == null) der.fp.value = FP_max;
    }

    der.will       = Will;
    der.per        = Per;
    der.basicSpeed = parseFloat(basicSpeed.toFixed(2));
    der.basicMove  = basicMove;
    der.dodge      = dodge;
    der.initiative = parseFloat((basicSpeed + (hasReflexos ? 2 : 0)).toFixed(2));
    der.BL         = BL;
    der.DR         = DR_total;
    der.thrust     = thrust;
    der.swing      = swing;
  }

  async aplicarRaca(item) {
  if (item.type !== "raca") return;

  const vantagens = item.system.vantagens_incluidas ?? [];
  const desvantagens = item.system.desvantagens_incluidas ?? [];

  const packVant = game.packs.get("gurps4e-sistema.vantagens");
  console.log("Vantagens:",packVant);
  const packDesv = game.packs.get("gurps4e-sistema.desvantagens");
  console.log("Desvantagens:",packDesv);
  

  for (const nome of vantagens) {
    const docs = await packVant.getDocuments();
    const found = docs.find(d => d.name === nome);

    if (found) {
      await this.createEmbeddedDocuments("Item", [
        found.toObject()
      ]);
    }
  }

  for (const nome of desvantagens) {
    const docs = await packDesv.getDocuments();
    const found = docs.find(d => d.name === nome);

    if (found) {
      await this.createEmbeddedDocuments("Item", [
        found.toObject()
      ]);
    }
  }
}
  /* -------------------------------------------- */
  _calcularPontos(system) {
    const pts = system.pontos;
    if (!pts) return;

    const attr = system.atributos   ?? {};
    const sec  = system.secundarios ?? {};
    const cfg  = GURPS4eConfig.custosAtributos ?? {};

    const ST = attr.ST?.value ?? 10;
    const DX = attr.DX?.value ?? 10;
    const IQ = attr.IQ?.value ?? 10;
    const HT = attr.HT?.value ?? 10;

    let gastosAttr = 0;
    gastosAttr += (ST - 10) * (cfg.ST ?? 10);
    gastosAttr += (DX - 10) * (cfg.DX ?? 20);
    gastosAttr += (IQ - 10) * (cfg.IQ ?? 20);
    gastosAttr += (HT - 10) * (cfg.HT ?? 10);
    gastosAttr += (sec.HP_bonus    ?? 0) * (cfg.HP_bonus    ?? 2);
    gastosAttr += (sec.FP_bonus    ?? 0) * (cfg.FP_bonus    ?? 3);
    gastosAttr += (sec.Will_bonus  ?? 0) * (cfg.Will_bonus  ?? 5);
    gastosAttr += (sec.Per_bonus   ?? 0) * (cfg.Per_bonus   ?? 5);
    gastosAttr += (sec.Speed_bonus ?? 0) * (cfg.Speed_bonus ?? 20);
    gastosAttr += (sec.Move_bonus  ?? 0) * (cfg.Move_bonus  ?? 5);

    let gastosVant = 0, gastosDesv = 0, gastosPer = 0, gastosMag = 0, gastosRaca = 0;

    this.items?.forEach(item => {
      const s = item.system ?? {};
      switch (item.type) {
        case "vantagem":
          // Poderes são vantagens — já entram aqui
          gastosVant += (s.pontos ?? 0) + (s.pontos_por_nivel ?? 0) * (s.niveis ?? 1);
          break;
        case "desvantagem":
          // Desvantagens reduzem pontos (valores positivos no campo pontos = desconto)
          gastosDesv += (s.pontos ?? 0) + (s.pontos_por_nivel ?? 0) * (s.niveis ?? 1);
          break;
        case "pericia":
          gastosPer += s.pontos_gastos ?? 0;
          break;
        case "magia":
          gastosMag += s.pontos_gastos ?? 0;
          break;
        case "raca":
          // Raças têm custo em pontos próprio
          gastosRaca += s.pontos ?? 0;
          break;
      }
    });

    const total    = pts.total ?? 150;
    const gastoTotal = gastosAttr + gastosVant + gastosDesv + gastosPer + gastosMag + gastosRaca;

    pts.total               = total;
    pts.gastos_atributos    = gastosAttr;
    pts.gastos_vantagens    = gastosVant;
    pts.gastos_desvantagens = gastosDesv;
    pts.gastos_pericias     = gastosPer;
    pts.gastos_magias       = gastosMag;
    pts.gastos_raca         = gastosRaca;
    pts.restantes           = total - gastoTotal;
  }

  /* -------------------------------------------- */
  _calcularDinheiro(system) {
    const din = system.dinheiro;
    if (!din) return;

    let gasto = 0;
    this.items?.forEach(item => {
      if (item.type === "equipamento")
        gasto += (item.system?.custo ?? 0) * (item.system?.quantidade ?? 1);
    });

    din.gasto    = gasto;
    din.restante = (din.inicial ?? 1000) - gasto;
  }

  /* -------------------------------------------- */
  _calcularDerivadosMonstro(system) {
    const attr = system.atributos ?? {};
    const ST   = attr.ST?.value ?? 10;
    const DX   = attr.DX?.value ?? 10;
    const IQ   = attr.IQ?.value ?? 6;
    const HT   = attr.HT?.value ?? 10;

    const der = system.derivados;
    if (!der) return;

    der.hp  ??= { value: ST, max: ST };
    der.fp  ??= { value: HT, max: HT };

    der.hp.max  = ST;
    der.fp.max  = HT;
    if (der.hp.value == null) der.hp.value = ST;
    if (der.fp.value == null) der.fp.value = HT;

    der.will      = IQ;
    der.per       = IQ;
    der.basicSpeed = parseFloat(((DX + HT) / 4).toFixed(2));
    der.basicMove  = Math.floor(der.basicSpeed);
    der.dodge      = Math.floor(der.basicSpeed) + 3;

    const stIdx  = Math.max(1, Math.min(ST, 20));
    der.thrust   = GURPS4eConfig.danoBasico?.[stIdx]?.thr ?? "1d-2";
    der.swing    = GURPS4eConfig.danoBasico?.[stIdx]?.sw  ?? "1d";
  }

  /* -------------------------------------------- */
  /*  Rolagens                                     */
  /* -------------------------------------------- */

  async rolarAtributo(atributo) {
    const { rollVs } = await import("./main.mjs");
    return rollVs(this._getAtributoValor(atributo), `${this.name} — ${atributo}`);
  }

  async rolarPericia(itemId) {
    const { rollVs } = await import("./main.mjs");
    const item = this.items.get(itemId);
    if (!item) return;
    return rollVs(item.system.nivel_efetivo ?? 10, `${this.name} — ${item.name}`);
  }

  async rolarEsquiva() {
    const { rollVs } = await import("./main.mjs");
    return rollVs(this.system.derivados?.dodge ?? 8, `${this.name} — Esquiva`);
  }

  _getAtributoValor(attr) {
    const a = this.system.atributos?.[attr];
    if (a) return a.value ?? 10;
    if (attr === "Per")  return this.system.derivados?.per  ?? 10;
    if (attr === "Will") return this.system.derivados?.will ?? 10;
    return 10;
  }
}
