import { Personagem } from "../base/Personagem.js";
import { BatalhaInvalidaError, JogadorDerrotadoError } from "../errors/index.js";
import { ModoBatalha } from "./ModoBatalha.js";

/**
 * Esqueleto do modo PvE progressivo em andares de masmorra.
 *
 * - **Responsabilidade:** Controlar a progressão de andares do herói dentro da dungeon.
 * - **Conceito de POO aplicado:** Herança (`extends ModoBatalha`), Encapsulamento (`_andarAtual`, `_maxAndares`) e Sobrescrita (`override`).
 * - **Comportamento exclusivo:** Gerencia avanço de andares e encerramento ao concluir o último andar.
 */
export class ModoDungeon extends ModoBatalha {
  private readonly _heroi: Personagem;
  private _andarAtual = 1;
  private readonly _maxAndares: number;

  constructor(heroi: Personagem, maxAndares: number = 3) {
    super(
      "Modo Dungeon",
      "Exploração em ondas progressivas enfrentando desafios por andar."
    );

    if (!heroi.estaVivo()) {
      throw new JogadorDerrotadoError(
        `${heroi.nome} já foi derrotado e não pode entrar na dungeon.`
      );
    }
    if (!Number.isFinite(maxAndares) || maxAndares <= 0) {
      throw new BatalhaInvalidaError("A dungeon deve possuir pelo menos 1 andar.");
    }

    this._heroi = heroi;
    this._maxAndares = Math.round(maxAndares);
  }

  get heroi(): Personagem {
    return this._heroi;
  }

  get andarAtual(): number {
    return this._andarAtual;
  }

  get maxAndares(): number {
    return this._maxAndares;
  }

  /**
   * Avança o esqueleto da dungeon por turno e marca conclusão ao atingir o último andar.
   */
  override executarTurno(): string {
    this.validarModoEmAndamento();
    this._turnoAtual += 1;
    const resumo = `Turno ${this._turnoAtual} no andar ${this._andarAtual}/${this._maxAndares} com ${this._heroi.nome}.`;

    if (this._andarAtual >= this._maxAndares) {
      this._finalizado = true;
    } else {
      this._andarAtual += 1;
    }

    return resumo;
  }
}
