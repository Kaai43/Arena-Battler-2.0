export type ClasseItem =
  | 'Neutro'
  | 'Barbaro'
  | 'Paladino'
  | 'Arqueiro'
  | 'Alquimista'
  | 'Invocador'
  | 'Vampiro';

export type TipoItem = 'Ativo' | 'Passivo';

export interface DadosItemJson {
  readonly id: string;
  readonly nome: string;
  readonly classe: ClasseItem;
  readonly tags: readonly string[];
  readonly tipo: TipoItem;
  readonly recargaSegundos: number | null;
  readonly custoOuro: number;
  readonly municao: number | null;
  readonly efeito: string;
}

/**
 * Representa um item do catálogo (`itens_catalogo.json`) exibido nas escolhas
 * aleatórias acima do tabuleiro e utilizado nas builds de combate.
 */
export class Item {
  private readonly _id: string;
  private readonly _nome: string;
  private readonly _classe: ClasseItem;
  private readonly _tags: readonly string[];
  private readonly _tipo: TipoItem;
  private readonly _recargaSegundos: number | null;
  private readonly _custoOuro: number;
  private readonly _municao: number | null;
  private readonly _efeito: string;

  constructor(dados: DadosItemJson) {
    this._id = dados.id.trim();
    this._nome = dados.nome.trim();
    this._classe = dados.classe;
    this._tags = Object.freeze([...dados.tags]);
    this._tipo = dados.tipo;
    this._recargaSegundos = dados.recargaSegundos;
    this._custoOuro = Math.max(0, Math.floor(dados.custoOuro));
    this._municao = dados.municao;
    this._efeito = dados.efeito.trim();
  }

  public get id(): string {
    return this._id;
  }

  public get nome(): string {
    return this._nome;
  }

  public get classe(): ClasseItem {
    return this._classe;
  }

  public get tags(): readonly string[] {
    return this._tags;
  }

  public get tipo(): TipoItem {
    return this._tipo;
  }

  public get recargaSegundos(): number | null {
    return this._recargaSegundos;
  }

  public get custoOuro(): number {
    return this._custoOuro;
  }

  public get municao(): number | null {
    return this._municao;
  }

  public get efeito(): string {
    return this._efeito;
  }

  /** Monta a linha de descrição exibida no meio da carta (tipo, classe, tags, recarga, munição e custo). */
  public obterDescricao(): string {
    const partes: string[] = [this._tipo, this._classe];
    if (this._tags.length > 0) {
      partes.push(this._tags.join(', '));
    }
    if (this._recargaSegundos !== null) {
      partes.push(`Recarga: ${this._recargaSegundos}s`);
    }
    if (this._municao !== null) {
      partes.push(`Munição: ${this._municao}`);
    }
    partes.push(`Custo: ${this._custoOuro} Ouro`);
    return partes.join(' • ');
  }
}
