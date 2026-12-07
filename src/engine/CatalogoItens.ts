import { ClasseItem, DadosItemJson, Item } from '../models/index.js';

export interface CatalogoItensJson {
  readonly versao: string;
  readonly totalItens: number;
  readonly itens: readonly DadosItemJson[];
}

/**
 * Gerencia os 100 itens carregados de `itens_catalogo.json` (10 neutros + 15 por classe)
 * e realiza sorteios aleatórios para a escolha de itens da tela de batalha.
 */
export class CatalogoItens {
  private _itens: Item[];

  constructor(itensIniciais: readonly Item[] = []) {
    this._itens = [...itensIniciais];
  }

  public get total(): number {
    return this._itens.length;
  }

  public get itens(): readonly Item[] {
    return [...this._itens];
  }

  /** Popula o catálogo em memória a partir do JSON carregado via `fetch`. */
  public carregarDeJson(dados: CatalogoItensJson): void {
    this._itens = dados.itens.map((registro) => new Item(registro));
  }

  /**
   * Sorteia itens aleatórios sem repetição entre os Neutros e os especiais da classe.
   */
  public sortearItens(quantidade: number, classePersonagem?: ClasseItem): Item[] {
    const elegiveis = classePersonagem
      ? this._itens.filter(
          (item) => item.classe === 'Neutro' || item.classe === classePersonagem,
        )
      : [...this._itens];

    const copia = [...elegiveis];
    for (let i = copia.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [copia[i], copia[j]] = [copia[j], copia[i]];
    }

    return copia.slice(0, Math.max(0, Math.min(quantidade, copia.length)));
  }
}
