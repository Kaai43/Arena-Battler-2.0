export type ClasseItem =
  | 'Neutro'
  | 'Barbaro'
  | 'Paladino'
  | 'Arqueiro'
  | 'Alquimista'
  | 'Invocador'
  | 'Vampiro';

export type TipoItem = 'Ativo' | 'Passivo';

/** Quantidade de espaços que o item ocupa no tabuleiro (1 = fino, 2 = médio, 3 = grande). */
export type TamanhoEspacos = 1 | 2 | 3;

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
  readonly tamanhoEspacos?: TamanhoEspacos;
}

/**
 * Representa um item do catálogo (`itens_catalogo.json`) exibido nas lojas
 * e posicionado no tabuleiro conforme seu tamanho em espaços (1, 2 ou 3).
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
  private readonly _tamanhoEspacos: TamanhoEspacos;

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
    this._tamanhoEspacos = dados.tamanhoEspacos ?? Item.inferirTamanhoEspacos(dados);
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

  /** Quantidade de espaços que o item ocupa no tabuleiro (1 = fino, 2 = médio, 3 = grande). */
  public get tamanhoEspacos(): TamanhoEspacos {
    return this._tamanhoEspacos;
  }

  /**
   * Infere o tamanho em espaços (1, 2 ou 3) a partir das tags, nome, efeito e custo
   * quando o JSON não especifica explicitamente `tamanhoEspacos`.
   */
  private static inferirTamanhoEspacos(dados: DadosItemJson): TamanhoEspacos {
    const texto = `${dados.nome} ${dados.tags.join(' ')} ${dados.efeito}`.toLowerCase();

    if (
      dados.custoOuro >= 7 ||
      texto.includes('propriedade') ||
      texto.includes('fortaleza') ||
      texto.includes('altar') ||
      texto.includes('catapulta') ||
      texto.includes('balista') ||
      texto.includes('machado grande') ||
      texto.includes('espada longa')
    ) {
      return 3;
    }

    if (
      dados.custoOuro >= 5 ||
      texto.includes('escudo') ||
      texto.includes('arco') ||
      texto.includes('cajado') ||
      texto.includes('armadura') ||
      texto.includes('machado') ||
      texto.includes('espada') ||
      texto.includes('lança') ||
      texto.includes('martelo')
    ) {
      return 2;
    }

    return 1;
  }

  /** Monta a linha de descrição exibida no meio da carta (tipo, classe, tamanho, recarga, munição e custo). */
  public obterDescricao(): string {
    const rotuloTamanho =
      this._tamanhoEspacos === 1
        ? '1 espaço'
        : `${this._tamanhoEspacos} espaços`;
    const partes: string[] = [this._tipo, this._classe, rotuloTamanho];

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
