/**
 * GURPS 4e — Classe de Ator (Personagem)
 */

import { GURPS4eConfig } from "./config.mjs";

function normalizarTexto(valor) {
  return String(valor ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

function chaveTexto(valor) {
  return normalizarTexto(valor)
    .replace(/\([^)]*\)/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

export class GURPS4eActor extends Actor {
  static itemTemNiveis(item) {
    const s = item?.system ?? {};
    const descricao = String(s.descricao ?? "");
    return (Number(s.pontos_por_nivel) || 0) > 0
      || /por n[ií]vel|por n[ií]veis|cada n[ií]vel|n[ií]vel adquirido|n[ií]veis adquiridos/i.test(descricao);
  }

  static calcularCustoItem(item) {
    const s = item?.system ?? {};
    const pontos = Number(s.pontos) || 0;
    const niveis = Math.max(0, Number(s.niveis) || 0);
    const pontosPorNivel = Number(s.pontos_por_nivel) || 0;

    if (!GURPS4eActor.itemTemNiveis(item)) return pontos;
    if (pontosPorNivel > 0) return pontos + (pontosPorNivel * niveis);
    if (niveis > 1) return pontos * niveis;
    return pontos;
  }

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

    const defesas = this._calcularDefesasAtivas();
    der.aparar    = defesas.aparar;
    der.bloqueio  = defesas.bloqueio;
  }

  _calcularDefesasAtivas() {
    const pericias = this.items?.filter(i => i.type === "pericia") ?? [];
    const equipamentos = this.items?.filter(i => i.type === "equipamento" && i.system?.equipped) ?? [];
    const armas = equipamentos.filter(i => i.system?.tipo === "arma" && this._equipamentoPodeAparar(i));
    const escudos = equipamentos.filter(i => this._equipamentoPodeBloquear(i));

    const aparar = armas.length
      ? this._melhorApararComArmas(armas, pericias)
      : this._melhorApararDesarmado(pericias);

    const bloqueio = escudos.length
      ? this._melhorBloqueio(escudos, pericias)
      : 0;

    return { aparar, bloqueio };
  }

  _melhorApararComArmas(armas, pericias) {
    let melhor = 0;

    for (const arma of armas) {
      const nomes = this._nomesPericiaEquipamento(arma);
      const pericia = this._buscarMelhorPericia(pericias, p => {
        const nome = chaveTexto(p.name);
        return nomes.some(n => nome === n || n.includes(nome) || nome.includes(n));
      });
      if (!pericia) continue;

      melhor = Math.max(melhor, this._defesaPorPericia(pericia));
    }

    return melhor;
  }

  _melhorApararDesarmado(pericias) {
    const pericia = this._buscarMelhorPericia(pericias, p => {
      const nome = normalizarTexto(p.name);
      const tags = Array.isArray(p.system?.tags) ? p.system.tags.map(normalizarTexto) : [];
      const artesMarciais = [
        "briga",
        "boxe",
        "karate",
        "judo",
        "luta livre",
        "luta de rua",
        "treino sem armas",
        "pankration",
        "krav maga",
        "muay thai",
        "capoeira",
        "savate",
        "wing chun",
        "silat",
        "tai chi chuan",
      ];

      return tags.includes("unarmed")
        || tags.includes("martialarts")
        || artesMarciais.includes(nome);
    });

    return pericia ? this._defesaPorPericia(pericia) : 0;
  }

  _melhorBloqueio(escudos, pericias) {
    const pericia = this._buscarMelhorPericia(pericias, p => {
      const nome = normalizarTexto(p.name);
      return nome.includes("escudo")
        || nome.includes("manto")
        || nome.includes("capa")
        || nome.includes("cloak");
    });
    if (!pericia) return 0;

    const bonus = Math.max(0, ...escudos.map(e => this._bonusBloqueioEquipamento(e)));
    return this._defesaPorPericia(pericia) + bonus;
  }

  _buscarMelhorPericia(pericias, predicado) {
    return pericias
      .filter(predicado)
      .sort((a, b) => (b.system?.nivel_efetivo ?? 0) - (a.system?.nivel_efetivo ?? 0))[0] ?? null;
  }

  _defesaPorPericia(pericia) {
    const nivel = Number(pericia?.system?.nivel_efetivo) || 0;
    if (nivel <= 0) return 0;
    return Math.floor(nivel / 2) + 3;
  }

  _equipamentoPodeAparar(item) {
    const s = item.system ?? {};
    const alcance = String(s.alcance ?? "");
    const dano = String(s.dano ?? "");
    const alcanceCorpoACorpo = /(^|[,/ ])C($|[,/ ])|(^|[,/ ])1($|[,/ ])/i.test(alcance);
    if (!dano || dano === "-") return false;
    if (alcance && !alcanceCorpoACorpo) return false;
    return alcanceCorpoACorpo || /\bsw\b/i.test(dano);
  }

  _equipamentoPodeBloquear(item) {
    const s = item.system ?? {};
    const nome = normalizarTexto(item.name);
    const tipo = normalizarTexto(s.tipo);
    const tags = Array.isArray(s.tags) ? s.tags.map(normalizarTexto) : [];
    return tipo === "escudo"
      || tipo === "manto"
      || tipo === "capa"
      || tags.includes("escudo")
      || tags.includes("manto")
      || tags.includes("capa")
      || nome.includes("escudo")
      || nome.includes("manto")
      || nome.includes("capa");
  }

  _nomesPericiaEquipamento(item) {
    const nomes = new Set();
    const s = item.system ?? {};
    if (s.pericia) nomes.add(chaveTexto(s.pericia));

    for (const emp of Object.values(s.empunhaduras ?? {})) {
      const pericias = Array.isArray(emp?.pericias)
        ? emp.pericias
        : String(emp?.pericias ?? "").split(",");
      pericias.map(chaveTexto).filter(Boolean).forEach(n => nomes.add(n));
    }

    nomes.add(chaveTexto(item.name));
    return [...nomes].filter(Boolean);
  }

  _bonusBloqueioEquipamento(item) {
    const texto = `${item.system?.descricao ?? ""} ${item.system?.notas ?? ""}`;
    const matches = [...texto.matchAll(/bloqueio\s*([+-]\s*\d+)/gi)];
    if (!matches.length) return 0;
    return Math.max(...matches.map(m => Number(String(m[1]).replace(/\s+/g, "")) || 0));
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
          gastosVant += GURPS4eActor.calcularCustoItem(item);
          break;
        case "desvantagem":
          // Desvantagens reduzem pontos (valores positivos no campo pontos = desconto)
          gastosDesv += GURPS4eActor.calcularCustoItem(item);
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
    der.aparar     = der.aparar ?? 0;
    der.bloqueio   = der.bloqueio ?? 0;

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

  async rolarAparar() {
    const valor = this.system.derivados?.aparar ?? 0;
    if (valor <= 0) return ui.notifications.warn("Nenhum valor de Aparar disponível.");
    const { rollVs } = await import("./main.mjs");
    return rollVs(valor, `${this.name} — Aparar`);
  }

  async rolarBloqueio() {
    const valor = this.system.derivados?.bloqueio ?? 0;
    if (valor <= 0) return ui.notifications.warn("Nenhum valor de Bloqueio disponível.");
    const { rollVs } = await import("./main.mjs");
    return rollVs(valor, `${this.name} — Bloqueio`);
  }

  _getAtributoValor(attr) {
    const a = this.system.atributos?.[attr];
    if (a) return a.value ?? 10;
    if (attr === "Per")  return this.system.derivados?.per  ?? 10;
    if (attr === "Will") return this.system.derivados?.will ?? 10;
    return 10;
  }
}
