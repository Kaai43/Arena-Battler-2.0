import { Personagem } from "../base/Personagem.js";
import { BatalhaInvalidaError } from "../errors/index.js";

export interface ResultadoExperiencia {
  experienciaRecebida: number;
  nivelAnterior: number;
  nivelAtual: number;
  niveisGanhos: number;
  atingiuNivelMaximo: boolean;
}

/** Controla XP e crescimento persistente do herói durante toda a Dungeon. */
export class ProgressaoJogador {
  static readonly NIVEL_MAXIMO = 99;

  private readonly _heroi: Personagem;
  private _nivel = 1;
  private _experiencia = 0;
  private _experienciaTotal = 0;

  constructor(heroi: Personagem) {
    if (!heroi.estaVivo()) {
      throw new BatalhaInvalidaError("Um herói derrotado não pode iniciar a progressão.");
    }
    this._heroi = heroi;
  }

  get nivel(): number {
    return this._nivel;
  }

  get experiencia(): number {
    return this._experiencia;
  }

  get experienciaTotal(): number {
    return this._experienciaTotal;
  }

  get experienciaParaProximoNivel(): number {
    return this._nivel >= ProgressaoJogador.NIVEL_MAXIMO
      ? 0
      : 80 + (this._nivel - 1) * 20;
  }

  get nivelMaximoAlcancado(): boolean {
    return this._nivel === ProgressaoJogador.NIVEL_MAXIMO;
  }

  private evoluirHeroi(): void {
    this._heroi.aprimorarAtributos({
      vidaMaxima: 8 + Math.floor(this._nivel / 10),
      ataque: 2,
      defesa: 1,
      energiaMaxima: 4,
    });
  }

  adicionarExperiencia(quantidade: number): ResultadoExperiencia {
    if (!Number.isFinite(quantidade) || quantidade < 0) {
      throw new BatalhaInvalidaError("A experiência recebida deve ser um número não negativo.");
    }

    const nivelAnterior = this._nivel;
    const experienciaRecebida = Math.round(quantidade);
    this._experienciaTotal += experienciaRecebida;
    this._experiencia += experienciaRecebida;

    while (
      this._nivel < ProgressaoJogador.NIVEL_MAXIMO &&
      this._experiencia >= this.experienciaParaProximoNivel
    ) {
      this._experiencia -= this.experienciaParaProximoNivel;
      this._nivel += 1;
      this.evoluirHeroi();
    }

    if (this.nivelMaximoAlcancado) {
      this._experiencia = 0;
    }

    return {
      experienciaRecebida,
      nivelAnterior,
      nivelAtual: this._nivel,
      niveisGanhos: this._nivel - nivelAnterior,
      atingiuNivelMaximo: this.nivelMaximoAlcancado,
    };
  }
}
