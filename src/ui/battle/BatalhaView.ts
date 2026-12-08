import { Personagem } from "../../domain/base/Personagem.js";
import {
  Arqueiro,
  Clerigo,
  Guerreiro,
  Mago,
  Paladino,
} from "../../domain/classes/index.js";
import {
  ModoDuelo,
  TipoAcaoJogador,
} from "../../domain/modes/ModoDuelo.js";

type FabricaClasse = () => Personagem;

interface OpcaoClasse {
  fabrica: FabricaClasse;
  amostra: Personagem;
}

const CATALOGO_CLASSES: FabricaClasse[] = [
  () => new Guerreiro("Herói Guerreiro", "jog-guerreiro"),
  () => new Mago("Herói Mago", "jog-mago"),
  () => new Arqueiro("Herói Arqueiro", "jog-arqueiro"),
  () => new Paladino("Herói Paladino", "jog-paladino"),
  () => new Clerigo("Herói Clérigo", "jog-clerigo"),
];

/**
 * Controlador visual da tela de seleção de classe e arena de combate do Modo Batalha.
 *
 * - **Responsabilidade:** Renderizar jogador, inimigo(s), controles de velocidade `1x`/`2x`, mira arrastável estilo South Park e log de combate.
 * - **Conceito de POO aplicado:** Encapsulamento do estado visual e integração desacoplada com `ModoDuelo` via `try/catch`.
 * - **Comportamento exclusivo:** Mantém o sprite do jogador fixo enquanto projeta linha tracejada e anel de mira até o alvo selecionado.
 */
export class BatalhaView {
  private readonly _container: HTMLElement;
  private readonly _aoVoltarMenu: () => void;

  private _modoDuelo: ModoDuelo | null = null;
  private _ultimaFabricaJogador: FabricaClasse | null = null;
  private _origem: "duelo" | "dungeon" = "duelo";
  private _acaoSelecionada: TipoAcaoJogador = "ATAQUE_BASICO";
  private _velocidade: 1 | 2 = 1;
  private _bloqueado = false;
  private _arrastandoMira = false;
  private _alvoSobMira: Personagem | null = null;
  private _timerInimigo: number | null = null;

  private _palcoEl: HTMLElement | null = null;
  private _svgMira: SVGSVGElement | null = null;
  private _linhaMira: SVGLineElement | null = null;
  private _anelMira: SVGCircleElement | null = null;
  private _jogadorCardEl: HTMLElement | null = null;
  private _inimigoCardsMap = new Map<Personagem, HTMLElement>();
  private _erroBatalhaEl: HTMLElement | null = null;
  private _logListaEl: HTMLElement | null = null;
  private _dicaMiraEl: HTMLElement | null = null;
  private _bannerFimEl: HTMLElement | null = null;

  constructor(container: HTMLElement, aoVoltarMenu: () => void) {
    this._container = container;
    this._aoVoltarMenu = aoVoltarMenu;
  }

  /**
   * Inicia diretamente a arena com a classe já escolhida na tela de personagens.
   */
  iniciarComClasse(
    fabricaJogador: FabricaClasse,
    origem: "duelo" | "dungeon" = "duelo"
  ): void {
    this._origem = origem;
    this.iniciarBatalha(fabricaJogador);
  }

  /**
   * Exibe a tela de seleção rápida de classe antes de iniciar a batalha.
   */
  montarSelecaoClasse(): void {
    this.limparTimersEListeners();

    const opcoes: OpcaoClasse[] = CATALOGO_CLASSES.map((fabrica) => ({
      fabrica,
      amostra: fabrica(),
    }));

    const secao = document.createElement("section");
    secao.className = "batalha-selecao";
    secao.setAttribute("aria-label", "Escolha sua classe para o Duelo");

    const topo = document.createElement("div");
    topo.className = "batalha-topo";

    const titulo = document.createElement("h2");
    titulo.className = "secao-titulo";
    titulo.textContent = "Escolha sua Classe para a Arena";

    const btnVoltar = document.createElement("button");
    btnVoltar.type = "button";
    btnVoltar.className = "btn-secundario";
    btnVoltar.textContent = "Voltar aos Modos";
    btnVoltar.addEventListener("click", () => {
      this.desmontar();
      this._aoVoltarMenu();
    });

    topo.append(titulo, btnVoltar);

    const erroBox = document.createElement("div");
    erroBox.className = "alerta-erro";
    erroBox.setAttribute("role", "alert");
    erroBox.hidden = true;
    this._erroBatalhaEl = erroBox;

    const grid = document.createElement("div");
    grid.className = "classes-grid";

    for (const opcao of opcoes) {
      const card = document.createElement("article");
      card.className = "classe-card";

      const nome = document.createElement("h3");
      nome.className = "classe-nome";
      nome.textContent = opcao.amostra.classe;

      const resumoHab = opcao.amostra.obterResumoHabilidade();
      const badge = document.createElement("span");
      badge.className = "classe-habilidade";
      badge.textContent = `${resumoHab.nome} (${resumoHab.custo} EN)`;

      const desc = document.createElement("p");
      desc.className = "classe-descricao";
      desc.textContent = `${opcao.amostra.descricao} Especial: ${resumoHab.descricao}`;

      const attrs = document.createElement("p");
      attrs.className = "selecao-atributos-linha";
      attrs.textContent = `VID ${opcao.amostra.vidaMaxima} · ATQ ${opcao.amostra.ataque} · DEF ${opcao.amostra.defesa} · EN ${opcao.amostra.energia}`;

      const btnEscolher = document.createElement("button");
      btnEscolher.type = "button";
      btnEscolher.className = "btn-menu";
      btnEscolher.textContent = `Entrar como ${opcao.amostra.classe}`;
      btnEscolher.addEventListener("click", () => {
        this.iniciarBatalha(opcao.fabrica);
      });

      card.append(nome, badge, desc, attrs, btnEscolher);
      grid.append(card);
    }

    secao.append(topo, erroBox, grid);
    this._container.replaceChildren(secao);
  }

  /**
   * Limpa temporizadores e listeners ativos da tela de batalha.
   */
  desmontar(): void {
    this.limparTimersEListeners();
    this._modoDuelo = null;
  }

  private limparTimersEListeners(): void {
    if (this._timerInimigo !== null) {
      window.clearTimeout(this._timerInimigo);
      this._timerInimigo = null;
    }
    window.removeEventListener("pointermove", this._aoMoverPonteiro);
    window.removeEventListener("pointerup", this._aoSoltarPonteiro);
    window.removeEventListener("pointercancel", this._aoSoltarPonteiro);
    this._arrastandoMira = false;
    this._alvoSobMira = null;
    this._bloqueado = false;
  }

  private criarOponentePara(jogador: Personagem): Personagem {
    const fabricasOponentes: Array<() => Personagem> = [
      () => new Guerreiro("Gladiador Sombrio", "inimigo-1"),
      () => new Mago("Arcanista Sombrio", "inimigo-1"),
      () => new Arqueiro("Caçador Sombrio", "inimigo-1"),
      () => new Paladino("Templário Sombrio", "inimigo-1"),
      () => new Clerigo("Sacerdote Sombrio", "inimigo-1"),
    ];

    const candidatas = fabricasOponentes.filter(
      (criar) => criar().classe !== jogador.classe
    );
    const indice = Math.floor(Math.random() * candidatas.length);
    return candidatas[indice]();
  }

  private iniciarBatalha(fabricaJogador: FabricaClasse): void {
    this.limparTimersEListeners();
    this._ultimaFabricaJogador = fabricaJogador;
    this._acaoSelecionada = "ATAQUE_BASICO";

    try {
      const jogador = fabricaJogador();
      const inimigo = this.criarOponentePara(jogador);
      this._modoDuelo = new ModoDuelo(jogador, [inimigo]);
      this.renderizarArena();
    } catch (erro: unknown) {
      this.montarSelecaoClasse();
      this.exibirErro(erro);
    }
  }

  private renderizarArena(): void {
    if (!this._modoDuelo) {
      return;
    }

    const modo = this._modoDuelo;
    const jogador = modo.jogador;
    const resumoHab = jogador.obterResumoHabilidade();

    const wrapper = document.createElement("section");
    wrapper.className = "arena-batalha";
    wrapper.setAttribute("aria-label", "Arena de Combate");

    // Barra superior com 1x/2x e Voltar ao Menu
    const barraTopo = document.createElement("div");
    barraTopo.className = "batalha-topo";

    const titulo = document.createElement("h2");
    titulo.className = "secao-titulo";
    titulo.textContent = "Arena de Combate";

    const controlesTopo = document.createElement("div");
    controlesTopo.className = "batalha-controles-topo";

    const btnVelocidade = document.createElement("button");
    btnVelocidade.type = "button";
    btnVelocidade.className = "btn-velocidade";
    btnVelocidade.textContent = `Velocidade: ${this._velocidade}x`;
    btnVelocidade.setAttribute("aria-pressed", String(this._velocidade === 2));
    btnVelocidade.addEventListener("click", () => {
      this._velocidade = this._velocidade === 1 ? 2 : 1;
      btnVelocidade.textContent = `Velocidade: ${this._velocidade}x`;
      btnVelocidade.setAttribute("aria-pressed", String(this._velocidade === 2));
      if (this._palcoEl) {
        this._palcoEl.dataset.velocidade = String(this._velocidade);
      }
    });

    const btnVoltar = document.createElement("button");
    btnVoltar.type = "button";
    btnVoltar.className = "btn-secundario";
    btnVoltar.textContent = "Voltar aos Modos";
    btnVoltar.addEventListener("click", () => {
      this.desmontar();
      this._aoVoltarMenu();
    });

    controlesTopo.append(btnVelocidade, btnVoltar);
    barraTopo.append(titulo, controlesTopo);

    // Erro visual de domínio
    const erroBox = document.createElement("div");
    erroBox.className = "alerta-erro";
    erroBox.setAttribute("role", "alert");
    erroBox.hidden = true;
    this._erroBatalhaEl = erroBox;

    // Palco com Lado Esquerdo (Jogador), Lado Direito (Inimigos), fundo Tela Limpa e SVG da Mira
    const palco = document.createElement("div");
    palco.className =
      this._origem === "dungeon"
        ? "batalha-palco cenario-tela-limpa origem-dungeon"
        : "batalha-palco cenario-tela-limpa";
    palco.dataset.velocidade = String(this._velocidade);
    this._palcoEl = palco;

    const colunaJogador = document.createElement("div");
    colunaJogador.className = "lado-jogador";
    const cardJogador = this.criarCardCombatente(jogador, true);
    this._jogadorCardEl = cardJogador;
    colunaJogador.append(cardJogador);

    const colunaInimigos = document.createElement("div");
    colunaInimigos.className = "lado-inimigos";
    this._inimigoCardsMap.clear();
    for (const inimigo of modo.inimigos) {
      const cardInimigo = this.criarCardCombatente(inimigo, false);
      this._inimigoCardsMap.set(inimigo, cardInimigo);
      colunaInimigos.append(cardInimigo);
    }

    const svgMira = this.criarOverlayMira();
    this._svgMira = svgMira;

    palco.append(colunaJogador, colunaInimigos, svgMira);

    // Banner de Vitória / Derrota
    const bannerFim = document.createElement("div");
    bannerFim.className = "banner-fim-batalha";
    bannerFim.hidden = true;
    this._bannerFimEl = bannerFim;

    // Painel de Ações
    const painelAcoes = document.createElement("div");
    painelAcoes.className = "painel-acoes";

    const grupoBotoes = document.createElement("div");
    grupoBotoes.className = "acoes-botoes";

    const btnBasico = document.createElement("button");
    btnBasico.type = "button";
    btnBasico.className = "btn-acao ativo";
    btnBasico.textContent = "Ataque Básico (0 EN)";

    const btnEspecial = document.createElement("button");
    btnEspecial.type = "button";
    btnEspecial.className = "btn-acao";
    btnEspecial.textContent = `Habilidade Especial: ${resumoHab.nome} (${resumoHab.custo} EN)`;

    const dica = document.createElement("p");
    dica.className = "dica-mira";
    this._dicaMiraEl = dica;

    const atualizarSelecaoAcao = (novaAcao: TipoAcaoJogador): void => {
      this._acaoSelecionada = novaAcao;
      btnBasico.classList.toggle("ativo", novaAcao === "ATAQUE_BASICO");
      btnEspecial.classList.toggle("ativo", novaAcao === "HABILIDADE_ESPECIAL");
      this.atualizarTextoDica();
    };

    btnBasico.addEventListener("click", () => atualizarSelecaoAcao("ATAQUE_BASICO"));
    btnEspecial.addEventListener("click", () =>
      atualizarSelecaoAcao("HABILIDADE_ESPECIAL")
    );

    this.atualizarTextoDica();
    grupoBotoes.append(btnBasico, btnEspecial);
    painelAcoes.append(grupoBotoes, dica);

    // Log de Combate
    const painelLog = document.createElement("div");
    painelLog.className = "painel-log";

    const tituloLog = document.createElement("h3");
    tituloLog.className = "log-titulo";
    tituloLog.textContent = "Registro de Combate";

    const listaLog = document.createElement("ul");
    listaLog.className = "log-lista";
    this._logListaEl = listaLog;

    painelLog.append(tituloLog, listaLog);

    wrapper.append(barraTopo, erroBox, palco, bannerFim, painelAcoes, painelLog);
    this._container.replaceChildren(wrapper);

    this.registrarLog(
      `Combate iniciado: ${jogador.nome} (${jogador.classe}) contra ${modo.inimigos
        .map((i) => `${i.nome} (${i.classe})`)
        .join(", ")}.`
    );
    this.conectarMiraNoJogador();
  }

  private criarCardCombatente(
    personagem: Personagem,
    ehJogador: boolean
  ): HTMLElement {
    const card = document.createElement("article");
    card.className = ehJogador
      ? "combatente-card combatente-jogador"
      : "combatente-card combatente-inimigo";

    const sprite = document.createElement("div");
    sprite.className = `sprite-personagem sprite-${this.normalizarClasseCss(
      personagem.classe
    )}`;
    sprite.setAttribute("aria-hidden", "true");

    const inicial = document.createElement("span");
    inicial.className = "sprite-sigla";
    inicial.textContent = personagem.classe.slice(0, 2).toUpperCase();
    sprite.append(inicial);

    const info = document.createElement("div");
    info.className = "combatente-info";

    const nome = document.createElement("strong");
    nome.className = "combatente-nome";
    nome.textContent = personagem.nome;

    const classeTag = document.createElement("span");
    classeTag.className = "combatente-classe";
    classeTag.textContent = `${personagem.classe} · ATQ ${personagem.ataque} · DEF ${personagem.defesa}`;

    const barraVida = this.criarBarraStatus(
      "Vida",
      personagem.vida,
      personagem.vidaMaxima,
      "vida"
    );
    const barraEnergia = this.criarBarraStatus(
      "Energia",
      personagem.energia,
      personagem.energiaMaxima,
      "energia"
    );

    info.append(nome, classeTag, barraVida, barraEnergia);
    card.append(sprite, info);
    return card;
  }

  private criarBarraStatus(
    rotulo: string,
    atual: number,
    maximo: number,
    tipo: "vida" | "energia"
  ): HTMLElement {
    const container = document.createElement("div");
    container.className = "barra-status";
    container.dataset.barraTipo = tipo;

    const texto = document.createElement("div");
    texto.className = "barra-texto";

    const spanLabel = document.createElement("span");
    spanLabel.textContent = rotulo;

    const spanValores = document.createElement("span");
    spanValores.className = "barra-valores";
    spanValores.textContent = `${atual}/${maximo}`;

    texto.append(spanLabel, spanValores);

    const trilho = document.createElement("div");
    trilho.className = "barra-trilho";

    const preenchimento = document.createElement("div");
    preenchimento.className = `barra-preenchimento barra-${tipo}`;
    const porcentagem = maximo > 0 ? Math.max(0, Math.min(100, (atual / maximo) * 100)) : 0;
    preenchimento.style.width = `${porcentagem}%`;

    trilho.append(preenchimento);
    container.append(texto, trilho);
    return container;
  }

  private atualizarCardCombatente(card: HTMLElement, personagem: Personagem): void {
    card.classList.toggle("combatente-derrotado", !personagem.estaVivo());

    const barraVida = card.querySelector<HTMLElement>('[data-barra-tipo="vida"]');
    if (barraVida) {
      this.atualizarBarraDOM(barraVida, personagem.vida, personagem.vidaMaxima);
    }

    const barraEnergia = card.querySelector<HTMLElement>(
      '[data-barra-tipo="energia"]'
    );
    if (barraEnergia) {
      this.atualizarBarraDOM(
        barraEnergia,
        personagem.energia,
        personagem.energiaMaxima
      );
    }
  }

  private atualizarBarraDOM(
    barraEl: HTMLElement,
    atual: number,
    maximo: number
  ): void {
    const valores = barraEl.querySelector<HTMLElement>(".barra-valores");
    const preenchimento = barraEl.querySelector<HTMLElement>(".barra-preenchimento");
    if (valores) {
      valores.textContent = `${atual}/${maximo}`;
    }
    if (preenchimento) {
      const pct = maximo > 0 ? Math.max(0, Math.min(100, (atual / maximo) * 100)) : 0;
      preenchimento.style.width = `${pct}%`;
    }
  }

  private criarOverlayMira(): SVGSVGElement {
    const ns = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(ns, "svg");
    svg.setAttribute("class", "mira-overlay");
    svg.setAttribute("aria-hidden", "true");

    const linha = document.createElementNS(ns, "line");
    linha.setAttribute("class", "mira-linha");
    linha.setAttribute("visibility", "hidden");

    const anel = document.createElementNS(ns, "circle");
    anel.setAttribute("class", "mira-anel");
    anel.setAttribute("r", "22");
    anel.setAttribute("visibility", "hidden");

    svg.append(linha, anel);
    this._linhaMira = linha;
    this._anelMira = anel;
    return svg;
  }

  private conectarMiraNoJogador(): void {
    if (!this._jogadorCardEl) {
      return;
    }

    this._jogadorCardEl.addEventListener("pointerdown", (evento: PointerEvent) => {
      if (this._bloqueado || !this._modoDuelo || this._modoDuelo.finalizado) {
        return;
      }

      evento.preventDefault();
      this._arrastandoMira = true;
      this.limparErro();
      this.atualizarDesenhoMira(evento.clientX, evento.clientY);

      window.addEventListener("pointermove", this._aoMoverPonteiro);
      window.addEventListener("pointerup", this._aoSoltarPonteiro);
      window.addEventListener("pointercancel", this._aoSoltarPonteiro);
    });
  }

  private readonly _aoMoverPonteiro = (evento: PointerEvent): void => {
    if (!this._arrastandoMira) {
      return;
    }
    this.atualizarDesenhoMira(evento.clientX, evento.clientY);
  };

  private readonly _aoSoltarPonteiro = (evento: PointerEvent): void => {
    if (!this._arrastandoMira) {
      return;
    }

    this.atualizarDesenhoMira(evento.clientX, evento.clientY);
    const alvoEscolhido = this._alvoSobMira;

    this._arrastandoMira = false;
    window.removeEventListener("pointermove", this._aoMoverPonteiro);
    window.removeEventListener("pointerup", this._aoSoltarPonteiro);
    window.removeEventListener("pointercancel", this._aoSoltarPonteiro);

    this.ocultarMira();

    if (alvoEscolhido) {
      this.executarAcaoComMira(alvoEscolhido);
    }
  };

  private atualizarDesenhoMira(clientX: number, clientY: number): void {
    if (
      !this._palcoEl ||
      !this._jogadorCardEl ||
      !this._linhaMira ||
      !this._anelMira
    ) {
      return;
    }

    const rectPalco = this._palcoEl.getBoundingClientRect();
    const spriteJogador =
      this._jogadorCardEl.querySelector<HTMLElement>(".sprite-personagem") ??
      this._jogadorCardEl;
    const rectOrigem = spriteJogador.getBoundingClientRect();

    const origemX = rectOrigem.left + rectOrigem.width / 2 - rectPalco.left;
    const origemY = rectOrigem.top + rectOrigem.height / 2 - rectPalco.top;
    const destinoX = clientX - rectPalco.left;
    const destinoY = clientY - rectPalco.top;

    this._linhaMira.setAttribute("x1", String(origemX));
    this._linhaMira.setAttribute("y1", String(origemY));
    this._linhaMira.setAttribute("x2", String(destinoX));
    this._linhaMira.setAttribute("y2", String(destinoY));
    this._linhaMira.setAttribute("visibility", "visible");

    this._anelMira.setAttribute("cx", String(destinoX));
    this._anelMira.setAttribute("cy", String(destinoY));
    this._anelMira.setAttribute("visibility", "visible");

    this.atualizarAlvoTravado(clientX, clientY);
  }

  private atualizarAlvoTravado(clientX: number, clientY: number): void {
    if (!this._modoDuelo) {
      return;
    }

    let encontrado: Personagem | null = null;
    const modo = this._modoDuelo;
    const ehAutocura =
      this._acaoSelecionada === "HABILIDADE_ESPECIAL" &&
      modo.jogador.tipoHabilidadeEspecial === "DEFENSIVA_CURA";

    // Permite soltar sobre um inimigo vivo apenas para ações ofensivas
    for (const [inimigo, card] of this._inimigoCardsMap.entries()) {
      card.classList.remove("alvo-travado");
      if (ehAutocura || !inimigo.estaVivo()) {
        continue;
      }
      if (this.pontoDentroDoElemento(clientX, clientY, card)) {
        encontrado = inimigo;
        card.classList.add("alvo-travado");
      }
    }

    // Se ação for habilidade defensiva/cura, permite mirar apenas no próprio jogador
    if (this._jogadorCardEl) {
      this._jogadorCardEl.classList.remove("alvo-travado");
      if (
        !encontrado &&
        ehAutocura &&
        this.pontoDentroDoElemento(clientX, clientY, this._jogadorCardEl)
      ) {
        encontrado = modo.jogador;
        this._jogadorCardEl.classList.add("alvo-travado");
      }
    }

    this._alvoSobMira = encontrado;
    if (this._anelMira) {
      this._anelMira.classList.toggle("travado", encontrado !== null);
    }
  }

  private pontoDentroDoElemento(
    x: number,
    y: number,
    el: HTMLElement
  ): boolean {
    const rect = el.getBoundingClientRect();
    return x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom;
  }

  private ocultarMira(): void {
    if (this._linhaMira) {
      this._linhaMira.setAttribute("visibility", "hidden");
    }
    if (this._anelMira) {
      this._anelMira.setAttribute("visibility", "hidden");
      this._anelMira.classList.remove("travado");
    }
    this._jogadorCardEl?.classList.remove("alvo-travado");
    for (const card of this._inimigoCardsMap.values()) {
      card.classList.remove("alvo-travado");
    }
    this._alvoSobMira = null;
  }

  private executarAcaoComMira(alvo: Personagem): void {
    if (!this._modoDuelo || this._bloqueado) {
      return;
    }

    const modo = this._modoDuelo;

    try {
      const resultado = modo.executarAcaoJogador(this._acaoSelecionada, alvo);
      this.aplicarAnimacaoImpacto(alvo);
      this.atualizarTodasAsBarras();
      this.registrarLog(resultado.descricao);

      if (modo.finalizado) {
        this.exibirBannerFinal(modo.vencedor === "JOGADOR");
        return;
      }

      this._bloqueado = true;
      const atrasoTurnoInimigoMs = Math.round(700 / this._velocidade);
      this._timerInimigo = window.setTimeout(() => {
        this._timerInimigo = null;
        this.processarTurnoInimigos();
      }, atrasoTurnoInimigoMs);
    } catch (erro: unknown) {
      this.exibirErro(erro);
    }
  }

  private processarTurnoInimigos(): void {
    if (!this._modoDuelo || this._modoDuelo.finalizado) {
      this._bloqueado = false;
      return;
    }

    try {
      const resultados = this._modoDuelo.executarTurnoInimigos();
      for (const res of resultados) {
        this.aplicarAnimacaoImpacto(res.alvo);
        this.registrarLog(res.descricao);
      }
      this.atualizarTodasAsBarras();

      if (this._modoDuelo.finalizado) {
        this.exibirBannerFinal(this._modoDuelo.vencedor === "JOGADOR");
      }
    } catch (erro: unknown) {
      this.exibirErro(erro);
    } finally {
      this._bloqueado = false;
    }
  }

  private aplicarAnimacaoImpacto(alvo: Personagem): void {
    const card =
      this._modoDuelo && alvo === this._modoDuelo.jogador
        ? this._jogadorCardEl
        : this._inimigoCardsMap.get(alvo) ?? null;

    if (!card) {
      return;
    }

    card.classList.remove("impacto-ativo");
    // Reinicia a animação CSS quando disparos consecutivos atingem o mesmo alvo.
    void card.offsetWidth;
    card.classList.add("impacto-ativo");
    const duracaoMs = Math.round(320 / this._velocidade);
    window.setTimeout(() => {
      card.classList.remove("impacto-ativo");
    }, duracaoMs);
  }

  private atualizarTodasAsBarras(): void {
    if (!this._modoDuelo) {
      return;
    }
    if (this._jogadorCardEl) {
      this.atualizarCardCombatente(this._jogadorCardEl, this._modoDuelo.jogador);
    }
    for (const [inimigo, card] of this._inimigoCardsMap.entries()) {
      this.atualizarCardCombatente(card, inimigo);
    }
  }

  private exibirBannerFinal(vitoria: boolean): void {
    if (!this._bannerFimEl) {
      return;
    }

    this._bloqueado = true;
    const banner = this._bannerFimEl;
    banner.hidden = false;
    banner.className = vitoria
      ? "banner-fim-batalha banner-vitoria"
      : "banner-fim-batalha banner-derrota";

    const titulo = document.createElement("h3");
    titulo.textContent = vitoria ? "Vitória na Arena!" : "Derrota na Arena";

    const subtitulo = document.createElement("p");
    subtitulo.textContent = vitoria
      ? "Todos os adversários foram derrotados."
      : "Seu personagem caiu em combate.";

    const acoes = document.createElement("div");
    acoes.className = "banner-acoes";

    const btnRevanche = document.createElement("button");
    btnRevanche.type = "button";
    btnRevanche.className = "btn-menu";
    btnRevanche.textContent = "Jogar Novamente";
    btnRevanche.addEventListener("click", () => {
      if (this._ultimaFabricaJogador) {
        this.iniciarBatalha(this._ultimaFabricaJogador);
      } else {
        this.montarSelecaoClasse();
      }
    });

    const btnMenu = document.createElement("button");
    btnMenu.type = "button";
    btnMenu.className = "btn-secundario";
    btnMenu.textContent = "Voltar aos Modos";
    btnMenu.addEventListener("click", () => {
      this.desmontar();
      this._aoVoltarMenu();
    });

    acoes.append(btnRevanche, btnMenu);
    banner.replaceChildren(titulo, subtitulo, acoes);
  }

  private atualizarTextoDica(): void {
    if (!this._dicaMiraEl || !this._modoDuelo) {
      return;
    }
    const jogador = this._modoDuelo.jogador;
    if (this._acaoSelecionada === "ATAQUE_BASICO") {
      this._dicaMiraEl.textContent =
        "Ataque Básico selecionado — arraste do seu personagem até o inimigo alvo.";
      return;
    }

    const resumo = jogador.obterResumoHabilidade();
    const alvoTexto =
      resumo.tipo === "DEFENSIVA_CURA"
        ? "arraste ou solte sobre o próprio personagem para usar"
        : "arraste do seu personagem até o inimigo alvo";
    this._dicaMiraEl.textContent = `${resumo.nome}: ${resumo.descricao} (${alvoTexto}).`;
  }

  private registrarLog(mensagem: string): void {
    if (!this._logListaEl) {
      return;
    }
    const item = document.createElement("li");
    item.textContent = mensagem;
    this._logListaEl.prepend(item);
  }

  private exibirErro(erro: unknown): void {
    if (!this._erroBatalhaEl) {
      return;
    }
    const mensagem =
      erro instanceof Error ? `${erro.name}: ${erro.message}` : "Erro inesperado na batalha.";
    this._erroBatalhaEl.textContent = mensagem;
    this._erroBatalhaEl.hidden = false;
  }

  private limparErro(): void {
    if (!this._erroBatalhaEl) {
      return;
    }
    this._erroBatalhaEl.hidden = true;
    this._erroBatalhaEl.textContent = "";
  }

  private normalizarClasseCss(classe: string): string {
    return classe
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");
  }
}
