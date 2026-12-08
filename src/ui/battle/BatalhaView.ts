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
import {
  CatalogoAtaquesDungeon,
} from "../../domain/dungeon/AtaquesDungeon.js";
import { ProgressaoJogador } from "../../domain/dungeon/ProgressaoJogador.js";
import { obterSpriteInimigo } from "../dungeon/spritesInimigos.js";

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
  private _progressaoDungeon: ProgressaoJogador | null = null;
  private _aoFinalizarDungeon: ((vitoria: boolean) => void) | null = null;
  private _encontroBoss = false;
  private _recompensaAplicada = false;
  private _modoAutomaticoAtivo = false;
  private _aoAlternarModoAutomatico: ((ativo: boolean) => void) | null = null;
  private _timerAutomatico: number | null = null;
  private _botoesAcao = new Map<TipoAcaoJogador, HTMLButtonElement>();

  private _palcoEl: HTMLElement | null = null;
  private _svgMira: SVGSVGElement | null = null;
  private _linhaMira: SVGLineElement | null = null;
  private _anelMira: SVGCircleElement | null = null;
  private _jogadorCardEl: HTMLElement | null = null;
  private _aliadoCardsMap = new Map<Personagem, HTMLElement>();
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
    this._progressaoDungeon = null;
    this._aoFinalizarDungeon = null;
    this._encontroBoss = false;
    this._modoAutomaticoAtivo = false;
    this._aoAlternarModoAutomatico = null;
    this.iniciarBatalha(fabricaJogador);
  }

  /** Inicia um encontro preservando a instância, aliados e progressão do herói explorador. */
  iniciarCombateDungeon(
    jogador: Personagem,
    inimigos: Personagem[],
    progressao: ProgressaoJogador,
    aoFinalizar: (vitoria: boolean) => void,
    encontroBoss: boolean = false,
    modoAutomaticoInicial: boolean = false,
    aoAlternarModoAutomatico?: (ativo: boolean) => void
  ): void {
    this.limparTimersEListeners();
    this._origem = "dungeon";
    this._ultimaFabricaJogador = null;
    this._progressaoDungeon = progressao;
    this._aoFinalizarDungeon = aoFinalizar;
    this._encontroBoss = encontroBoss;
    this._recompensaAplicada = false;
    this._modoAutomaticoAtivo = modoAutomaticoInicial;
    this._aoAlternarModoAutomatico = aoAlternarModoAutomatico ?? null;
    this._acaoSelecionada = "ATAQUE_BASICO";
    this._modoDuelo = new ModoDuelo(
      jogador,
      inimigos,
      undefined,
      progressao.aliadosVivos
    );
    this.renderizarArena();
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
    this._progressaoDungeon = null;
    this._aoFinalizarDungeon = null;
    this._aoAlternarModoAutomatico = null;
    this._modoAutomaticoAtivo = false;
    this._aliadoCardsMap.clear();
    this._botoesAcao.clear();
  }

  private limparTimersEListeners(): void {
    if (this._timerInimigo !== null) {
      window.clearTimeout(this._timerInimigo);
      this._timerInimigo = null;
    }
    if (this._timerAutomatico !== null) {
      window.clearTimeout(this._timerAutomatico);
      this._timerAutomatico = null;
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
    this._encontroBoss = false;
    this._recompensaAplicada = false;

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
    titulo.textContent = this._encontroBoss
      ? "Batalha Final — Anjo Boss"
      : this._origem === "dungeon"
        ? "Encontro na Dungeon"
        : "Arena de Combate";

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

    controlesTopo.append(btnVelocidade);

    if (this._origem === "dungeon") {
      const btnAuto = document.createElement("button");
      btnAuto.type = "button";
      btnAuto.id = "btn-batalha-automatico";
      btnAuto.className = "btn-velocidade";
      btnAuto.textContent = `Modo Automático: ${this._modoAutomaticoAtivo ? "ON" : "OFF"}`;
      btnAuto.setAttribute("aria-pressed", String(this._modoAutomaticoAtivo));
      btnAuto.addEventListener("click", () => {
        this._modoAutomaticoAtivo = !this._modoAutomaticoAtivo;
        btnAuto.textContent = `Modo Automático: ${this._modoAutomaticoAtivo ? "ON" : "OFF"}`;
        btnAuto.setAttribute("aria-pressed", String(this._modoAutomaticoAtivo));
        this._aoAlternarModoAutomatico?.(this._modoAutomaticoAtivo);
        if (this._modoAutomaticoAtivo && !this._bloqueado && !modo.finalizado) {
          this.agendarTurnoAutomaticoJogador();
        }
      });
      controlesTopo.append(btnAuto);
    }

    controlesTopo.append(btnVoltar);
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

    this._aliadoCardsMap.clear();
    for (const aliado of modo.aliados) {
      const cardAliado = this.criarCardCombatente(aliado, true, true);
      this._aliadoCardsMap.set(aliado, cardAliado);
      colunaJogador.append(cardAliado);
    }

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

    // Cinco ataques da Dungeon mais o comportamento especial exclusivo da classe.
    const painelAcoes = document.createElement("div");
    painelAcoes.className = "painel-acoes";

    const grupoBotoes = document.createElement("div");
    grupoBotoes.className =
      this._origem === "dungeon" ? "acoes-botoes acoes-dungeon" : "acoes-botoes";
    this._botoesAcao.clear();

    const dica = document.createElement("p");
    dica.className = "dica-mira";
    this._dicaMiraEl = dica;

    const atualizarSelecaoAcao = (novaAcao: TipoAcaoJogador): void => {
      this._acaoSelecionada = novaAcao;
      for (const [id, botao] of this._botoesAcao.entries()) {
        botao.classList.toggle("ativo", id === novaAcao);
        botao.setAttribute("aria-pressed", String(id === novaAcao));
      }
      this.atualizarTextoDica();
    };

    const adicionarBotao = (
      id: TipoAcaoJogador,
      nome: string,
      custo: number,
      descricao: string
    ): void => {
      const botao = document.createElement("button");
      botao.type = "button";
      botao.className = "btn-acao";
      botao.dataset.acao = id;
      botao.title = descricao;
      botao.setAttribute("aria-pressed", "false");

      const nomeEl = document.createElement("strong");
      nomeEl.className = "acao-nome";
      nomeEl.textContent = nome;
      const custoEl = document.createElement("span");
      custoEl.className = "acao-custo";
      custoEl.textContent = custo === 0 ? "Sem custo" : `${custo} mana`;
      const descricaoEl = document.createElement("span");
      descricaoEl.className = "acao-descricao";
      descricaoEl.textContent = descricao;
      botao.append(nomeEl, custoEl, descricaoEl);
      botao.addEventListener("click", () => atualizarSelecaoAcao(id));
      this._botoesAcao.set(id, botao);
      grupoBotoes.append(botao);
    };

    if (this._origem === "dungeon") {
      const nivelAtual = this._progressaoDungeon?.nivel ?? 1;
      for (const ataque of CatalogoAtaquesDungeon.listarDesbloqueados(nivelAtual)) {
        adicionarBotao(ataque.id, ataque.nome, ataque.custo, ataque.descricao);
      }
      adicionarBotao(
        "HABILIDADE_ESPECIAL",
        resumoHab.nome,
        resumoHab.custo,
        resumoHab.descricao
      );
      const proximo = CatalogoAtaquesDungeon.proximoDesbloqueio(nivelAtual);
      if (proximo) {
        dica.dataset.proximoDesbloqueio = `Próxima habilidade no Nv. ${proximo.nivelMinimo}: ${proximo.nome}.`;
      }
    } else {
      adicionarBotao("ATAQUE_BASICO", "Ataque Básico", 0, "Ataque físico sem custo.");
      adicionarBotao(
        "HABILIDADE_ESPECIAL",
        resumoHab.nome,
        resumoHab.custo,
        resumoHab.descricao
      );
    }

    atualizarSelecaoAcao(this._acaoSelecionada);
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
    this.atualizarEstadoBotoes();

    if (this._origem === "dungeon" && this._modoAutomaticoAtivo) {
      this.agendarTurnoAutomaticoJogador();
    }
  }

  private criarCardCombatente(
    personagem: Personagem,
    ehJogador: boolean,
    ehAliado: boolean = false
  ): HTMLElement {
    const card = document.createElement("article");
    card.className = ehAliado
      ? "combatente-card combatente-aliado"
      : ehJogador
        ? "combatente-card combatente-jogador"
        : "combatente-card combatente-inimigo";

    const sprite = document.createElement("div");
    sprite.className = `sprite-personagem sprite-${this.normalizarClasseCss(
      personagem.classe
    )}`;

    const imagem = document.createElement("img");
    imagem.className = "combatente-sprite-img";
    imagem.src = ehJogador
      ? `./personagens/${this.normalizarClasseCss(personagem.classe)}.png`
      : obterSpriteInimigo(personagem);
    imagem.alt = `Sprite de ${personagem.nome}`;
    imagem.draggable = false;
    sprite.append(imagem);

    const info = document.createElement("div");
    info.className = "combatente-info";

    const nome = document.createElement("strong");
    nome.className = "combatente-nome";
    nome.textContent = personagem.nome;

    const classeTag = document.createElement("span");
    classeTag.className = "combatente-classe";
    const nivelTexto =
      ehJogador && this._progressaoDungeon
        ? ` · Nv. ${this._progressaoDungeon.nivel}${ehAliado ? " · Aliado" : ""}`
        : "";
    classeTag.textContent = `${personagem.classe}${nivelTexto} · ATQ ${personagem.ataque} · DEF ${personagem.defesa}`;

    const barraVida = this.criarBarraStatus(
      "Vida",
      personagem.vida,
      personagem.vidaMaxima,
      "vida"
    );
    const barraEnergia = this.criarBarraStatus(
      "Mana",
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

    const classeTag = card.querySelector<HTMLElement>(".combatente-classe");
    if (classeTag) {
      const ehJogador = card.classList.contains("combatente-jogador");
      const ehAliado = card.classList.contains("combatente-aliado");
      const nivelTexto =
        (ehJogador || ehAliado) && this._progressaoDungeon
          ? ` · Nv. ${this._progressaoDungeon.nivel}${ehAliado ? " · Aliado" : ""}`
          : "";
      classeTag.textContent = `${personagem.classe}${nivelTexto} · ATQ ${personagem.ataque} · DEF ${personagem.defesa}`;
    }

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

  private agendarTurnoAutomaticoJogador(): void {
    if (
      !this._modoDuelo ||
      this._modoDuelo.finalizado ||
      !this._modoAutomaticoAtivo ||
      this._bloqueado
    ) {
      return;
    }

    this._bloqueado = true;
    const atrasoMs = Math.round(420 / this._velocidade);
    this._timerAutomatico = window.setTimeout(() => {
      this._timerAutomatico = null;
      if (!this._modoDuelo || this._modoDuelo.finalizado) {
        this._bloqueado = false;
        return;
      }
      try {
        const nivel = this._progressaoDungeon?.nivel ?? 1;
        const resultado = this._modoDuelo.executarAcaoAutomaticaJogador(nivel);
        this.aplicarAnimacaoImpacto(resultado.alvo);
        this.atualizarTodasAsBarras();
        this.registrarLog(`[Auto] ${resultado.descricao}`);

        if (this._modoDuelo.finalizado) {
          this.exibirBannerFinal(this._modoDuelo.vencedor === "JOGADOR");
          return;
        }
        this.agendarTurnosAliadosEInimigos();
      } catch (erro: unknown) {
        this._bloqueado = false;
        this.exibirErro(erro);
      }
    }, atrasoMs);
  }

  private agendarTurnosAliadosEInimigos(): void {
    if (!this._modoDuelo || this._modoDuelo.finalizado) {
      this._bloqueado = false;
      return;
    }

    this._bloqueado = true;
    const atrasoMs = Math.round(620 / this._velocidade);
    this._timerInimigo = window.setTimeout(() => {
      this._timerInimigo = null;
      this.processarTurnoAliadosEInimigos();
    }, atrasoMs);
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

      this.agendarTurnosAliadosEInimigos();
    } catch (erro: unknown) {
      this.exibirErro(erro);
    }
  }

  private processarTurnoAliadosEInimigos(): void {
    if (!this._modoDuelo || this._modoDuelo.finalizado) {
      this._bloqueado = false;
      return;
    }

    try {
      if (this._modoDuelo.aliados.length > 0) {
        const resultadosAliados = this._modoDuelo.executarTurnoAliados();
        for (const res of resultadosAliados) {
          this.aplicarAnimacaoImpacto(res.alvo);
          this.registrarLog(`[Aliado] ${res.descricao}`);
        }
        this.atualizarTodasAsBarras();
        if (this._modoDuelo.finalizado) {
          this.exibirBannerFinal(this._modoDuelo.vencedor === "JOGADOR");
          return;
        }
      }

      const resultadosInimigos = this._modoDuelo.executarTurnoInimigos();
      for (const res of resultadosInimigos) {
        this.aplicarAnimacaoImpacto(res.alvo);
        this.registrarLog(res.descricao);
      }
      this.atualizarTodasAsBarras();

      if (this._modoDuelo.finalizado) {
        this.exibirBannerFinal(this._modoDuelo.vencedor === "JOGADOR");
        return;
      }

      this._bloqueado = false;
      if (this._origem === "dungeon" && this._modoAutomaticoAtivo) {
        this.agendarTurnoAutomaticoJogador();
      }
    } catch (erro: unknown) {
      this._bloqueado = false;
      this.exibirErro(erro);
    }
  }

  private aplicarAnimacaoImpacto(alvo: Personagem): void {
    const card =
      this._modoDuelo && alvo === this._modoDuelo.jogador
        ? this._jogadorCardEl
        : this._aliadoCardsMap.get(alvo) ?? this._inimigoCardsMap.get(alvo) ?? null;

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
    for (const [aliado, card] of this._aliadoCardsMap.entries()) {
      this.atualizarCardCombatente(card, aliado);
    }
    for (const [inimigo, card] of this._inimigoCardsMap.entries()) {
      this.atualizarCardCombatente(card, inimigo);
    }
    this.atualizarEstadoBotoes();
  }

  private atualizarEstadoBotoes(): void {
    const jogador = this._modoDuelo?.jogador;
    if (!jogador) {
      return;
    }
    try {
      for (const [id, botao] of this._botoesAcao.entries()) {
        const custo =
          id === "HABILIDADE_ESPECIAL"
            ? jogador.custoHabilidadeEspecial
            : CatalogoAtaquesDungeon.obter(id).custo;
        const semMana = jogador.energia < custo;
        botao.classList.toggle("sem-mana", semMana);
        botao.setAttribute(
          "aria-label",
          `${botao.querySelector(".acao-nome")?.textContent ?? id}, custo ${custo} mana${semMana ? ", mana insuficiente" : ""}`
        );
      }
    } catch (erro: unknown) {
      this.exibirErro(erro);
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
    const subtitulo = document.createElement("p");
    const acoes = document.createElement("div");
    acoes.className = "banner-acoes";

    if (this._origem === "dungeon") {
      titulo.textContent = vitoria
        ? this._encontroBoss
          ? "Anjo Boss derrotado!"
          : "Inimigo derrotado!"
        : "O herói caiu na Dungeon";

      let mensagem = "Seu personagem caiu em combate.";
      if (vitoria && this._progressaoDungeon && !this._recompensaAplicada) {
        const experiencia = this._encontroBoss ? 500 : 120;
        const ouroGanho = this._encontroBoss
          ? 250
          : 35 + this._progressaoDungeon.nivel * 2;
        this._progressaoDungeon.adicionarOuro(ouroGanho);
        const resultado = this._progressaoDungeon.adicionarExperiencia(experiencia);
        this._recompensaAplicada = true;
        mensagem = `+${experiencia} XP · +${ouroGanho} Ouro · Nível ${resultado.nivelAtual}`;
        if (resultado.niveisGanhos > 0) {
          mensagem += ` · +${resultado.niveisGanhos} nível(is)!`;
        }
        if (resultado.desbloqueouLoja !== null) {
          mensagem += ` · Loja Nv. ${resultado.desbloqueouLoja} liberada!`;
        }
        if (resultado.desbloqueouAliado !== null) {
          mensagem += ` · Recrutamento de Aliado (Nv. ${resultado.desbloqueouAliado}) liberado!`;
        }
        if (resultado.atingiuNivelMaximo) {
          mensagem += " · Nível máximo (99) alcançado!";
        }
        this.atualizarTodasAsBarras();
      } else if (vitoria) {
        mensagem = "Todos os adversários foram derrotados.";
      }
      subtitulo.textContent = mensagem;

      const btnContinuar = document.createElement("button");
      btnContinuar.type = "button";
      btnContinuar.className = "btn-menu";
      btnContinuar.textContent = vitoria ? "Continuar Exploração" : "Voltar aos Modos";
      btnContinuar.addEventListener("click", () => {
        this._aoFinalizarDungeon?.(vitoria);
      });
      acoes.append(btnContinuar);

      if (vitoria && this._modoAutomaticoAtivo) {
        const atrasoAutoRetorno = Math.round(700 / this._velocidade);
        this._timerAutomatico = window.setTimeout(() => {
          this._timerAutomatico = null;
          this._aoFinalizarDungeon?.(true);
        }, atrasoAutoRetorno);
      }
    } else {
      titulo.textContent = vitoria ? "Vitória na Arena!" : "Derrota na Arena";
      subtitulo.textContent = vitoria
        ? "Todos os adversários foram derrotados."
        : "Seu personagem caiu em combate.";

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
      acoes.append(btnRevanche);
    }

    const btnMenu = document.createElement("button");
    btnMenu.type = "button";
    btnMenu.className = "btn-secundario";
    btnMenu.textContent = "Voltar aos Modos";
    btnMenu.addEventListener("click", () => {
      this.desmontar();
      this._aoVoltarMenu();
    });

    acoes.append(btnMenu);
    banner.replaceChildren(titulo, subtitulo, acoes);
  }

  private atualizarTextoDica(): void {
    if (!this._dicaMiraEl || !this._modoDuelo) {
      return;
    }
    const jogador = this._modoDuelo.jogador;
    const extra = this._dicaMiraEl.dataset.proximoDesbloqueio
      ? ` · ${this._dicaMiraEl.dataset.proximoDesbloqueio}`
      : "";
    if (this._acaoSelecionada === "ATAQUE_BASICO") {
      this._dicaMiraEl.textContent =
        `Ataque Básico selecionado — arraste do seu personagem até o inimigo alvo.${extra}`;
      return;
    }
    if (this._acaoSelecionada !== "HABILIDADE_ESPECIAL") {
      try {
        const ataque = CatalogoAtaquesDungeon.obter(this._acaoSelecionada);
        this._dicaMiraEl.textContent = `${ataque.nome}: ${ataque.descricao} Custo: ${ataque.custo} mana. Arraste do herói até o inimigo.${extra}`;
      } catch (erro: unknown) {
        this.exibirErro(erro);
      }
      return;
    }

    const resumo = jogador.obterResumoHabilidade();
    const alvoTexto =
      resumo.tipo === "DEFENSIVA_CURA"
        ? "arraste ou solte sobre o próprio personagem para usar"
        : "arraste do seu personagem até o inimigo alvo";
    this._dicaMiraEl.textContent = `${resumo.nome}: ${resumo.descricao} (${alvoTexto}).${extra}`;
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
