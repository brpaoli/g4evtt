/**
 * GURPS 4e — Configurações e Constantes do Sistema
 */

export const GURPS4eConfig = {

  // Custo de pontos por atributo
  custosAtributos: {
    ST: 10,
    DX: 20,
    IQ: 20,
    HT: 10,
    HP_bonus: 2,
    FP_bonus: 3,
    Will_bonus: 5,
    Per_bonus: 5,
    Speed_bonus: 5,
    Move_bonus: 5,
  },

  // Tabelas de custo de perícias por dificuldade
  // Índice = nível relativo (1-4), valor = pontos necessários
  custoPericias: {
    E:  [1, 2, 4, 8],
    A:  [2, 4, 8, 16],
    H:  [4, 8, 12, 16],
    VH: [8, 12, 16, 20],
  },

  // Penalidade de nível por dificuldade
  penalDificuldade: {
    E:  [0,  1,  2,  4],
    A:  [-1, 0,  1,  2],
    H:  [-2, -1, 0,  1],
    VH: [-3, -2, -1, 0],
  },

  // Tabela de dano básico por ST
  danoBasico: {
    1:  { thr: "1d-6", sw: "1d-5" },
    2:  { thr: "1d-6", sw: "1d-5" },
    3:  { thr: "1d-5", sw: "1d-4" },
    4:  { thr: "1d-5", sw: "1d-4" },
    5:  { thr: "1d-4", sw: "1d-3" },
    6:  { thr: "1d-4", sw: "1d-3" },
    7:  { thr: "1d-3", sw: "1d-2" },
    8:  { thr: "1d-2", sw: "1d-1" },
    9:  { thr: "1d-1", sw: "1d" },
    10: { thr: "1d-2", sw: "1d" },
    11: { thr: "1d-1", sw: "1d+1" },
    12: { thr: "1d-1", sw: "1d+2" },
    13: { thr: "1d",   sw: "2d-1" },
    14: { thr: "1d",   sw: "2d" },
    15: { thr: "1d+1", sw: "2d+1" },
    16: { thr: "1d+1", sw: "2d+2" },
    17: { thr: "1d+2", sw: "3d-1" },
    18: { thr: "1d+2", sw: "3d" },
    19: { thr: "2d-1", sw: "3d+1" },
    20: { thr: "2d-1", sw: "3d+2" },
  },

  // Tipos de itens
  tiposItem: {
    vantagem:    "Vantagem",
    desvantagem: "Desvantagem",
    pericia:     "Perícia",
    magia:       "Magia",
    equipamento: "Equipamento",
    raca:        "Raça",
  },

  // Tags de categorias
  tagsVantagens: {
    physical: "Físico",
    mental:   "Mental",
    social:   "Social",
    exotic:   "Exótico",
    supernatural: "Sobrenatural",
  },

  // Dificuldades de perícias
  dificuldades: {
    E:  "Fácil (E)",
    A:  "Médio (A)",
    H:  "Difícil (H)",
    VH: "Muito Difícil (VH)",
  },

  // Atributos base de perícias
  atributosBase: {
    ST:  "ST (Força)",
    DX:  "DX (Destreza)",
    IQ:  "IQ (Inteligência)",
    HT:  "HT (Saúde)",
    Per: "Per (Percepção)",
    Will:"Will (Vontade)",
  },

  // Tipos de equipamento
  tiposEquipamento: {
    arma:    "Arma",
    armadura:"Armadura",
    escudo:  "Escudo",
    misc:    "Miscelânea",
  },

  // Colégios de magia
  colegiosMagia: [
    "Ar", "Água", "Corpo", "Conhecimento", "Comunicação",
    "Controle", "Cura", "Divinhação", "Elemental", "Eletricidade",
    "Fogo", "Ilusão", "Luz", "Meta", "Mente",
    "Morte", "Movimento", "Plantas", "Proteção", "Sagrado",
    "Sons", "Terra", "Tecnologia", "Viagem",
  ],

  // Intervalos de pontos por campanha
  tiposCampanha: {
    "Começando (50pts)":     50,
    "Experiente (75pts)":    75,
    "Aventureiro (100pts)": 100,
    "Herói (150pts)":       150,
    "Lenda (200pts)":       200,
    "Épico (250pts)":       250,
    "Divino (300pts)":      300,
  },
};
