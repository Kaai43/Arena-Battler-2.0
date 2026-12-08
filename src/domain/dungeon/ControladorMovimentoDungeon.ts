import { BatalhaInvalidaError } from "../errors/index.js";
import { Coordenada } from "./Coordenada.js";

export interface OpcoesMovimentoDungeon {
  altura?: number;
  posicaoInicial?: Coordenada;
  validarPosicao?: (posicao: Coordenada, tamanhoJogador: number) => boolean;
}

/** Movimento por delta time com normalização diagonal, limites e colisão do mapa. */
export class ControladorMovimentoDungeon {
  private _posicao: Coordenada;
  private readonly _posicaoInicial: Coordenada;
  private readonly _tamanhoSala: number;
  private readonly _alturaSala: number;
  private readonly _tamanhoJogador: number;
  private readonly _velocidadePxPorSeg: number;
  private readonly _validarPosicao?: (
    posicao: Coordenada,
    tamanhoJogador: number
  ) => boolean;

  constructor(
    tamanhoSala: number = 560,
    tamanhoJogador: number = 28,
    velocidadePxPorSeg: number = 220,
    opcoes: OpcoesMovimentoDungeon = {}
  ) {
    const altura = opcoes.altura ?? tamanhoSala;
    if (!Number.isFinite(tamanhoSala) || tamanhoSala <= 0) {
      throw new BatalhaInvalidaError("O tamanho da sala da Dungeon deve ser maior que zero.");
    }
    if (!Number.isFinite(altura) || altura <= 0) {
      throw new BatalhaInvalidaError("A altura da sala da Dungeon deve ser maior que zero.");
    }
    if (
      !Number.isFinite(tamanhoJogador) ||
      tamanhoJogador <= 0 ||
      tamanhoJogador > tamanhoSala ||
      tamanhoJogador > altura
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
    this._alturaSala = altura;
    this._tamanhoJogador = tamanhoJogador;
    this._velocidadePxPorSeg = velocidadePxPorSeg;
    this._validarPosicao = opcoes.validarPosicao;

    const centro = this.calcularCentro();
    this._posicaoInicial = opcoes.posicaoInicial ?? centro;
    if (!this.posicaoValida(this._posicaoInicial)) {
      throw new BatalhaInvalidaError("A posição inicial do jogador não é navegável.");
    }
    this._posicao = this._posicaoInicial;
  }

  get posicao(): Coordenada {
    return this._posicao;
  }

  get tamanhoSala(): number {
    return this._tamanhoSala;
  }

  get alturaSala(): number {
    return this._alturaSala;
  }

  get tamanhoJogador(): number {
    return this._tamanhoJogador;
  }

  get velocidadePxPorSeg(): number {
    return this._velocidadePxPorSeg;
  }

  private calcularCentro(): Coordenada {
    return new Coordenada(
      (this._tamanhoSala - this._tamanhoJogador) / 2,
      (this._alturaSala - this._tamanhoJogador) / 2
    );
  }

  private posicaoValida(posicao: Coordenada): boolean {
    const dentroDosLimites =
      posicao.x >= 0 &&
      posicao.y >= 0 &&
      posicao.x <= this._tamanhoSala - this._tamanhoJogador &&
      posicao.y <= this._alturaSala - this._tamanhoJogador;
    return (
      dentroDosLimites &&
      (this._validarPosicao?.(posicao, this._tamanhoJogador) ?? true)
    );
  }

  centralizar(): Coordenada {
    const centro = this.calcularCentro();
    if (this.posicaoValida(centro)) {
      this._posicao = centro;
    }
    return this._posicao;
  }

  reiniciar(): Coordenada {
    this._posicao = this._posicaoInicial;
    return this._posicao;
  }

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

    const deslocamentoTotal = this._velocidadePxPorSeg * deltaLimitado;
    const destinoDireto = new Coordenada(
      Math.max(
        0,
        Math.min(
          this._tamanhoSala - this._tamanhoJogador,
          this._posicao.x + dirX * deslocamentoTotal
        )
      ),
      Math.max(
        0,
        Math.min(
          this._alturaSala - this._tamanhoJogador,
          this._posicao.y + dirY * deslocamentoTotal
        )
      )
    );

    if (this.posicaoValida(destinoDireto)) {
      this._posicao = destinoDireto;
      return this._posicao;
    }

    const subPassos = Math.max(1, Math.ceil(deslocamentoTotal / 4));
    const passo = deslocamentoTotal / subPassos;

    for (let i = 0; i < subPassos; i += 1) {
      const destino = new Coordenada(
        Math.max(
          0,
          Math.min(
            this._tamanhoSala - this._tamanhoJogador,
            this._posicao.x + dirX * passo
          )
        ),
        Math.max(
          0,
          Math.min(
            this._alturaSala - this._tamanhoJogador,
            this._posicao.y + dirY * passo
          )
        )
      );

      if (this.posicaoValida(destino)) {
        this._posicao = destino;
        continue;
      }

      // Desliza pelas paredes quando somente um dos eixos continua navegável.
      const destinoHorizontal = new Coordenada(destino.x, this._posicao.y);
      const destinoVertical = new Coordenada(this._posicao.x, destino.y);
      if (dirX !== 0 && this.posicaoValida(destinoHorizontal)) {
        this._posicao = destinoHorizontal;
      } else if (dirY !== 0 && this.posicaoValida(destinoVertical)) {
        this._posicao = destinoVertical;
      } else {
        break;
      }
    }

    return this._posicao;
  }
}
