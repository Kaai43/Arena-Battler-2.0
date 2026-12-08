import { BatalhaInvalidaError } from "../errors/index.js";

/**
 * Representa uma posição bidimensional imutável dentro do mapa da Dungeon.
 *
 * - **Responsabilidade:** Encapsular coordenadas `(x, y)` válidas e calcular distâncias euclidianas no mapa.
 * - **Conceito de POO aplicado:** Encapsulamento (`_x`, `_y`) e validação de invariantes no construtor.
 * - **Comportamento exclusivo:** Rejeita coordenadas não finitas via `BatalhaInvalidaError` e preserva imutabilidade.
 */
export class Coordenada {
  private readonly _x: number;
  private readonly _y: number;

  constructor(x: number, y: number) {
    if (!Number.isFinite(x) || !Number.isFinite(y)) {
      throw new BatalhaInvalidaError("As coordenadas da Dungeon devem ser números finitos.");
    }
    this._x = x;
    this._y = y;
  }

  get x(): number {
    return this._x;
  }

  get y(): number {
    return this._y;
  }

  /**
   * Calcula a distância euclidiana entre esta coordenada e outra posição do mapa.
   */
  calcularDistancia(outra: Coordenada): number {
    const dx = this._x - outra.x;
    const dy = this._y - outra.y;
    return Math.hypot(dx, dy);
  }
}
