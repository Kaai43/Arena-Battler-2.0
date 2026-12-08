import { BatalhaInvalidaError } from "../errors/index.js";
import { Coordenada } from "./Coordenada.js";

/**
 * Controla a movimentação livre e a colisão com paredes do jogador dentro da sala da Dungeon.
 *
 * - **Responsabilidade:** Calcular deslocamento suave por delta time com normalização diagonal e respeitar os limites da sala.
 * - **Conceito de POO aplicado:** Encapsulamento (`_posicao`, `_tamanhoSala`, `_tamanhoJogador`, `_velocidadePxPorSeg`).
 * - **Comportamento exclusivo:** Mantém a velocidade constante em diagonais (`1 / √2`) e impede ultrapassar qualquer borda da sala.
 */
export class ControladorMovimentoDungeon {
  private _posicao: Coordenada;
  private readonly _tamanhoSala: number;
  private readonly _tamanhoJogador: number;
  private readonly _velocidadePxPorSeg: number;

  constructor(
    tamanhoSala: number = 560,
    tamanhoJogador: number = 28,
    velocidadePxPorSeg: number = 220
  ) {
    if (!Number.isFinite(tamanhoSala) || tamanhoSala <= 0) {
      throw new BatalhaInvalidaError("O tamanho da sala da Dungeon deve ser maior que zero.");
    }
    if (
      !Number.isFinite(tamanhoJogador) ||
      tamanhoJogador <= 0 ||
      tamanhoJogador > tamanhoSala
    ) {
      throw new BatalhaInvalidaError(
        "O tamanho do jogador na Dungeon deve ser maior que zero e caber na sala."
      );
    }
    if (!Number.isFinite(velocidadePxPorSeg) || velocidadePxPorSeg <= 0) {
      throw new BatalhaInvalidaError(
        "A velocidade do jogador na Dungeon deve ser maior que zero."
      );
    }

    this._tamanhoSala = tamanhoSala;
    this._tamanhoJogador = tamanhoJogador;
    this._velocidadePxPorSeg = velocidadePxPorSeg;
    this._posicao = this.calcularCentro();
  }

  get posicao(): Coordenada {
    return this._posicao;
  }

  get tamanhoSala(): number {
    return this._tamanhoSala;
  }

  get tamanhoJogador(): number {
    return this._tamanhoJogador;
  }

  get velocidadePxPorSeg(): number {
    return this._velocidadePxPorSeg;
  }

  private calcularCentro(): Coordenada {
    const centro = (this._tamanhoSala - this._tamanhoJogador) / 2;
    return new Coordenada(centro, centro);
  }

  /**
   * Reposiciona o jogador exatamente no centro da sala da Dungeon.
   */
  centralizar(): Coordenada {
    this._posicao = this.calcularCentro();
    return this._posicao;
  }

  /**
   * Atualiza a posição do jogador de acordo com os eixos de direção e o tempo decorrido (`deltaSegundos`).
   */
  mover(eixoX: number, eixoY: number, deltaSegundos: number): Coordenada {
    if (
      !Number.isFinite(eixoX) ||
      !Number.isFinite(eixoY) ||
      !Number.isFinite(deltaSegundos)
    ) {
      throw new BatalhaInvalidaError(
        "Os parâmetros de movimentação na Dungeon devem ser números finitos."
      );
    }

    const deltaLimitado = Math.min(0.05, Math.max(0, deltaSegundos));
    if ((eixoX === 0 && eixoY === 0) || deltaLimitado === 0) {
      return this._posicao;
    }

    let dirX = Math.sign(eixoX);
    let dirY = Math.sign(eixoY);

    if (dirX !== 0 && dirY !== 0) {
      const fatorDiagonal = 1 / Math.SQRT2;
      dirX *= fatorDiagonal;
      dirY *= fatorDiagonal;
    }

    const deslocamento = this._velocidadePxPorSeg * deltaLimitado;
    const limiteMaximo = this._tamanhoSala - this._tamanhoJogador;

    const novoX = Math.max(
      0,
      Math.min(limiteMaximo, this._posicao.x + dirX * deslocamento)
    );
    const novoY = Math.max(
      0,
      Math.min(limiteMaximo, this._posicao.y + dirY * deslocamento)
    );

    this._posicao = new Coordenada(novoX, novoY);
    return this._posicao;
  }
}
