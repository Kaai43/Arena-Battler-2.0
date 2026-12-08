import { Item, Personagem, TamanhoEspacos } from '../models/index.js';

export interface ItemNoTabuleiro {
  readonly instanciaId: string;
  readonly item: Item;
  posicaoInicio: number;
}

export interface ItemNoBau {
  readonly instanciaId: string;
  readonly item: Item;
}

/**
 * Gerencia o tabuleiro de itens do jogador (esquerda, meio e direita)
 * respeitando o tamanho em espaços (1, 2 ou 3) de cada arma/item, além do Baú e venda.
 */
export class Tabuleiro {
  private readonly _capacidadeEspacos: number;
  private _itens: ItemNoTabuleiro[];
  private _inventarioBau: ItemNoBau[];
  private _contadorInstancia: number;

  constructor(capacidadeEspacos = 10) {
    this._capacidadeEspacos = Math.max(3, Math.floor(capacidadeEspacos));
    this._itens = [];
    this._inventarioBau = [];
    this._contadorInstancia = 0;
  }

  public get capacidadeEspacos(): number {
    return this._capacidadeEspacos;
  }

  public get itens(): readonly ItemNoTabuleiro[] {
    return [...this._itens].sort((a, b) => a.posicaoInicio - b.posicaoInicio);
  }

  public get inventarioBau(): readonly ItemNoBau[] {
    return [...this._inventarioBau];
  }

  /** Soma de espaços atualmente ocupados no tabuleiro. */
  public get espacosOcupados(): number {
    return this._itens.reduce((total, entrada) => total + entrada.item.tamanhoEspacos, 0);
  }

  /** Remove todos os itens do tabuleiro e do Baú (estado inicial de nova partida). */
  public limpar(): void {
    this._itens = [];
    this._inventarioBau = [];
  }

  /** Move um item do tabuleiro para o inventário do Baú. */
  public moverParaBau(instanciaId: string): ItemNoBau | null {
    const indice = this._itens.findIndex((entrada) => entrada.instanciaId === instanciaId);
    if (indice === -1) return null;

    const [removido] = this._itens.splice(indice, 1);
    const entradaBau: ItemNoBau = {
      instanciaId: removido.instanciaId,
      item: removido.item,
    };
    this._inventarioBau.push(entradaBau);
    return entradaBau;
  }

  /** Equipa um item guardado no Baú de volta para o primeiro espaço livre do tabuleiro. */
  public equiparDoBau(instanciaId: string): ItemNoTabuleiro {
    const indice = this._inventarioBau.findIndex((entrada) => entrada.instanciaId === instanciaId);
    if (indice === -1) {
      throw new Error('Item não encontrado no Baú.');
    }

    const alvo = this._inventarioBau[indice];
    const pos = this.encontrarPosicaoLivre(alvo.item.tamanhoEspacos);
    if (pos === null) {
      throw new Error(
        `Sem espaço livre no tabuleiro para equipar "${alvo.item.nome}" (${alvo.item.tamanhoEspacos} espaço(s)).`,
      );
    }

    this._inventarioBau.splice(indice, 1);
    const equipado: ItemNoTabuleiro = {
      instanciaId: alvo.instanciaId,
      item: alvo.item,
      posicaoInicio: pos,
    };
    this._itens.push(equipado);
    return equipado;
  }

  /** Calcula o valor de venda de um item (metade do custo, mínimo 1 de ouro). */
  public static calcularValorVenda(item: Item): number {
    return Math.max(1, Math.floor(item.custoOuro / 2));
  }

  /**
   * Vende um item (esteja ele no tabuleiro ou no Baú), remove-o e credita
   * o valor em ouro ao personagem.
   */
  public venderItem(instanciaId: string, personagem: Personagem): { item: Item; ouroGanho: number } | null {
    const idxTab = this._itens.findIndex((entrada) => entrada.instanciaId === instanciaId);
    if (idxTab !== -1) {
      const [removido] = this._itens.splice(idxTab, 1);
      const ouroGanho = Tabuleiro.calcularValorVenda(removido.item);
      personagem.ganharOuro(ouroGanho);
      return { item: removido.item, ouroGanho };
    }

    const idxBau = this._inventarioBau.findIndex((entrada) => entrada.instanciaId === instanciaId);
    if (idxBau !== -1) {
      const [removido] = this._inventarioBau.splice(idxBau, 1);
      const ouroGanho = Tabuleiro.calcularValorVenda(removido.item);
      personagem.ganharOuro(ouroGanho);
      return { item: removido.item, ouroGanho };
    }

    return null;
  }

  /** Verifica se o intervalo `[inicio, inicio + tamanho - 1]` está livre no tabuleiro. */
  public intervaloEstaLivre(
    inicio: number,
    tamanho: TamanhoEspacos,
    ignorarInstanciaId?: string,
  ): boolean {
    if (inicio < 0 || inicio + tamanho > this._capacidadeEspacos) {
      return false;
    }

    const fim = inicio + tamanho - 1;
    for (const entrada of this._itens) {
      if (entrada.instanciaId === ignorarInstanciaId) continue;
      const outroInicio = entrada.posicaoInicio;
      const outroFim = outroInicio + entrada.item.tamanhoEspacos - 1;
      const sobrepoe = inicio <= outroFim && fim >= outroInicio;
      if (sobrepoe) {
        return false;
      }
    }
    return true;
  }

  /** Encontra a primeira posição contígua livre para um item do tamanho informado. */
  public encontrarPosicaoLivre(tamanho: TamanhoEspacos): number | null {
    for (let pos = 0; pos <= this._capacidadeEspacos - tamanho; pos += 1) {
      if (this.intervaloEstaLivre(pos, tamanho)) {
        return pos;
      }
    }
    return null;
  }

  /** Adiciona um item comprado ao primeiro espaço disponível do tabuleiro. */
  public adicionarItem(item: Item): ItemNoTabuleiro {
    const pos = this.encontrarPosicaoLivre(item.tamanhoEspacos);
    if (pos === null) {
      throw new Error(
        `Sem espaço livre no tabuleiro para "${item.nome}" (${item.tamanhoEspacos} espaço(s)).`,
      );
    }

    this._contadorInstancia += 1;
    const novo: ItemNoTabuleiro = {
      instanciaId: `tab-item-${this._contadorInstancia}`,
      item,
      posicaoInicio: pos,
    };
    this._itens.push(novo);
    return novo;
  }

  /**
   * Move um item para `novaPosicao` (esquerda, meio ou direita).
   * Caso haja itens ocupando o destino, reorganiza automaticamente os demais
   * itens para manter o tabuleiro válido e sem sobreposições.
   */
  public moverItemPara(instanciaId: string, novaPosicao: number): boolean {
    const alvo = this._itens.find((entrada) => entrada.instanciaId === instanciaId);
    if (!alvo) {
      return false;
    }

    const tamanho = alvo.item.tamanhoEspacos;
    const destinoLimitado = Math.max(
      0,
      Math.min(this._capacidadeEspacos - tamanho, Math.round(novaPosicao)),
    );

    // Caso 1: o destino já está totalmente livre — move direto
    if (this.intervaloEstaLivre(destinoLimitado, tamanho, instanciaId)) {
      alvo.posicaoInicio = destinoLimitado;
      return true;
    }

    // Caso 2: tenta reorganizar os outros itens ao redor do destino escolhido
    const outros = this._itens
      .filter((entrada) => entrada.instanciaId !== instanciaId)
      .sort((a, b) => a.posicaoInicio - b.posicaoInicio);

    const posicoesTentativa = new Map<string, number>();
    posicoesTentativa.set(instanciaId, destinoLimitado);

    const ocupado = new Array<boolean>(this._capacidadeEspacos).fill(false);
    for (let i = destinoLimitado; i < destinoLimitado + tamanho; i += 1) {
      ocupado[i] = true;
    }

    for (const outro of outros) {
      const tamOutro = outro.item.tamanhoEspacos;
      const melhorSlot = this.buscarSlotMaisProximo(ocupado, outro.posicaoInicio, tamOutro);
      if (melhorSlot === null) {
        return false;
      }
      posicoesTentativa.set(outro.instanciaId, melhorSlot);
      for (let i = melhorSlot; i < melhorSlot + tamOutro; i += 1) {
        ocupado[i] = true;
      }
    }

    // Aplica as novas posições validadas
    for (const entrada of this._itens) {
      const nova = posicoesTentativa.get(entrada.instanciaId);
      if (nova !== undefined) {
        entrada.posicaoInicio = nova;
      }
    }
    return true;
  }

  private buscarSlotMaisProximo(
    ocupado: readonly boolean[],
    preferido: number,
    tamanho: TamanhoEspacos,
  ): number | null {
    let melhor: number | null = null;
    let menorDistancia = Number.POSITIVE_INFINITY;

    for (let inicio = 0; inicio <= this._capacidadeEspacos - tamanho; inicio += 1) {
      let livre = true;
      for (let i = inicio; i < inicio + tamanho; i += 1) {
        if (ocupado[i]) {
          livre = false;
          break;
        }
      }
      if (livre) {
        const distancia = Math.abs(inicio - preferido);
        if (distancia < menorDistancia) {
          menorDistancia = distancia;
          melhor = inicio;
        }
      }
    }
    return melhor;
  }
}
