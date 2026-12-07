import { Item, TamanhoEspacos } from '../models/index.js';

export interface ItemNoTabuleiro {
  readonly instanciaId: string;
  readonly item: Item;
  posicaoInicio: number;
}

/**
 * Gerencia o tabuleiro de itens do jogador (esquerda, meio e direita)
 * respeitando o tamanho em espaços (1, 2 ou 3) de cada arma/item e o inventário (Baú).
 */
export class Tabuleiro {
  private readonly _capacidadeEspacos: number;
  private _itens: ItemNoTabuleiro[];
  private _inventarioBau: Item[];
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

  public get inventarioBau(): readonly Item[] {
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
