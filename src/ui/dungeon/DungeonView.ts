import { Personagem } from "../../domain/base/Personagem.js";
import {
  Arqueiro,
  Clerigo,
  Guerreiro,
  Mago,
  Paladino,
} from "../../domain/classes/index.js";
import {
  AnjoBoss,
  Coordenada,
  DificuldadeDungeon,
  ExploracaoDungeon,
  LojaDungeon,
  ProgressaoJogador,
} from "../../domain/dungeon/index.js";
import { BatalhaView } from "../battle/BatalhaView.js";
import { ProgressoStorage } from "../storage/ProgressoStorage.js";
import { LojaView } from "./LojaView.js";

/** Tela Canvas da exploração, com câmera, névoa e transição para os encontros. */
export class DungeonView {
  private static readonly _larguraViewport = 1000;
  private static readonly _alturaViewport = 562;
  private static readonly _raioLuzAtual = 190;
  private static readonly _caminhosSprites = [
    "./inimigos/soldadinho_goblin.png",
    "./inimigos/arqueiro_goblin.png",
    "./inimigos/bruxa.png",
    "./inimigos/gigante.png",
    "./inimigos/anjo_boss.png",
  ];

  private readonly _container: HTMLElement;
  private readonly _aoVoltarModos: () => void;
  private readonly _aoTentarNovamente?: (modoAutomaticoAtivo: boolean) => void;
  private readonly _teclasPressionadas = new Set<string>();
  private readonly _heroi: Personagem;
  private readonly _progressao: ProgressaoJogador;
  private readonly _exploracao: ExploracaoDungeon;
  private readonly _loja: LojaDungeon;
  private readonly _imagensInimigos = new Map<string, HTMLImageElement>();

  private _telaExploracao: HTMLElement | null = null;
  private _canvas: HTMLCanvasElement | null = null;
  private _contexto: CanvasRenderingContext2D | null = null;
  private _canvasNevoa: HTMLCanvasElement | null = null;
  private _contextoNevoa: CanvasRenderingContext2D | null = null;
  private _imagemMapa: HTMLImageElement | null = null;
  private _idFrame: number | null = null;
  private _ultimoTimestamp = 0;
  private _recursosProntos = false;
  private _emBatalha = false;
  private _emLoja = false;
  private _modoAutomaticoAtivo = false;
  private _indiceDirecaoAutoFarm = 0;
  private _tempoDirecaoAutoFarm = 0;
  private _batalhaView: BatalhaView | null = null;
  private _lojaView: LojaView | null = null;
  private _hudNivel: HTMLElement | null = null;
  private _hudXpTexto: HTMLElement | null = null;
  private _hudXpPreenchimento: HTMLElement | null = null;
  private _hudVida: HTMLElement | null = null;
  private _hudMana: HTMLElement | null = null;
  private _hudOuro: HTMLElement | null = null;
  private _hudAliados: HTMLElement | null = null;
  private _btnIndicadorLoja: HTMLButtonElement | null = null;
  private _btnModoAutomatico: HTMLButtonElement | null = null;
  private _painelAliado: HTMLElement | null = null;
  private _status: HTMLElement | null = null;
  private _erro: HTMLElement | null = null;

  private readonly _aoPressionarTecla = (evento: KeyboardEvent): void => {
    const tecla = evento.key.toLowerCase();
    const teclasMovimento = [
      "w",
      "a",
      "s",
      "d",
      "arrowup",
      "arrowdown",
      "arrowleft",
      "arrowright",
    ];
    if (teclasMovimento.includes(tecla)) {
      evento.preventDefault();
      this._teclasPressionadas.add(tecla);
    }
  };

  private readonly _aoSoltarTecla = (evento: KeyboardEvent): void => {
    this._teclasPressionadas.delete(evento.key.toLowerCase());
  };

  private readonly _aoPerderFoco = (): void => {
    this._teclasPressionadas.clear();
  };

  constructor(
    container: HTMLElement,
    fabricaHeroi: () => Personagem,
    dificuldade: DificuldadeDungeon,
    aoVoltarModos: () => void,
    aoTentarNovamente?: (modoAutomaticoAtivo: boolean) => void,
    modoAutomaticoInicial: boolean = false
  ) {
    this._container = container;
    this._aoVoltarModos = aoVoltarModos;
    this._aoTentarNovamente = aoTentarNovamente;
    this._modoAutomaticoAtivo = modoAutomaticoInicial;
    this._heroi = fabricaHeroi();
    this._progressao = new ProgressaoJogador(this._heroi);
    const progressoSalvo = ProgressoStorage.carregar(this._heroi.classe);
    if (progressoSalvo) {
      this._progressao.restaurarEstado(progressoSalvo);
    }
    this._exploracao = new ExploracaoDungeon(dificuldade, this._progressao);
    this._loja = new LojaDungeon();
  }

  montar(): void {
    this.desmontar();
    document.body.classList.add("em-dungeon");
    this._emBatalha = false;
    this._emLoja = false;

    const tela = document.createElement("section");
    tela.className = "dungeon-tela";
    tela.setAttribute("aria-label", `Modo Dungeon ${this._exploracao.mapa.dificuldade}`);

    const barraTopo = document.createElement("div");
    barraTopo.className = "dungeon-topo";
    const titulo = document.createElement("h2");
    titulo.className = "dungeon-titulo";
    titulo.textContent = `${this._exploracao.mapa.nome} · ${this._exploracao.mapa.dificuldade === "DIFICIL" ? "Difícil" : "Normal"}`;

    const controlesTopo = document.createElement("div");
    controlesTopo.className = "dungeon-controles-topo";

    const btnModoAuto = document.createElement("button");
    btnModoAuto.type = "button";
    btnModoAuto.id = "btn-dungeon-automatico";
    btnModoAuto.className = "btn-dungeon-acao";
    btnModoAuto.textContent = "Modo Automático: OFF";
    btnModoAuto.setAttribute("aria-pressed", "false");
    btnModoAuto.addEventListener("click", () => {
      this._modoAutomaticoAtivo = !this._modoAutomaticoAtivo;
      this.atualizarHud();
    });
    this._btnModoAutomatico = btnModoAuto;

    const btnIndicadorLoja = document.createElement("button");
    btnIndicadorLoja.type = "button";
    btnIndicadorLoja.id = "btn-dungeon-loja";
    btnIndicadorLoja.className = "btn-dungeon-loja";
    btnIndicadorLoja.disabled = true;
    btnIndicadorLoja.addEventListener("click", () => this.abrirLoja());
    this._btnIndicadorLoja = btnIndicadorLoja;

    const btnVoltar = document.createElement("button");
    btnVoltar.type = "button";
    btnVoltar.id = "btn-dungeon-voltar";
    btnVoltar.className = "btn-dungeon-voltar";
    btnVoltar.textContent = "Voltar aos Modos";
    btnVoltar.addEventListener("click", () => this._aoVoltarModos());

    controlesTopo.append(btnModoAuto, btnIndicadorLoja, btnVoltar);
    barraTopo.append(titulo, controlesTopo);

    const hud = document.createElement("div");
    hud.className = "dungeon-hud";
    this._hudNivel = this.criarIndicadorHud("Nível", "nivel");
    this._hudVida = this.criarIndicadorHud("Vida", "vida");
    this._hudMana = this.criarIndicadorHud("Mana", "mana");
    this._hudOuro = this.criarIndicadorHud("Ouro", "ouro");
    this._hudAliados = this.criarIndicadorHud("Aliados", "aliados");

    const xp = document.createElement("div");
    xp.className = "dungeon-xp";
    const xpTexto = document.createElement("span");
    xpTexto.className = "dungeon-xp-texto";
    this._hudXpTexto = xpTexto;
    const xpTrilho = document.createElement("div");
    xpTrilho.className = "dungeon-xp-trilho";
    const xpPreenchimento = document.createElement("div");
    xpPreenchimento.className = "dungeon-xp-preenchimento";
    this._hudXpPreenchimento = xpPreenchimento;
    xpTrilho.append(xpPreenchimento);
    xp.append(xpTexto, xpTrilho);
    hud.append(
      this._hudNivel,
      this._hudVida,
      this._hudMana,
      this._hudOuro,
      this._hudAliados,
      xp
    );

    const painelAliado = document.createElement("div");
    painelAliado.className = "dungeon-recrutamento";
    painelAliado.hidden = true;
    this._painelAliado = painelAliado;

    const palco = document.createElement("div");
    palco.className = "dungeon-palco";
    const canvas = document.createElement("canvas");
    canvas.id = "dungeon-canvas";
    canvas.className = "dungeon-canvas";
    canvas.width = DungeonView._larguraViewport;
    canvas.height = DungeonView._alturaViewport;
    canvas.tabIndex = 0;
    canvas.setAttribute(
      "aria-label",
      "Mapa da Dungeon: mova o quadrado com W A S D ou setas. A câmera acompanha o herói."
    );
    palco.append(canvas);

    const canvasNevoa = document.createElement("canvas");
    canvasNevoa.width = DungeonView._larguraViewport;
    canvasNevoa.height = DungeonView._alturaViewport;

    const status = document.createElement("p");
    status.className = "dungeon-status";
    status.setAttribute("role", "status");
    status.textContent = "Explore os corredores. A sala do chefe fica na extremidade oposta à entrada.";
    this._status = status;

    const legenda = document.createElement("p");
    legenda.className = "dungeon-dica";
    legenda.textContent =
      "WASD/setas: siga o caminho entre as paredes · encontros surpresa surgem pelo caminho · loja a cada 10 níveis.";

    const erro = document.createElement("div");
    erro.className = "alerta-erro dungeon-erro";
    erro.setAttribute("role", "alert");
    erro.hidden = true;
    this._erro = erro;

    tela.append(barraTopo, hud, painelAliado, erro, palco, status, legenda);
    this._container.replaceChildren(tela);
    this._telaExploracao = tela;
    this._canvas = canvas;
    this._contexto = canvas.getContext("2d");
    this._canvasNevoa = canvasNevoa;
    this._contextoNevoa = canvasNevoa.getContext("2d");

    this.atualizarHud();

    // No Modo Automático, sempre que a loja for liberada (a cada 10 níveis), entra, escolhe 1 item aleatório e volta a jogar.
    if (this._modoAutomaticoAtivo && this._progressao.lojaDisponivel) {
      this.abrirLoja();
      return;
    }

    this.adicionarListenersTeclado();
    this._ultimoTimestamp = performance.now();
    this.desenhar();
    this._idFrame = window.requestAnimationFrame(this.atualizarQuadro);
    void this.carregarRecursos();
  }

  private criarIndicadorHud(rotulo: string, tipo: string): HTMLElement {
    const indicador = document.createElement("div");
    indicador.className = "dungeon-indicador";
    indicador.dataset.indicador = tipo;
    const rotuloEl = document.createElement("span");
    rotuloEl.textContent = rotulo;
    const valor = document.createElement("strong");
    valor.textContent = "—";
    indicador.append(rotuloEl, valor);
    return indicador;
  }

  private async carregarRecursos(): Promise<void> {
    try {
      const carregarImagem = (caminho: string): Promise<HTMLImageElement> =>
        new Promise((resolve, reject) => {
          const imagem = new Image();
          imagem.onload = () => resolve(imagem);
          imagem.onerror = () => reject(new Error(`Não foi possível carregar o recurso: ${caminho}`));
          imagem.src = caminho;
        });

      const [mapa, ...sprites] = await Promise.all([
        carregarImagem(this._exploracao.mapa.caminhoImagem),
        ...DungeonView._caminhosSprites.map((caminho) => carregarImagem(caminho)),
      ]);
      this._imagemMapa = mapa;
      sprites.forEach((sprite, indice) => {
        this._imagensInimigos.set(DungeonView._caminhosSprites[indice], sprite);
      });
      this._recursosProntos = true;
      this.desenhar();
    } catch (erro: unknown) {
      this.exibirErro(erro);
    }
  }

  private adicionarListenersTeclado(): void {
    window.addEventListener("keydown", this._aoPressionarTecla);
    window.addEventListener("keyup", this._aoSoltarTecla);
    window.addEventListener("blur", this._aoPerderFoco);
  }

  private removerListenersTeclado(): void {
    window.removeEventListener("keydown", this._aoPressionarTecla);
    window.removeEventListener("keyup", this._aoSoltarTecla);
    window.removeEventListener("blur", this._aoPerderFoco);
    this._teclasPressionadas.clear();
  }

  private pausarExploracao(): void {
    if (this._idFrame !== null) {
      window.cancelAnimationFrame(this._idFrame);
      this._idFrame = null;
    }
    this.removerListenersTeclado();
  }

  desmontar(): void {
    this.pausarExploracao();
    this._batalhaView?.desmontar();
    this._batalhaView = null;
    this._lojaView?.desmontar();
    this._lojaView = null;
    this._canvas = null;
    this._contexto = null;
    this._canvasNevoa = null;
    this._contextoNevoa = null;
    this._telaExploracao = null;
    this._recursosProntos = false;
    document.body.classList.remove("em-dungeon");
  }

  obterPosicaoAtual(): Coordenada {
    return this._exploracao.movimento.posicao;
  }

  private readonly atualizarQuadro = (timestamp: number): void => {
    if (!this._canvas || this._emBatalha || this._emLoja) {
      return;
    }

    const deltaSegundos = Math.max(0, (timestamp - this._ultimoTimestamp) / 1000);
    this._ultimoTimestamp = timestamp;

    try {
      if (this._recursosProntos && !this._exploracao.bossDerrotado) {
        let { eixoX, eixoY } = this.lerDirecaoTeclado();
        const controleManual = eixoX !== 0 || eixoY !== 0;

        if (!controleManual && this._modoAutomaticoAtivo) {
          const autoDir = this.calcularDirecaoAutoFarm(deltaSegundos);
          eixoX = autoDir.eixoX;
          eixoY = autoDir.eixoY;
        }

        const resultado = this._exploracao.mover(eixoX, eixoY, deltaSegundos);

        if (!controleManual && this._modoAutomaticoAtivo && resultado.distanciaPercorrida < 0.5) {
          this._indiceDirecaoAutoFarm = (this._indiceDirecaoAutoFarm + 1) % 4;
          this._tempoDirecaoAutoFarm = 0;
        }

        if (resultado.bossAcionado) {
          this.iniciarBoss();
          return;
        }
        if (resultado.encontroSurpresa) {
          this.iniciarEncontroSurpresa(resultado.encontroSurpresa);
          return;
        }
      }
      this.desenhar();
      this._idFrame = window.requestAnimationFrame(this.atualizarQuadro);
    } catch (erro: unknown) {
      this.exibirErro(erro);
      this._idFrame = window.requestAnimationFrame(this.atualizarQuadro);
    }
  };

  private retomarExploracaoAposFalha(erro: unknown): void {
    this._batalhaView?.desmontar();
    this._batalhaView = null;
    this._lojaView = null;
    this._emBatalha = false;
    this._emLoja = false;
    document.body.classList.add("em-dungeon");
    if (this._telaExploracao) {
      this._container.replaceChildren(this._telaExploracao);
    }
    this.exibirErro(erro);
    this.adicionarListenersTeclado();
    this._ultimoTimestamp = performance.now();
    this.desenhar();
    if (this._idFrame === null) {
      this._idFrame = window.requestAnimationFrame(this.atualizarQuadro);
    }
  }

  private iniciarEncontroSurpresa(inimigo: Personagem): void {
    try {
      this.pausarExploracao();
      if (this._status) {
        this._status.textContent = `Emboscada surpresa! ${inimigo.nome} bloqueou o caminho!`;
      }
      const batalha = new BatalhaView(this._container, this._aoVoltarModos);
      batalha.iniciarCombateDungeon(
        this._heroi,
        [inimigo],
        this._progressao,
        (vitoria) => this.finalizarEncontro(vitoria, false),
        false,
        this._modoAutomaticoAtivo,
        (ativo) => {
          this._modoAutomaticoAtivo = ativo;
        }
      );
      this._batalhaView = batalha;
      this._emBatalha = true;
    } catch (erro: unknown) {
      this.retomarExploracaoAposFalha(erro);
    }
  }

  private iniciarBoss(): void {
    try {
      this.pausarExploracao();
      const boss = new AnjoBoss(this._exploracao.mapa.dificuldade);
      const batalha = new BatalhaView(this._container, this._aoVoltarModos);
      batalha.iniciarCombateDungeon(
        this._heroi,
        [boss],
        this._progressao,
        (vitoria) => this.finalizarEncontro(vitoria, true),
        true,
        this._modoAutomaticoAtivo,
        (ativo) => {
          this._modoAutomaticoAtivo = ativo;
        }
      );
      this._batalhaView = batalha;
      this._emBatalha = true;
    } catch (erro: unknown) {
      this.retomarExploracaoAposFalha(erro);
    }
  }

  private abrirLoja(): void {
    const nivelLoja = this._progressao.nivelLojaDisponivel;
    if (nivelLoja === null || this._emBatalha) {
      return;
    }

    try {
      this.pausarExploracao();
      const lojaView = new LojaView(
        this._container,
        this._heroi,
        this._progressao,
        this._loja,
        nivelLoja,
        () => this.fecharLoja(),
        this._modoAutomaticoAtivo
      );
      lojaView.montar();
      this._lojaView = lojaView;
      this._emLoja = true;
    } catch (erro: unknown) {
      this.retomarExploracaoAposFalha(erro);
    }
  }

  private fecharLoja(): void {
    this._lojaView = null;
    this._emLoja = false;
    ProgressoStorage.salvar(this._heroi.classe, this._progressao.exportarEstado());
    document.body.classList.add("em-dungeon");
    if (this._telaExploracao) {
      this._container.replaceChildren(this._telaExploracao);
    }
    if (this._status) {
      this._status.textContent = "Compras concluídas na Loja! Continue explorando os corredores.";
    }
    this.atualizarHud();

    // No Modo Automático, sempre que a loja for liberada (a cada 10 níveis), entra, escolhe 1 item aleatório e volta a jogar.
    if (this._modoAutomaticoAtivo && this._progressao.lojaDisponivel) {
      this.abrirLoja();
      return;
    }

    this.adicionarListenersTeclado();
    this._ultimoTimestamp = performance.now();
    this.desenhar();
    this._idFrame = window.requestAnimationFrame(this.atualizarQuadro);
  }

  private finalizarEncontro(vitoria: boolean, boss: boolean): void {
    this._batalhaView?.desmontar();
    this._batalhaView = null;
    if (!vitoria) {
      ProgressoStorage.salvar(this._heroi.classe, this._progressao.exportarEstado());
      if (this._aoTentarNovamente) {
        this._aoTentarNovamente(this._modoAutomaticoAtivo);
      } else {
        this._aoVoltarModos();
      }
      return;
    }

    // Ao vencer uma luta na Dungeon, a vida do herói (e dos aliados vivos) volta a 100%.
    this._heroi.restaurarVidaCompleta();
    for (const aliado of this._progressao.aliadosVivos) {
      aliado.restaurarVidaCompleta();
    }
    ProgressoStorage.salvar(this._heroi.classe, this._progressao.exportarEstado());

    if (boss) {
      this._exploracao.marcarBossDerrotado();
    }
    this._emBatalha = false;
    document.body.classList.add("em-dungeon");
    if (this._telaExploracao) {
      this._container.replaceChildren(this._telaExploracao);
    }
    if (this._status) {
      this._status.textContent = boss
        ? "Dungeon concluída! O Anjo Boss foi derrotado e sua vida foi restaurada a 100%."
        : `Vitória! Vida restaurada a 100% · Nível ${this._progressao.nivel} · Zona: Inimigos Nv. ${this._exploracao.obterNivelAreaAtual()}.`;
    }
    this.atualizarHud();

    // No Modo Automático, sempre que a loja for liberada (a cada 10 níveis), entra, escolhe 1 item aleatório e volta a jogar.
    if (this._modoAutomaticoAtivo && this._progressao.lojaDisponivel) {
      this.abrirLoja();
      return;
    }

    this.adicionarListenersTeclado();
    this._ultimoTimestamp = performance.now();
    this.desenhar();
    this._idFrame = window.requestAnimationFrame(this.atualizarQuadro);
  }

  private atualizarHud(): void {
    const nivel = this._hudNivel?.querySelector("strong");
    const vida = this._hudVida?.querySelector("strong");
    const mana = this._hudMana?.querySelector("strong");
    const ouro = this._hudOuro?.querySelector("strong");
    const aliados = this._hudAliados?.querySelector("strong");
    if (nivel) {
      nivel.textContent = `${this._progressao.nivel}/99`;
    }
    if (vida) {
      vida.textContent = `${this._heroi.vida}/${this._heroi.vidaMaxima}`;
    }
    if (mana) {
      mana.textContent = `${this._heroi.energia}/${this._heroi.energiaMaxima}`;
    }
    if (ouro) {
      ouro.textContent = `${this._progressao.ouro}`;
    }
    if (aliados) {
      aliados.textContent = `${this._progressao.aliados.length}/3`;
    }

    if (this._btnModoAutomatico) {
      this._btnModoAutomatico.textContent = `Modo Automático: ${this._modoAutomaticoAtivo ? "ON" : "OFF"}`;
      this._btnModoAutomatico.setAttribute(
        "aria-pressed",
        String(this._modoAutomaticoAtivo)
      );
      this._btnModoAutomatico.classList.toggle("ativo", this._modoAutomaticoAtivo);
    }

    if (this._btnIndicadorLoja) {
      const nivelLoja = this._progressao.nivelLojaDisponivel;
      if (nivelLoja !== null) {
        this._btnIndicadorLoja.disabled = false;
        this._btnIndicadorLoja.classList.add("disponivel");
        this._btnIndicadorLoja.textContent = `Abrir Loja (Nv. ${nivelLoja})`;
        if (this._status) {
          this._status.textContent = `⚠️ Loja Nv. ${nivelLoja} aberta! Você NÃO subirá de nível até visitar a loja e comprar pelo menos 1 item.`;
        }
      } else {
        const prox = this._progressao.proximoNivelLoja;
        this._btnIndicadorLoja.disabled = true;
        this._btnIndicadorLoja.classList.remove("disponivel");
        this._btnIndicadorLoja.textContent = prox
          ? `Loja no Nv. ${prox}`
          : "Loja concluída";
      }
    }

    this.atualizarPainelRecrutamento();

    const necessaria = this._progressao.experienciaParaProximoNivel;
    if (this._hudXpTexto) {
      this._hudXpTexto.textContent = this._progressao.nivelMaximoAlcancado
        ? "XP · nível máximo"
        : `XP ${this._progressao.experiencia}/${necessaria}`;
    }
    if (this._hudXpPreenchimento) {
      const porcentagem = this._progressao.nivelMaximoAlcancado
        ? 100
        : necessaria > 0
          ? (this._progressao.experiencia / necessaria) * 100
          : 0;
      this._hudXpPreenchimento.style.width = `${Math.min(100, porcentagem)}%`;
    }
  }

  private atualizarPainelRecrutamento(): void {
    if (!this._painelAliado) {
      return;
    }

    const marco = this._progressao.nivelMarcoAliadoPendente;
    if (marco === null) {
      this._painelAliado.hidden = true;
      this._painelAliado.replaceChildren();
      return;
    }

    this._painelAliado.hidden = false;
    const texto = document.createElement("p");
    texto.className = "recrutamento-texto";
    texto.textContent = `Marco de Nível ${marco}! Recrute um aliado no Nível ${this._progressao.nivel} para agir automaticamente ao seu lado:`;

    const botoes = document.createElement("div");
    botoes.className = "recrutamento-opcoes";

    const opcoesAliados: Array<{ rotulo: string; criar: () => Personagem }> = [
      {
        rotulo: "Guerreiro",
        criar: () => new Guerreiro(`Aliado Guerreiro`, `aliado-${marco}-g`),
      },
      {
        rotulo: "Mago",
        criar: () => new Mago(`Aliado Mago`, `aliado-${marco}-m`),
      },
      {
        rotulo: "Arqueiro",
        criar: () => new Arqueiro(`Aliado Arqueiro`, `aliado-${marco}-a`),
      },
      {
        rotulo: "Paladino",
        criar: () => new Paladino(`Aliado Paladino`, `aliado-${marco}-p`),
      },
      {
        rotulo: "Clérigo",
        criar: () => new Clerigo(`Aliado Clérigo`, `aliado-${marco}-c`),
      },
    ];

    for (const opcao of opcoesAliados) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "btn-dungeon-acao";
      btn.textContent = `Recrutar ${opcao.rotulo}`;
      btn.addEventListener("click", () => {
        try {
          const aliado = this._progressao.recrutarAliado(opcao.criar());
          ProgressoStorage.salvar(this._heroi.classe, this._progressao.exportarEstado());
          if (this._status) {
            this._status.textContent = `${aliado.nome} (Nv. ${this._progressao.nivel}) juntou-se ao grupo!`;
          }
          this.atualizarHud();
        } catch (erro: unknown) {
          this.exibirErro(erro);
        }
      });
      botoes.append(btn);
    }

    const btnDispensar = document.createElement("button");
    btnDispensar.type = "button";
    btnDispensar.className = "btn-dungeon-voltar";
    btnDispensar.textContent = "Agora não";
    btnDispensar.addEventListener("click", () => {
      this._progressao.dispensarRecrutamentoPendente();
      this.atualizarHud();
    });
    botoes.append(btnDispensar);

    this._painelAliado.replaceChildren(texto, botoes);
  }

  private calcularDirecaoAutoFarm(deltaSegundos: number): {
    eixoX: number;
    eixoY: number;
  } {
    const direcoes: ReadonlyArray<[number, number]> = [
      [1, 0],
      [0, -1],
      [-1, 0],
      [0, 1],
    ];
    this._tempoDirecaoAutoFarm += deltaSegundos;
    if (this._tempoDirecaoAutoFarm >= 1.1) {
      this._tempoDirecaoAutoFarm = 0;
      this._indiceDirecaoAutoFarm = (this._indiceDirecaoAutoFarm + 1) % direcoes.length;
    }

    const posAtual = this._exploracao.movimento.posicao;
    for (let tentativa = 0; tentativa < direcoes.length; tentativa += 1) {
      const idx = (this._indiceDirecaoAutoFarm + tentativa) % direcoes.length;
      const [dx, dy] = direcoes[idx];
      const prevista = new Coordenada(posAtual.x + dx * 22, posAtual.y + dy * 22);
      const centroPrevisto = new Coordenada(
        prevista.x + ExploracaoDungeon.TAMANHO_JOGADOR / 2,
        prevista.y + ExploracaoDungeon.TAMANHO_JOGADOR / 2
      );
      if (
        this._exploracao.mapa.podeOcupar(prevista, ExploracaoDungeon.TAMANHO_JOGADOR) &&
        !this._exploracao.mapa.estaNaAreaFinal(centroPrevisto)
      ) {
        this._indiceDirecaoAutoFarm = idx;
        return { eixoX: dx, eixoY: dy };
      }
    }

    return { eixoX: 0, eixoY: 0 };
  }

  private lerDirecaoTeclado(): { eixoX: number; eixoY: number } {
    let eixoX = 0;
    let eixoY = 0;
    if (this._teclasPressionadas.has("a") || this._teclasPressionadas.has("arrowleft")) {
      eixoX -= 1;
    }
    if (this._teclasPressionadas.has("d") || this._teclasPressionadas.has("arrowright")) {
      eixoX += 1;
    }
    if (this._teclasPressionadas.has("w") || this._teclasPressionadas.has("arrowup")) {
      eixoY -= 1;
    }
    if (this._teclasPressionadas.has("s") || this._teclasPressionadas.has("arrowdown")) {
      eixoY += 1;
    }
    return { eixoX, eixoY };
  }

  private calcularCamera(): { x: number; y: number } {
    const centro = this._exploracao.obterCentroJogador();
    return {
      x: Math.max(
        0,
        Math.min(
          this._exploracao.mapa.largura - DungeonView._larguraViewport,
          centro.x - DungeonView._larguraViewport / 2
        )
      ),
      y: Math.max(
        0,
        Math.min(
          this._exploracao.mapa.altura - DungeonView._alturaViewport,
          centro.y - DungeonView._alturaViewport / 2
        )
      ),
    };
  }

  private desenharNevoa(cameraX: number, cameraY: number): void {
    if (!this._contexto || !this._contextoNevoa || !this._canvasNevoa) {
      return;
    }
    const fog = this._contextoNevoa;
    const nevoa = this._exploracao.nevoa;
    const celula = nevoa.tamanhoCelula;
    fog.globalCompositeOperation = "source-over";
    fog.clearRect(0, 0, DungeonView._larguraViewport, DungeonView._alturaViewport);

    const colunaInicial = Math.max(0, Math.floor(cameraX / celula) - 1);
    const linhaInicial = Math.max(0, Math.floor(cameraY / celula) - 1);
    const colunaFinal = Math.min(
      nevoa.colunas - 1,
      Math.ceil((cameraX + DungeonView._larguraViewport) / celula) + 1
    );
    const linhaFinal = Math.min(
      nevoa.linhas - 1,
      Math.ceil((cameraY + DungeonView._alturaViewport) / celula) + 1
    );

    for (let linha = linhaInicial; linha <= linhaFinal; linha += 1) {
      for (let coluna = colunaInicial; coluna <= colunaFinal; coluna += 1) {
        fog.fillStyle = nevoa.estaRevelada(coluna, linha)
          ? "rgba(0, 0, 0, 0.52)"
          : "rgba(0, 0, 0, 0.97)";
        fog.fillRect(
          coluna * celula - cameraX,
          linha * celula - cameraY,
          celula + 1,
          celula + 1
        );
      }
    }

    const centro = this._exploracao.obterCentroJogador();
    const jogadorX = centro.x - cameraX;
    const jogadorY = centro.y - cameraY;
    const luz = fog.createRadialGradient(
      jogadorX,
      jogadorY,
      28,
      jogadorX,
      jogadorY,
      DungeonView._raioLuzAtual
    );
    luz.addColorStop(0, "rgba(0, 0, 0, 1)");
    luz.addColorStop(0.68, "rgba(0, 0, 0, 0.8)");
    luz.addColorStop(1, "rgba(0, 0, 0, 0)");
    fog.globalCompositeOperation = "destination-out";
    fog.fillStyle = luz;
    fog.fillRect(0, 0, DungeonView._larguraViewport, DungeonView._alturaViewport);
    fog.globalCompositeOperation = "source-over";
    this._contexto.drawImage(this._canvasNevoa, 0, 0);
  }

  private desenhar(): void {
    if (!this._contexto || !this._canvas) {
      return;
    }
    const ctx = this._contexto;
    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = "#000000";
    ctx.fillRect(0, 0, this._canvas.width, this._canvas.height);

    if (!this._recursosProntos || !this._imagemMapa) {
      ctx.fillStyle = "#f4dfaf";
      ctx.font = "600 22px Segoe UI, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("Desvendando a Dungeon...", this._canvas.width / 2, this._canvas.height / 2);
      return;
    }

    const camera = this.calcularCamera();
    const escalaX = this._imagemMapa.width / this._exploracao.mapa.largura;
    const escalaY = this._imagemMapa.height / this._exploracao.mapa.altura;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(
      this._imagemMapa,
      camera.x * escalaX,
      camera.y * escalaY,
      DungeonView._larguraViewport * escalaX,
      DungeonView._alturaViewport * escalaY,
      0,
      0,
      DungeonView._larguraViewport,
      DungeonView._alturaViewport
    );

    // Encontros são surpresa (estilo Chrono Trigger): nenhum inimigo visível no mapa antes da luta.
    this.desenharNevoa(camera.x, camera.y);

    const posicao = this._exploracao.movimento.posicao;
    const x = Math.round(posicao.x - camera.x);
    const y = Math.round(posicao.y - camera.y);
    ctx.fillStyle = "#e53935";
    ctx.fillRect(x, y, ExploracaoDungeon.TAMANHO_JOGADOR, ExploracaoDungeon.TAMANHO_JOGADOR);
    ctx.strokeStyle = "#fff2c6";
    ctx.lineWidth = 3;
    ctx.strokeRect(x, y, ExploracaoDungeon.TAMANHO_JOGADOR, ExploracaoDungeon.TAMANHO_JOGADOR);
  }

  private exibirErro(erro: unknown): void {
    if (!this._erro) {
      return;
    }
    this._erro.textContent =
      erro instanceof Error ? `${erro.name}: ${erro.message}` : "Erro inesperado na Dungeon.";
    this._erro.hidden = false;
  }
}
