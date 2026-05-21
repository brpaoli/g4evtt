/**
 * GURPS 4e — Loja de Itens
 * Abre uma Application que lista todos os itens dos compêndios
 * de equipamentos, consumíveis e mochila, permitindo compra direta.
 */

export class GURPS4eShop extends Application {

  constructor(actor, options = {}) {
    super(options);
    this.actor    = actor;
    this.categoria = "equipamento"; // aba ativa
    this.busca    = "";
    this._itens   = { equipamento: [], consumivel: [], mochila: [] };
    this._carregado = false;
  }

  static get defaultOptions() {
    return foundry.utils.mergeObject(super.defaultOptions, {
      id:       "gurps4e-shop",
      title:    "🏪 Loja de Itens — GURPS 4e",
      template: "systems/gurps4e-sistema/templates/shop/shop.html",
      width:    780,
      height:   600,
      resizable: true,
      classes:  ["gurps4e", "gurps4e-shop"],
    });
  }

  /* -------------------------------------------------- */
  /*  Carregar itens dos compêndios                     */
  /* -------------------------------------------------- */
  async _carregarItens() {
    if (this._carregado) return;

    const mapaPack = {
      equipamento: ["gurps4e-sistema.equipamentos"],
      consumivel:  ["gurps4e-sistema.consumiveis"],
      mochila:     ["gurps4e-sistema.mochila"],
    };

    // Fallback: se o pack não existe ainda, lê diretamente do equipamentos
    // e separa por campo categoria
    const fallback = game.packs.get("gurps4e-sistema.equipamentos");

    for (const [cat, packIds] of Object.entries(mapaPack)) {
      const itens = [];
      for (const pid of packIds) {
        const pack = game.packs.get(pid);
        if (pack) {
          const docs = await pack.getDocuments();
          for (const doc of docs) {
            itens.push(this._normalizar(doc, cat));
          }
        }
      }
      // Se não encontrou pack específico, filtra do equipamentos.db
      if (!itens.length && fallback) {
        const docs = await fallback.getDocuments();
        for (const doc of docs) {
          const dcat = doc.system?.categoria ?? this._categoriaDoTipo(doc.system?.tipo);
          if (dcat === cat) itens.push(this._normalizar(doc, cat));
        }
      }
      this._itens[cat] = itens.sort((a, b) => a.nome.localeCompare(b.nome));
    }
    this._carregado = true;
  }

  _categoriaDoTipo(tipo) {
    if (["arma","armadura","escudo"].includes(tipo)) return "equipamento";
    if (["municao","pocao","scroll","alimento"].includes(tipo)) return "consumivel";
    return "mochila";
  }

  _normalizar(doc, cat) {
    const s = doc.system ?? {};
    return {
      uuid:      doc.uuid,
      id:        doc.id,
      nome:      doc.name,
      img:       doc.img,
      tipo:      s.tipo   ?? "misc",
      categoria: cat,
      custo:     s.custo  ?? 0,
      peso:      s.peso   ?? 0,
      dano:      s.dano   ?? "",
      DR:        s.DR     ?? 0,
      alcance:   s.alcance ?? "",
      descricao: s.descricao ?? s.notas ?? "",
      notas:     s.notas  ?? "",
    };
  }

  /* -------------------------------------------------- */
  /*  getData para o template                           */
  /* -------------------------------------------------- */
  async getData() {
    await this._carregarItens();

    const busca = this.busca.toLowerCase();
    const filtrar = lista => busca
      ? lista.filter(i => i.nome.toLowerCase().includes(busca) || i.descricao.toLowerCase().includes(busca))
      : lista;

    const dinheiro = this.actor?.system?.dinheiro ?? {};

    return {
      actor:     this.actor,
      dinheiro: {
        inicial:  dinheiro.inicial  ?? 0,
        gasto:    dinheiro.gasto    ?? 0,
        restante: dinheiro.restante ?? 0,
      },
      categoria:  this.categoria,
      busca:      this.busca,
      itens:      filtrar(this._itens[this.categoria] ?? []),
      abas: [
        { id: "equipamento", label: "⚔️ Equipamentos", ativo: this.categoria === "equipamento" },
        { id: "consumivel",  label: "🧪 Consumíveis",  ativo: this.categoria === "consumivel"  },
        { id: "mochila",     label: "🎒 Mochila",      ativo: this.categoria === "mochila"     },
      ],
    };
  }

  /* -------------------------------------------------- */
  /*  Listeners                                         */
  /* -------------------------------------------------- */
  activateListeners(html) {
    super.activateListeners(html);

    // Trocar aba
    html.find(".shop-tab-btn").click(ev => {
      this.categoria = ev.currentTarget.dataset.cat;
      this.render(false);
    });

    // Busca
    html.find(".shop-busca").on("input", ev => {
      this.busca = ev.currentTarget.value;
      this.render(false);
    });

    // Limpar busca
    html.find(".shop-busca-clear").click(() => {
      this.busca = "";
      this.render(false);
    });

    // Comprar item
    html.find(".shop-comprar").click(ev => this._comprar(ev));

    // Tooltip de descrição ao passar o mouse na imagem
    html.find(".shop-item-img").on("mouseenter", ev => {
      const descricao = ev.currentTarget.dataset.descricao;
      if (!descricao) return;
      const tip = html.find(".shop-tooltip");
      tip.text(descricao).css({
        display: "block",
        top:  (ev.currentTarget.getBoundingClientRect().bottom + 6) + "px",
        left: (ev.currentTarget.getBoundingClientRect().left) + "px",
      });
    });
    html.find(".shop-item-img").on("mouseleave", () => {
      html.find(".shop-tooltip").hide();
    });
  }

  async _comprar(ev) {
    const uuid  = ev.currentTarget.dataset.uuid;
    const custo = parseFloat(ev.currentTarget.dataset.custo) || 0;

    if (!this.actor) {
      ui.notifications.warn("Nenhum personagem selecionado.");
      return;
    }

    const dinheiro = this.actor.system?.dinheiro ?? {};
    const restante = dinheiro.restante ?? dinheiro.inicial ?? 0;

    // Confirmar se tem dinheiro
    if (custo > 0 && restante < custo) {
      ui.notifications.warn(`Dinheiro insuficiente! Restante: $${restante} | Custo: $${custo}`);
      return;
    }

    // Buscar o documento do compêndio
    let itemDoc;
    try {
      itemDoc = await fromUuid(uuid);
    } catch(e) {
      ui.notifications.error("Não foi possível carregar o item.");
      return;
    }

    if (!itemDoc) return;

    // Confirmar a compra se o custo > 0
    if (custo > 0) {
      const confirmar = await Dialog.confirm({
        title:   "Confirmar Compra",
        content: `<p>Comprar <strong>${itemDoc.name}</strong> por <strong>$${custo}</strong>?</p>
                  <p>Dinheiro restante após a compra: <strong>$${restante - custo}</strong></p>`,
        yes: () => true,
        no:  () => false,
      });
      if (!confirmar) return;
    }

    // Criar item na ficha do personagem
    const itemData = itemDoc.toObject();
    itemData._id  = undefined; // Foundry gera novo ID
    await Item.create(itemData, { parent: this.actor });

    // Descontar do dinheiro inicial (o actor.mjs recalcula o gasto automaticamente via custo×qtd)
    // Mas como a compra na loja é diferente do equipamento "próprio", atualizamos o inicial diretamente
    if (custo > 0) {
      const novoInicial = (dinheiro.inicial ?? 0) - custo;
      await this.actor.update({ "system.dinheiro.inicial": novoInicial });
    }

    ui.notifications.info(`✅ ${itemDoc.name} adicionado à ficha!`);
    this.render(false); // Atualizar dinheiro exibido
  }

  /* -------------------------------------------------- */
  /*  Abrir loja para o personagem selecionado          */
  /* -------------------------------------------------- */
  static abrir(actor) {
    if (!actor) {
      // Tentar pegar o personagem do token selecionado ou o do usuário
      const token = canvas?.tokens?.controlled?.[0];
      actor = token?.actor ?? game.user?.character ?? null;
    }
    if (!actor) {
      ui.notifications.warn("Selecione um personagem antes de abrir a loja.");
      return;
    }
    new GURPS4eShop(actor).render(true);
  }
}
