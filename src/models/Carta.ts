export interface BonusCarta {
  readonly vida?: number;
  readonly ataque?: number;
  readonly defesa?: number;
  readonly aceleracao?: number;
  readonly escudo?: number;
  readonly ouro?: number;
}

export interface OpcoesCarta {
  readonly id: string;
  readonly titulo: string;
  readonly descricao: string;
  readonly custoOuro?: number;
  readonly tempoRecarga?: number;
  readonly bonus?: BonusCarta;
}

/**
 * Representa uma carta/pacote que pode conceder bônus de atributos, custar ouro
 * e possuir tempo de recarga escalado pela Aceleração (Haste).
 */
export class Carta {
  private readonly _id: string;
  private readonly _titulo: string;
  private readonly _descricao: string;
  private readonly _custoOuro: number;
  private readonly _tempoRecarga: number;
  private readonly _bonus: Readonly<BonusCarta>;

  constructor(opcoes: OpcoesCarta) {
    this._id = opcoes.id.trim();
    this._titulo = opcoes.titulo.trim();
    this._descricao = opcoes.descricao.trim();
    this._custoOuro = Math.max(0, opcoes.custoOuro ?? 0);
    this._tempoRecarga = Math.max(1, opcoes.tempoRecarga ?? 3);
    this._bonus = Object.freeze({ ...(opcoes.bonus ?? {}) });
  }

  public get id(): string {
    return this._id;
  }

  public get titulo(): string {
    return this._titulo;
  }

  public get descricao(): string {
    return this._descricao;
  }

  public get custoOuro(): number {
    return this._custoOuro;
  }

  public get tempoRecarga(): number {
    return this._tempoRecarga;
  }

  public get bonus(): Readonly<BonusCarta> {
    return this._bonus;
  }

  /**
   * Esqueleto de redução de recarga (cooldown) com base na Aceleração (Haste).
   */
  public calcularRecargaEfetiva(aceleracao: number): number {
    const fator = Math.max(1, 1 + Math.max(0, aceleracao) / 100);
    return Number(Math.max(0.5, this._tempoRecarga / fator).toFixed(2));
  }
}
