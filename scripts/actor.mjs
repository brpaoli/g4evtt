/**
 * GURPS 4e — Classe de Ator (Personagem)
 * Responsável por todos os cálculos automáticos
 */

import { GURPS4eConfig } from "./config.mjs";

export class GURPS4eActor extends Actor {

  /** @override */
  prepareData() {
    super.prepareData();
  }

  /** @override */
  prepareBaseData() {
    // Dados básicos antes de itens
  }

  /** @override */
  prepareDerivedData() {
    const system = this.system;
    if (this.type === "personagem") {
      this._calcularDerivados(system);
      this._calcularPontos(system);
      this._calcularDinheiro(system);
    }
  }

  /**
   * Calcula todos os atributos derivados conforme regras GURPS 4e
   */
  _calcularDerivados(system) {
    const attr = system.atributos;
    const sec  = system.secundarios;
    const der  = system.derivados;

    const ST = attr.ST?.value ?? 10;
    const DX = attr.DX?.value ?? 10;
    const IQ = attr.IQ?.value ?? 10;
    const HT = attr.HT?.value ?? 10;

    // Atributos secundários
    const HP_max  = ST + (sec.HP_bonus ?? 0);
    const FP_max  = HT + (sec.FP_bonus ?? 0);
    const Will    = IQ + (sec.Will_bonus ?? 0);
    const Per     = IQ + (sec.Per_bonus ?? 0);

    // Velocidade básica = (DX + HT) / 4
    const basicSpeed = ((DX + HT) / 4) + (sec.Speed_bonus ?? 0);

    // Movimento básico = floor(Velocidade)
    const basicMove = Math.floor(basicSpeed) + (sec.Move_bonus ?? 0);

    // Esquiva = floor(Velocidade) + 3
    const dodge = Math.floor(basicSpeed) + 3;

    // Iniciativa (Reflexos de Combate adiciona +2 — verificado nos itens)
    const hasReflexos = this.items.some(i =>
      i.type === "vantagem" && i.name === "Reflexos de Combate"
    );
    const initiative = basicSpeed + (hasReflexos ? 2 : 0);

    // Carga Básica = ST² / 5 (kg)
    const BL = Math.round((ST * ST) / 5);

    // DR total de armaduras equipadas
    let DR_total = 0;
    this.items.forEach(item => {
      if (item.type === "equipamento" && item.system.equipped) {
        DR_total += (item.system.DR ?? 0);
      }
    });

    // Dano básico por ST
    const danoTable = GURPS4eConfig.danoBasico;
    const stClamped = Math.max(1, Math.min(ST, 20));
    const thrust = danoTable[stClamped]?.thr ?? "1d-2";
    const swing  = danoTable[stClamped]?.sw  ?? "1d";

    // Aplicar derivados
    der.hp.max   = HP_max;
    der.fp.max   = FP_max;
    der.will     = Will;
    der.per      = Per;
    der.basicSpeed  = parseFloat(basicSpeed.toFixed(2));
    der.basicMove   = basicMove;
    der.dodge       = dodge;
    der.initiative  = parseFloat(initiative.toFixed(2));
    der.BL          = BL;
    der.DR          = DR_total;
    der.thrust      = thrust;
    der.swing       = swing;

    // Manter HP/FP atual dentro dos limites
    if (der.hp.value === undefined || der.hp.value === null) {
      der.hp.value = HP_max;
    }
    if (der.fp.value === undefined || der.fp.value === null) {
      der.fp.value = FP_max;
    }
    der.hp.value = Math.min(der.hp.value, HP_max);
    der.fp.value = Math.min(der.fp.value, FP_max);
  }

  /**
   * Calcula pontos gastos e restantes
   */
  _calcularPontos(system) {
    const attr = system.atributos;
    const sec  = system.secundarios;
    const pts  = system.pontos;
    const cfg  = GURPS4eConfig.custosAtributos;

    const ST = attr.ST?.value ?? 10;
    const DX = attr.DX?.value ?? 10;
    const IQ = attr.IQ?.value ?? 10;
    const HT = attr.HT?.value ?? 10;

    // Pontos em atributos
    let gastosAttr = 0;
    gastosAttr += (ST - 10) * cfg.ST;
    gastosAttr += (DX - 10) * cfg.DX;
    gastosAttr += (IQ - 10) * cfg.IQ;
    gastosAttr += (HT - 10) * cfg.HT;
    gastosAttr += (sec.HP_bonus   ?? 0) * cfg.HP_bonus;
    gastosAttr += (sec.FP_bonus   ?? 0) * cfg.FP_bonus;
    gastosAttr += (sec.Will_bonus ?? 0) * cfg.Will_bonus;
    gastosAttr += (sec.Per_bonus  ?? 0) * cfg.Per_bonus;
    gastosAttr += (sec.Speed_bonus ?? 0) * cfg.Speed_bonus;
    gastosAttr += (sec.Move_bonus  ?? 0) * cfg.Move_bonus;

    // Pontos em vantagens
    let gastosVant = 0;
    this.items.forEach(item => {
      if (item.type === "vantagem") {
        const pBase = item.system.pontos ?? 0;
        const pNivel = item.system.pontos_por_nivel ?? 0;
        const niveis = item.system.niveis ?? 1;
        gastosVant += pBase + (pNivel * niveis);
      }
    });

    // Pontos em desvantagens (valores negativos)
    let gastosDesv = 0;
    this.items.forEach(item => {
      if (item.type === "desvantagem") {
        const pBase = item.system.pontos ?? 0;
        const pNivel = item.system.pontos_por_nivel ?? 0;
        const niveis = item.system.niveis ?? 1;
        gastosDesv += pBase + (pNivel * niveis);
      }
    });

    // Pontos em perícias
    let gastosPer = 0;
    this.items.forEach(item => {
      if (item.type === "pericia") {
        gastosPer += item.system.pontos_gastos ?? 0;
      }
    });

    // Pontos em magias
    let gastosMag = 0;
    this.items.forEach(item => {
      if (item.type === "magia") {
        gastosMag += item.system.pontos_gastos ?? 0;
      }
    });

    const total = system.identificacao?.pontos_totais ?? system.pontos?.total ?? 150;
    const gastoTotal = gastosAttr + gastosVant + gastosDesv + gastosPer + gastosMag;
    const restantes = total - gastoTotal;

    pts.total               = total;
    pts.gastos_atributos    = gastosAttr;
    pts.gastos_vantagens    = gastosVant;
    pts.gastos_desvantagens = gastosDesv;
    pts.gastos_pericias     = gastosPer;
    pts.gastos_magias       = gastosMag;
    pts.restantes           = restantes;
  }

  /**
   * Calcula dinheiro gasto com equipamentos
   */
  _calcularDinheiro(system) {
    const din = system.dinheiro;
    let gasto = 0;
    this.items.forEach(item => {
      if (item.type === "equipamento") {
        gasto += (item.system.custo ?? 0) * (item.system.quantidade ?? 1);
      }
    });
    din.inicial   = system.identificacao?.dinheiro_inicial ?? 1000;
    din.gasto     = gasto;
    din.restante  = din.inicial - gasto;
  }

  /* -------------------------------------------- */
  /*  Métodos de Rolagem                           */
  /* -------------------------------------------- */

  /**
   * Rola contra um atributo (3d6, roll-under)
   */
  async rolarAtributo(atributo) {
    const { rollVs } = await import("./main.mjs");
    const valor = this._getAtributoValor(atributo);
    return rollVs(valor, `${this.name} — ${atributo}`);
  }

  /**
   * Rola contra uma perícia
   */
  async rolarPericia(itemId) {
    const { rollVs } = await import("./main.mjs");
    const item = this.items.get(itemId);
    if (!item || item.type !== "pericia") return;
    const nivel = item.system.nivel_efetivo ?? 10;
    return rollVs(nivel, `${this.name} — ${item.name}`);
  }

  /**
   * Rola para esquiva
   */
  async rolarEsquiva() {
    const { rollVs } = await import("./main.mjs");
    const dodge = this.system.derivados.dodge ?? 8;
    return rollVs(dodge, `${this.name} — Esquiva`);
  }

  _getAtributoValor(attr) {
    const a = this.system.atributos[attr];
    if (a) return a.value ?? 10;
    const d = this.system.derivados;
    if (attr === "Per")  return d.per  ?? 10;
    if (attr === "Will") return d.will ?? 10;
    return 10;
  }
}
