/**
 * GURPS 4ª Edição — Sistema para Foundry VTT
 * Arquivo principal de inicialização
 */

import { GURPS4eActor } from "./actor.mjs";
import { GURPS4eItem } from "./item.mjs";
import { GURPS4eActorSheet, GURPS4eMonsterSheet } from "./actor-sheet.mjs";
import { GURPS4eItemSheet } from "./item-sheet.mjs";
import { GURPS4eConfig } from "./config.mjs";
import { GURPS4eShop } from "./shop.mjs";
import { registrarCondicoes, GURPS4E_CONDITIONS } from "./conditions.mjs";

/* -------------------------------------------- */
/*  Inicialização do Sistema                     */
/* -------------------------------------------- */

Hooks.once("init", function () {
  console.log("GURPS 4e | Inicializando sistema GURPS 4ª Edição");

  game.gurps4e = {
    GURPS4eActor,
    GURPS4eItem,
    config: GURPS4eConfig,
    shop:   GURPS4eShop,
    conditions: GURPS4E_CONDITIONS,
  };

  CONFIG.GURPS4E = GURPS4eConfig;

  // Registrar condições GURPS como StatusEffects do Foundry
  registrarCondicoes();

  // Registrar helpers Handlebars necessários para os templates
  Handlebars.registerHelper("lt",  (a, b) => a <  b);
  Handlebars.registerHelper("gt",  (a, b) => a >  b);
  Handlebars.registerHelper("lte", (a, b) => a <= b);
  Handlebars.registerHelper("gte", (a, b) => a >= b);
  Handlebars.registerHelper("eq",  (a, b) => a === b);
  Handlebars.registerHelper("ne",  (a, b) => a !== b);
  Handlebars.registerHelper("and", (a, b) => a && b);
  Handlebars.registerHelper("or",  (...args) => args.slice(0, -1).some(Boolean));
  Handlebars.registerHelper("not", (a) => !a);
  // Custo em pontos de um atributo primário para exibir nos hexágonos
  Handlebars.registerHelper("calcAtribPts", (attr, value) => {
    const cfg = GURPS4eConfig.custosAtributos ?? {};
    const custo = cfg[attr] ?? (["DX","IQ"].includes(attr) ? 20 : 10);
    return (Number(value ?? 10) - 10) * custo;
  });
  Handlebars.registerHelper("itemHasLevels", item => {
    const s = item?.system ?? {};
    const descricao = String(s.descricao ?? "");
    return (Number(s.pontos_por_nivel) || 0) > 0
      || /por n[ií]vel|por n[ií]veis|cada n[ií]vel|n[ií]vel adquirido|n[ií]veis adquiridos/i.test(descricao);
  });
  Handlebars.registerHelper("itemPointCost", item => {
    const s = item?.system ?? {};
    const pontos = Number(s.pontos) || 0;
    const niveis = Math.max(0, Number(s.niveis) || 0);
    const pontosPorNivel = Number(s.pontos_por_nivel) || 0;
    const descricao = String(s.descricao ?? "");
    const temNiveis = pontosPorNivel > 0
      || /por n[ií]vel|por n[ií]veis|cada n[ií]vel|n[ií]vel adquirido|n[ií]veis adquiridos/i.test(descricao);

    if (!temNiveis) return pontos;
    if (pontosPorNivel > 0) return pontos + (pontosPorNivel * niveis);
    if (niveis > 1) return pontos * niveis;
    return pontos;
  });

  // Registrar classes de documentos
  CONFIG.Actor.documentClass = GURPS4eActor;
  CONFIG.Item.documentClass = GURPS4eItem;

  // Desregistrar folhas padrão
  Actors.unregisterSheet("core", ActorSheet);
  Items.unregisterSheet("core", ItemSheet);

  // Registrar folhas do sistema
  Actors.registerSheet("gurps4e-sistema", GURPS4eActorSheet, {
    types: ["personagem"],
    makeDefault: true,
    label: "GURPS4E.SheetPersonagem",
  });

  Actors.registerSheet("gurps4e-sistema", GURPS4eMonsterSheet, {
    types: ["monstro"],
    makeDefault: true,
    label: "GURPS4E.SheetMonstro",
  });

  Items.registerSheet("gurps4e-sistema", GURPS4eItemSheet, {
    types: ["vantagem", "desvantagem", "pericia", "magia", "equipamento", "raca"],
    makeDefault: true,
    label: "GURPS4E.SheetItem",
  });

  // Registrar configurações
  game.settings.register("gurps4e-sistema", "pontosPadrao", {
    name: "Pontos Padrão por Personagem",
    hint: "Total de pontos disponíveis para novos personagens",
    scope: "world",
    config: true,
    type: Number,
    default: 150,
  });

  game.settings.register("gurps4e-sistema", "dinheiroInicial", {
    name: "Dinheiro Inicial ($)",
    hint: "Dinheiro inicial padrão para novos personagens",
    scope: "world",
    config: true,
    type: Number,
    default: 1000,
  });

  game.settings.register("gurps4e-sistema", "maxDesvantagens", {
    name: "Máximo de Pontos em Desvantagens",
    hint: "Limite de pontos negativos em desvantagens (padrão: -75)",
    scope: "world",
    config: true,
    type: Number,
    default: 75,
  });

  // Pré-localizar fórmulas de rolagem
  preloadHandlebarsTemplates();

  console.log("GURPS 4e | Sistema inicializado com sucesso!");
});

/* -------------------------------------------- */
/*  Pré-carregamento de Templates               */
/* -------------------------------------------- */

async function preloadHandlebarsTemplates() {
  const templatePaths = [
    "systems/gurps4e-sistema/templates/actor/sheet.html",
    "systems/gurps4e-sistema/templates/actor/monster-sheet.html",
    "systems/gurps4e-sistema/templates/item/sheet.html",
    "systems/gurps4e-sistema/templates/chat/roll.html",
    "systems/gurps4e-sistema/templates/chat/item-card.html",
    "systems/gurps4e-sistema/templates/shop/shop.html",
  ];
  return loadTemplates(templatePaths);
}

/* -------------------------------------------- */
/*  Hooks Globais                               */
/* -------------------------------------------- */

Hooks.once("ready", function () {
  console.log("GURPS 4e | Sistema pronto.");
  // Expor globalmente para macros
  window.GURPS4E = { rollVs, Shop: GURPS4eShop };
});

Hooks.on("renderChatMessage", (message, html, data) => {
  // Adiciona botões de rolagem nas mensagens
  html.find(".gurps-roll-btn").click((ev) => {
    const target = parseInt(ev.currentTarget.dataset.target);
    const label = ev.currentTarget.dataset.label || "Rolagem";
    rollVs(target, label);
  });
});

/* -------------------------------------------- */
/*  Funções Utilitárias Globais                 */
/* -------------------------------------------- */

/**
 * Rola 3d6 e compara com alvo. GURPS usa roll-under.
 */
export async function rollVs(target, label = "Rolagem", options = {}) {
  const roll = await new Roll("3d6").evaluate();
  const total = roll.total;
  const margin = target - total;

  let resultado, cor;
  if (total === 3 || total === 4) {
    resultado = "Sucesso Crítico!";
    cor = "#2a6a2a";
  } else if (total === 18 || (total === 17 && target < 16)) {
    resultado = "Falha Crítica!";
    cor = "#6a2a2a";
  } else if (total <= target) {
    resultado = `Sucesso (margem ${margin})`;
    cor = "#2a4a2a";
  } else {
    resultado = `Falha (margem ${Math.abs(margin)})`;
    cor = "#4a2a2a";
  }

  const content = await renderTemplate(
    "systems/gurps4e-sistema/templates/chat/roll.html",
    { label, target, total, resultado, cor, margin, dice: roll.terms[0].results }
  );

  await ChatMessage.create({
    speaker: ChatMessage.getSpeaker(),
    content,
    rolls: [roll],
    sound: CONFIG.sounds.dice,
  });

  return { roll, total, success: total <= target, margin };
}

// Expor globalmente para macros
window.GURPS4E = { rollVs };
