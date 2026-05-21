/**
 * GURPS 4e — Condições de Combate e Postura
 *
 * Registra as condições como StatusEffects nativos do Foundry v12.
 * Aparecem no HUD do token (clic direito) e podem ser aplicadas/removidas.
 * Cada condição aplica modificadores via ActiveEffects automáticos.
 */

// ─────────────────────────────────────────────────────────────
// Ícones SVG inline para cada condição (base64 ou path interno)
// ─────────────────────────────────────────────────────────────
const ICON_BASE = "systems/gurps4e-sistema/assets/conditions";

export const GURPS4E_CONDITIONS = [

  // ══════════════ POSTURAS ══════════════

  {
    id:    "prone",
    name:  "Caído (Prone)",
    img:  `${ICON_BASE}/prone.svg`,
    type:  "postura",
    changes: [
      { key: "system.derivados.dodge",     mode: 2, value: -3, priority: 20 },
      { key: "system.atributos.DX.value",  mode: 2, value: -4, priority: 20 },
    ],
    description: "−4 DX em ataques. −3 Esquiva. Atacantes à distância têm −2 para acertar. Levanta como manobra.",
    rules: [
      "Ataques corpo-a-corpo: −4 DX",
      "Esquiva: −3",
      "Alvo à distância: −2 para acertar",
      "Levantar: gasta 1 manobra (Mudar Postura)",
    ],
  },

  {
    id:    "kneeling",
    name:  "Ajoelhado",
    img:  `${ICON_BASE}/kneeling.svg`,
    type:  "postura",
    changes: [
      { key: "system.derivados.dodge",    mode: 2, value: -2, priority: 20 },
      { key: "system.atributos.DX.value", mode: 2, value: -2, priority: 20 },
    ],
    description: "−2 DX, −2 Esquiva. Move = 1 (rastejando). Alvo à distância: −2 para acertar.",
    rules: [
      "DX: −2",
      "Esquiva: −2",
      "Move: 1 (apenas rastejando)",
      "Alvo à distância: −2 para acertar",
    ],
  },

  {
    id:    "sitting",
    name:  "Sentado",
    img:  `${ICON_BASE}/sitting.svg`,
    type:  "postura",
    changes: [
      { key: "system.derivados.dodge",    mode: 2, value: -2, priority: 20 },
      { key: "system.atributos.DX.value", mode: 2, value: -2, priority: 20 },
    ],
    description: "−2 DX, −2 Esquiva. Sem movimento (a menos que role). Levanta como manobra.",
    rules: [
      "DX: −2",
      "Esquiva: −2",
      "Move: 0 (sentado no chão)",
    ],
  },

  {
    id:    "crawling",
    name:  "Rastejando",
    img:  `${ICON_BASE}/crawling.svg`,
    type:  "postura",
    changes: [
      { key: "system.derivados.dodge",    mode: 2, value: -3, priority: 20 },
      { key: "system.atributos.DX.value", mode: 2, value: -4, priority: 20 },
    ],
    description: "−4 DX, −3 Esquiva. Move = 1 (rastejar). Alvo à distância: −2 para acertar.",
    rules: [
      "DX: −4",
      "Esquiva: −3",
      "Move: 1",
      "Alvo à distância: −2 para acertar",
    ],
  },

  // ══════════════ ESTADOS DE COMBATE ══════════════

  {
    id:    "stunned",
    name:  "Atordoado",
    img:  `${ICON_BASE}/stunned.svg`,
    type:  "combate",
    changes: [
      { key: "system.derivados.dodge",    mode: 2, value: -4, priority: 30 },
      { key: "system.atributos.DX.value", mode: 2, value: -4, priority: 30 },
      { key: "system.atributos.IQ.value", mode: 2, value: -4, priority: 30 },
    ],
    description: "−4 DX, IQ e Esquiva. Só pode tentar se recuperar (rolar HT) ou defender. Remove ao rolar HT com sucesso.",
    rules: [
      "DX, IQ, Esquiva: −4",
      "Só pode Defender ou tentar recuperar (HT)",
      "Recupera com sucesso em HT; crítico: imediato",
    ],
  },

  {
    id:    "shocked",
    name:  "Shock (Choque)",
    img:  `${ICON_BASE}/shocked.svg`,
    type:  "combate",
    changes: [
      { key: "system.derivados.dodge",    mode: 2, value: -2, priority: 25 },
      { key: "system.atributos.DX.value", mode: 2, value: -2, priority: 25 },
      { key: "system.atributos.IQ.value", mode: 2, value: -2, priority: 25 },
    ],
    description: "Penalidade de choque por dano recebido. −1 a −4 DX/IQ até o próximo turno. Use a versão correta da magnitude.",
    rules: [
      "1−3 HP dano: −1 DX/IQ",
      "4−6 HP dano: −2 DX/IQ",
      "7−9 HP dano: −3 DX/IQ",
      "10+ HP dano: −4 DX/IQ (máximo)",
      "Dura até o início do próximo turno",
    ],
  },

  {
    id:    "knockeddown",
    name:  "Derrubado",
    img:  `${ICON_BASE}/knockeddown.svg`,
    type:  "combate",
    changes: [
      { key: "system.derivados.dodge",    mode: 2, value: -3, priority: 30 },
      { key: "system.atributos.DX.value", mode: 2, value: -4, priority: 30 },
    ],
    description: "Caiu ao receber HP crítico ou falhar em HT. Igual a Caído. Deve gastar 1 manobra para levantar.",
    rules: [
      "Mesmas penalidades de Caído",
      "Causado por: dano crítico, falha em HT, Knockback",
      "Levantar: 1 manobra de Mudar Postura",
    ],
  },

  {
    id:    "grappled",
    name:  "Agarrado",
    img:  `${ICON_BASE}/grappled.svg`,
    type:  "combate",
    changes: [
      { key: "system.derivados.dodge",    mode: 2, value: -4, priority: 30 },
      { key: "system.atributos.DX.value", mode: 2, value: -4, priority: 30 },
    ],
    description: "−4 DX e Esquiva. Não pode se mover. Pode tentar escapar (ST vs ST ou DX vs DX do agarrador).",
    rules: [
      "DX: −4",
      "Esquiva: −4",
      "Move: 0",
      "Escapar: ST contest vs agarrador (ou técnica específica)",
    ],
  },

  {
    id:    "restrained",
    name:  "Restrito",
    img:  `${ICON_BASE}/restrained.svg`,
    type:  "combate",
    changes: [
      { key: "system.derivados.dodge",    mode: 2, value: -4, priority: 30 },
      { key: "system.atributos.DX.value", mode: 2, value: -4, priority: 30 },
    ],
    description: "Preso por algemas, cordas ou similar. −4 DX, Esquiva e Move. Escapar depende do material.",
    rules: [
      "DX: −4",
      "Esquiva: −4",
      "Move: 0",
      "Escapar: ST vs resistência da restrição",
    ],
  },

  {
    id:    "pinned",
    name:  "Imobilizado",
    img:  `${ICON_BASE}/pinned.svg`,
    type:  "combate",
    changes: [
      { key: "system.derivados.dodge",    mode: 2, value: -4, priority: 40 },
      { key: "system.atributos.DX.value", mode: 2, value: -4, priority: 40 },
    ],
    description: "Completamente imobilizado. Não pode atacar nem se defender ativamente. Preso no chão.",
    rules: [
      "DX: −4",
      "Sem Defesa Ativa",
      "Move: 0",
      "Atacante: +4 para acertar",
      "Escapar: ST-5 vs ST do imobilizador",
    ],
  },

  {
    id:    "disarmed",
    name:  "Desarmado",
    img:  `${ICON_BASE}/disarmed.svg`,
    type:  "combate",
    changes: [],
    description: "Perdeu a arma. Pode lutar desarmado (DX-2 se não treinado) ou pegar arma no chão (1 manobra).",
    rules: [
      "Arma no chão ou nas mãos do oponente",
      "Pegar arma: 1 manobra + DX para não ser interrompido",
      "Sem arma: combate desarmado",
    ],
  },

  // ══════════════ MANOBRAS DE COMBATE ══════════════

  {
    id:    "alloutattack",
    name:  "Ataque Total",
    img:  `${ICON_BASE}/alloutattack.svg`,
    type:  "combate",
    changes: [
      { key: "system.derivados.dodge",    mode: 5, value: "0", priority: 50 },
    ],
    description: "Nenhuma defesa ativa neste turno. +4 acerto OU +2 ataques OU +2 dano. Não pode Esquivar, Aparar ou Bloquear.",
    rules: [
      "Sem Esquiva, Aparar ou Bloquear",
      "Escolha ao declarar: +4 acerto OU +2 ataques OU +2 dano",
      "Dura até o início do próximo turno",
    ],
  },

  {
    id:    "alloutdefense",
    name:  "Defesa Total",
    img:  `${ICON_BASE}/alloutdefense.svg`,
    type:  "combate",
    changes: [
      { key: "system.derivados.dodge",    mode: 2, value: 2, priority: 50 },
    ],
    description: "+2 em uma defesa (Esquiva, Aparar ou Bloquear) OU segunda tentativa de defesa. Sem ataques.",
    rules: [
      "Sem ataques",
      "Escolha ao declarar: +2 em 1 defesa OU segunda tentativa de defesa",
      "Dura até o início do próximo turno",
    ],
  },

  {
    id:    "aiming",
    name:  "Mirando",
    img:  `${ICON_BASE}/aiming.svg`,
    type:  "combate",
    changes: [],
    description: "Mirando em alvo específico. Acumula bônus de Precisão (Acc) da arma por turno. Interrompido se atacado.",
    rules: [
      "Cada turno mirando: +Acc da arma (até 2 turnos)",
      "Interrompido por: dano, atordoamento ou mover",
      "Requer mesma arma e mesmo alvo",
    ],
  },

  {
    id:    "concentrating",
    name:  "Concentrando",
    img:  `${ICON_BASE}/concentrating.svg`,
    type:  "combate",
    changes: [],
    description: "Concentrando para lançar magia ou habilidade. Interrompido se atacado (HT ou IQ para manter).",
    rules: [
      "Necessário para certos feitiços e habilidades",
      "Interrompido por dano: HT para não perder",
      "Interrompido por distração: IQ para manter",
    ],
  },

  {
    id:    "evaluating",
    name:  "Avaliando",
    img:  `${ICON_BASE}/evaluating.svg`,
    type:  "combate",
    changes: [],
    description: "Analisando oponente. +1 acerto por turno avaliando (máx +3). Pode atacar no turno seguinte com bônus acumulado.",
    rules: [
      "Cada turno avaliando: +1 acerto (máx +3)",
      "Ataque no turno seguinte usa o bônus acumulado",
      "Não funciona se oponente mudar muito",
    ],
  },

  {
    id:    "waiting",
    name:  "Preparando (Wait)",
    img:  `${ICON_BASE}/waiting.svg`,
    type:  "combate",
    changes: [],
    description: "Aguardando para agir em reação a algo. Define trigger ao declarar. Age imediatamente quando trigger ocorre.",
    rules: [
      "Declare trigger ao usar (ex: 'quando oponente atacar')",
      "Age fora da ordem de iniciativa quando trigger ocorre",
      "Se trigger não ocorrer: turno perdido",
    ],
  },
];

// ─────────────────────────────────────────────────────────────
// Registrar no CONFIG do Foundry
// ─────────────────────────────────────────────────────────────
export function registrarCondicoes() {
  // Converter para formato de StatusEffect do Foundry v12
  const statusEffects = GURPS4E_CONDITIONS.map(cond => ({
    id:     cond.id,
    name:   cond.name,
    img:   cond.img,
    // ActiveEffect que será criado no ator
    changes: cond.changes ?? [],
    flags: {
      gurps4e: {
        type:        cond.type,
        description: cond.description,
        rules:       cond.rules,
      },
    },
  }));

  // Substituir os status effects padrão do Foundry pelos do GURPS
  CONFIG.statusEffects = statusEffects;

  // Também disponibilizar no namespace do sistema
  CONFIG.GURPS4E.conditions = GURPS4E_CONDITIONS;

  console.log(`GURPS 4e | ${statusEffects.length} condições registradas.`);
}
