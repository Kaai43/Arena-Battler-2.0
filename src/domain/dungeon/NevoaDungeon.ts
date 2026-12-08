import { BatalhaInvalidaError } from "../errors/index.js";
import { Coordenada } from "./Coordenada.js";

/** Grade persistente de exploração: células reveladas permanecem visíveis. */
export class NevoaDungeon {
  private readonly _colunas: number;
  private readonly _linhas: number;
  private readonly _tamanhoCelula: number;
  private readonly _celulasReveladas: Uint8Array;

  constructor(largura: number, altura: number, tamanhoCelula: number = 45) {
    if (
      !Number.isFinite(largura) ||
      !Number.isFinite(altura) ||
      !Number.isFinite(tamanhoCelula) ||
      largura <= 0 ||
      altura <= 0 ||
      tamanhoCelula <= 0
    ) {
      throw new BatalhaInvalidaError("As dimensões da névoa da Dungeon são inválidas.");
    }

    this._colunas = Math.ceil(largura / tamanhoCelula);
    this._linhas = Math.ceil(altura / tamanhoCelula);
    this._tamanhoCelula = tamanhoCelula;
    this._celulasReveladas = new Uint8Array(this._colunas * this._linhas);
  }

  get colunas(): number {
    return this._colunas;
  }

  get linhas(): number {
    return this._linhas;
  }

  get tamanhoCelula(): number {
    return this._tamanhoCelula;
  }

  revelarAoRedor(centro: Coordenada, raio: number): void {
    if (!Number.isFinite(raio) || raio < 0) {
      throw new BatalhaInvalidaError("O raio de revelação da Dungeon é inválido.");
    }

    const minColuna = Math.max(0, Math.floor((centro.x - raio) / this._tamanhoCelula));
    const maxColuna = Math.min(
      this._colunas - 1,
      Math.floor((centro.x + raio) / this._tamanhoCelula)
    );
    const minLinha = Math.max(0, Math.floor((centro.y - raio) / this._tamanhoCelula));
    const maxLinha = Math.min(
      this._linhas - 1,
      Math.floor((centro.y + raio) / this._tamanhoCelula)
    );

    for (let linha = minLinha; linha <= maxLinha; linha += 1) {
      for (let coluna = minColuna; coluna <= maxColuna; coluna += 1) {
        const centroCelula = new Coordenada(
          coluna * this._tamanhoCelula + this._tamanhoCelula / 2,
          linha * this._tamanhoCelula + this._tamanhoCelula / 2
        );
        if (centroCelula.calcularDistancia(centro) <= raio + this._tamanhoCelula * 0.45) {
          this._celulasReveladas[linha * this._colunas + coluna] = 1;
        }
      }
    }
  }

  estaRevelada(coluna: number, linha: number): boolean {
    if (
      !Number.isInteger(coluna) ||
      !Number.isInteger(linha) ||
      coluna < 0 ||
      linha < 0 ||
      coluna >= this._colunas ||
      linha >= this._linhas
    ) {
      return false;
    }
    return this._celulasReveladas[linha * this._colunas + coluna] === 1;
  }

  obterQuantidadeRevelada(): number {
    let quantidade = 0;
    for (const celula of this._celulasReveladas) {
      quantidade += celula;
    }
    return quantidade;
  }
}
