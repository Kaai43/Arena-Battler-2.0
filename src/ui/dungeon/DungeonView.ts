import {
  Arqueiro,
  Clerigo,
  Guerreiro,
  Mago,
  Paladino,
} from "../../domain/classes/index.js";
import {
  Coordenada,
  GerenciadorSpawnInimigos,
} from "../../domain/dungeon/index.js";

/**
 * Controlador visual da tela do Modo Dungeon (exploração livre inicial).
 *
 * - **Responsabilidade:** Renderizar a sala preta com borda branca em Canvas, movimentar o quadrado vermelho via teclado e gerenciar o ciclo de animação.
 * - **Conceito de POO aplicado:** Encapsulamento do estado de renderização/input e composição com `GerenciadorSpawnInimigos` (em standby).
 * - **Comportamento exclusivo:** Força fundo `#000000` independente do tema ativo e normaliza movimento diagonal com delta time.
 */
export class DungeonView {
  private static readonly _tamanhoSala = 560;
  private static readonly _tamanhoJogador = 28;
  private static readonly _velocidadePxPorSeg = 220;

  private readonly _container: HTMLElement;
  private readonly _aoVoltarMenu: () => void;
  private readonly _teclasPressionadas = new Set<string>();
  private readonly _gerenciadorSpawns: GerenciadorSpawnInimigos;

  private _canvas: HTMLCanvasElement | null = null;
  private _contexto: CanvasRenderingContext2D | null = null;
  private _posicaoX =
    (DungeonView._tamanhoSala - DungeonView._tamanhoJogador) / 2;
  private _posicaoY =
    (DungeonView._tamanhoSala - DungeonView._tamanhoJogador) / 2;
  private _idFrame: number | null = null;
  private _ultimoTimestamp = 0;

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

  constructor(container: HTMLElement, aoVoltarMenu: () => void) {
    this._container = container;
    this._aoVoltarMenu = aoVoltarMenu;

    // Esqueleto de spawns preparado para fases futuras (em standby nesta etapa).
    this._gerenciadorSpawns = new GerenciadorSpawnInimigos({
      limitesMapa: {
        largura: DungeonView._tamanhoSala,
        altura: DungeonView._tamanhoSala,
        margemParede: DungeonView._tamanhoJogador,
      },
      limiteMaximoInimigos: 3,
      poolInimigos: [
        (i) => new Guerreiro(`Guarda ${i}`, `dg-g-${i}`),
        (i) => new Arqueiro(`Atirador ${i}`, `dg-a-${i}`),
        (i) => new Mago(`Cultista ${i}`, `dg-m-${i}`),
        (i) => new Paladino(`Sentinela ${i}`, `dg-p-${i}`),
        (i) => new Clerigo(`Acólito ${i}`, `dg-c-${i}`),
      ],
      distanciaMinimaDoJogador: 140,
    });
  }

  /**
   * Exibe a tela da Dungeon com fundo preto absoluto e inicia o loop de movimentação.
   */
  montar(): void {
    document.body.classList.add("em-dungeon");
    this._teclasPressionadas.clear();
    this._gerenciadorSpawns.limparSpawns();
    this._posicaoX =
      (DungeonView._tamanhoSala - DungeonView._tamanhoJogador) / 2;
    this._posicaoY =
      (DungeonView._tamanhoSala - DungeonView._tamanhoJogador) / 2;

    const tela = document.createElement("section");
    tela.className = "dungeon-tela";
    tela.setAttribute("aria-label", "Modo Dungeon");

    const barraTopo = document.createElement("div");
    barraTopo.className = "dungeon-topo";

    const titulo = document.createElement("h2");
    titulo.className = "dungeon-titulo";
    titulo.textContent = "Modo Dungeon — Exploração";

    const btnVoltar = document.createElement("button");
    btnVoltar.type = "button";
    btnVoltar.className = "btn-dungeon-voltar";
    btnVoltar.textContent = "Voltar ao Menu";
    btnVoltar.addEventListener("click", () => {
      this.desmontar();
      this._aoVoltarMenu();
    });

    barraTopo.append(titulo, btnVoltar);

    const palco = document.createElement("div");
    palco.className = "dungeon-palco";

    const canvas = document.createElement("canvas");
    canvas.className = "dungeon-canvas";
    canvas.width = DungeonView._tamanhoSala;
    canvas.height = DungeonView._tamanhoSala;
    canvas.setAttribute(
      "aria-label",
      "Sala da Dungeon: mova o quadrado vermelho com W A S D ou setas direcionais"
    );

    palco.append(canvas);

    const legenda = document.createElement("p");
    legenda.className = "dungeon-dica";
    legenda.textContent =
      "Use W A S D ou as setas direcionais para explorar livremente a sala.";

    tela.append(barraTopo, palco, legenda);
    this._container.replaceChildren(tela);

    this._canvas = canvas;
    this._contexto = canvas.getContext("2d");

    window.addEventListener("keydown", this._aoPressionarTecla);
    window.addEventListener("keyup", this._aoSoltarTecla);
    window.addEventListener("blur", this._aoPerderFoco);

    this._ultimoTimestamp = performance.now();
    this.desenhar();
    this._idFrame = window.requestAnimationFrame(this.atualizarQuadro);
  }

  /**
   * Encerra o loop de animação, remove listeners de teclado e restaura o tema anterior.
   */
  desmontar(): void {
    if (this._idFrame !== null) {
      window.cancelAnimationFrame(this._idFrame);
      this._idFrame = null;
    }
    window.removeEventListener("keydown", this._aoPressionarTecla);
    window.removeEventListener("keyup", this._aoSoltarTecla);
    window.removeEventListener("blur", this._aoPerderFoco);
    this._teclasPressionadas.clear();
    document.body.classList.remove("em-dungeon");
  }

  /**
   * Expõe a posição atual do jogador como `Coordenada` de domínio (útil para integrações futuras).
   */
  obterPosicaoAtual(): Coordenada {
    return new Coordenada(this._posicaoX, this._posicaoY);
  }

  private readonly atualizarQuadro = (timestamp: number): void => {
    const deltaSegundos = Math.min(0.05, (timestamp - this._ultimoTimestamp) / 1000);
    this._ultimoTimestamp = timestamp;

    this.atualizarPosicao(deltaSegundos);
    this.desenhar();

    this._idFrame = window.requestAnimationFrame(this.atualizarQuadro);
  };

  private atualizarPosicao(deltaSegundos: number): void {
    let eixoX = 0;
    let eixoY = 0;

    if (
      this._teclasPressionadas.has("a") ||
      this._teclasPressionadas.has("arrowleft")
    ) {
      eixoX -= 1;
    }
    if (
      this._teclasPressionadas.has("d") ||
      this._teclasPressionadas.has("arrowright")
    ) {
      eixoX += 1;
    }
    if (
      this._teclasPressionadas.has("w") ||
      this._teclasPressionadas.has("arrowup")
    ) {
      eixoY -= 1;
    }
    if (
      this._teclasPressionadas.has("s") ||
      this._teclasPressionadas.has("arrowdown")
    ) {
      eixoY += 1;
    }

    if (eixoX === 0 && eixoY === 0) {
      return;
    }

    // Normaliza vetores diagonais para manter a mesma velocidade em qualquer direção.
    if (eixoX !== 0 && eixoY !== 0) {
      const fatorDiagonal = 1 / Math.SQRT2;
      eixoX *= fatorDiagonal;
      eixoY *= fatorDiagonal;
    }

    const deslocamento = DungeonView._velocidadePxPorSeg * deltaSegundos;
    const limiteMaximo =
      DungeonView._tamanhoSala - DungeonView._tamanhoJogador;

    this._posicaoX = Math.max(
      0,
      Math.min(limiteMaximo, this._posicaoX + eixoX * deslocamento)
    );
    this._posicaoY = Math.max(
      0,
      Math.min(limiteMaximo, this._posicaoY + eixoY * deslocamento)
    );
  }

  private desenhar(): void {
    if (!this._contexto) {
      return;
    }

    const ctx = this._contexto;
    const tamanho = DungeonView._tamanhoSala;

    ctx.fillStyle = "#000000";
    ctx.fillRect(0, 0, tamanho, tamanho);

    ctx.fillStyle = "#E53935";
    ctx.fillRect(
      Math.round(this._posicaoX),
      Math.round(this._posicaoY),
      DungeonView._tamanhoJogador,
      DungeonView._tamanhoJogador
    );
  }
}
