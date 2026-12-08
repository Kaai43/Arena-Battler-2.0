import { InventarioCheioError } from '../errors/index.js';
import {
  Item,
  ItemSerializadoFantasma,
  Personagem,
  SkillPassiva,
  TamanhoEspacos,
} from '../models/index.js';

export interface ItemNoTabuleiro {
  readonly instanciaId: string;
  readonly item: Item;
  posicaoInicio: number;
}

export interface ItemNoBau {
  readonly instanciaId: string;
  readonly item: Item;
}

export interface OpcoesVendaItem {
  readonly tagCompradorEspecial?: string;
}

export interface ResultadoVendaItem {
  readonly item: Item;
  readonly ouroBase: number;
  readonly bonusComprador: number;
  readonly bonusSkills: number;
  readonly ouroTotal: number;
  readonly ouroGanho: number;
  readonly skillsAtivadas: readonly string[];
}

export interface ResultadoAquisicaoItem {
  readonly entradaTabuleiro?: ItemNoTabuleiro;
  readonly entradaBau?: ItemNoBau;
  readonly fezUpgrade: boolean;
  readonly itemAfetado: Item;
  readonly skillsAtivadas: readonly string[];
}

/**
 * Gerencia o tabuleiro ativo (10 espaços), a mochila/reserva (Baú),
 * a coleção de Skills Passivas (medalhões fora do tabuleiro), upgrades automáticos
 * e gatilhos de economia (`onBuyWeapon` e `onSellItem`).
 */
export class Tabuleiro {
  private readonly _capacidadeEspacos: number;
  private readonly _limiteBau: number;
  private _itens: ItemNoTabuleiro[];
  private _inventarioBau: ItemNoBau[];
  private _skills: SkillPassiva[];
  private _contadorInstancia: number;

  constructor(capacidadeEspacos = 10, limiteBau = 12) {
    this._capacidadeEspacos = Math.max(3, Math.floor(capacidadeEspacos));
    this._limiteBau = Math.max(4, Math.floor(limiteBau));
    this._itens = [];
    this._inventarioBau = [];
    this._skills = [];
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

  public get skills(): readonly SkillPassiva[] {
    return [...this._skills];
  }

  public get espacosOcupados(): number {
    return this._itens.reduce((total, entrada) => total + entrada.item.tamanhoEspacos, 0);
  }

  public limpar(): void {
    this._itens = [];
    this._inventarioBau = [];
    this._skills = [];
  }

  // -------------------------------------------------------------------------
  // Skills Passivas (Medalhões fora do tabuleiro)
  // -------------------------------------------------------------------------

  /**
   * Adiciona uma nova Skill Passiva ou promove sua raridade caso o jogador já a possua.
   */
  public adicionarOuPromoverSkill(
    skill: SkillPassiva,
    personagem?: Personagem,
  ): { skill: SkillPassiva; promoveu: boolean } {
    const existente = this._skills.find((s) => s.id === skill.id);
    if (existente) {
      const promoveu = existente.promoverRaridade();
      return { skill: existente, promoveu };
    }
    const copia = skill.clonar();
    this._skills.push(copia);
    personagem?.adicionarSkillId(copia.id);
    return { skill: copia, promoveu: false };
  }

  public buscarSkill(skillId: string): SkillPassiva | undefined {
    return this._skills.find((s) => s.id === skillId);
  }

  // -------------------------------------------------------------------------
  // Consultas e Upgrades de Itens
  // -------------------------------------------------------------------------

  /** Verifica se há algum item com a tag informada no tabuleiro ou na mochila. */
  public possuiAlgumItemComTag(tag: string): boolean {
    return (
      this._itens.some((e) => e.item.possuiTag(tag)) ||
      this._inventarioBau.some((e) => e.item.possuiTag(tag))
    );
  }

  /** Lista todos os itens (tabuleiro + mochila) elegíveis para upgrade (Bronze ou Prata). */
  public listarItensPromoviveis(): Item[] {
    const todos = [
      ...this._itens.map((e) => e.item),
      ...this._inventarioBau.map((e) => e.item),
    ];
    return todos.filter((item) => item.raridade === 'Bronze' || item.raridade === 'Prata');
  }

  /** Procura um item de mesmo `id` já possuído e promove sua raridade sem ocupar novo slot. */
  public tentarUpgradeItemExistente(itemId: string): Item | null {
    const noTab = this._itens.find((e) => e.item.id === itemId);
    if (noTab && noTab.item.promoverRaridade()) {
      return noTab.item;
    }
    const noBau = this._inventarioBau.find((e) => e.item.id === itemId);
    if (noBau && noBau.item.promoverRaridade()) {
      return noBau.item;
    }
    return null;
  }

  /**
   * Compra/recebe um item: faz upgrade automático se duplicado, posiciona no tabuleiro
   * (ou mochila se tabuleiro cheio) e dispara gatilhos como `skill_13` (Ferro Afia Ferro).
   */
  public adquirirItem(
    itemOriginal: Item,
    permitirMochila = true,
  ): ResultadoAquisicaoItem {
    const skillsAtivadas: string[] = [];
    const promovido = this.tentarUpgradeItemExistente(itemOriginal.id);
    if (promovido) {
      this.dispararOnBuyWeapon(promovido, skillsAtivadas);
      return {
        fezUpgrade: true,
        itemAfetado: promovido,
        skillsAtivadas,
      };
    }

    const item = itemOriginal.clonar();
    const pos = this.encontrarPosicaoLivre(item.tamanhoEspacos);
    if (pos !== null) {
      this._contadorInstancia += 1;
      const novo: ItemNoTabuleiro = {
        instanciaId: `tab-item-${this._contadorInstancia}`,
        item,
        posicaoInicio: pos,
      };
      this._itens.push(novo);
      this.dispararOnBuyWeapon(item, skillsAtivadas);
      return {
        entradaTabuleiro: novo,
        fezUpgrade: false,
        itemAfetado: item,
        skillsAtivadas,
      };
    }

    if (permitirMochila && this._inventarioBau.length < this._limiteBau) {
      this._contadorInstancia += 1;
      const novoBau: ItemNoBau = {
        instanciaId: `tab-item-${this._contadorInstancia}`,
        item,
      };
      this._inventarioBau.push(novoBau);
      this.dispararOnBuyWeapon(item, skillsAtivadas);
      return {
        entradaBau: novoBau,
        fezUpgrade: false,
        itemAfetado: item,
        skillsAtivadas,
      };
    }

    throw new InventarioCheioError(
      `Sem espaço no tabuleiro ou na mochila para "${item.nome}" (${item.tamanhoEspacos} espaço(s)).`,
    );
  }

  /** Compatibilidade direta para adicionar ao tabuleiro ativo. */
  public adicionarItem(item: Item): ItemNoTabuleiro {
    const pos = this.encontrarPosicaoLivre(item.tamanhoEspacos);
    if (pos === null) {
      throw new InventarioCheioError(
        `Sem espaço livre no tabuleiro para "${item.nome}" (${item.tamanhoEspacos} espaço(s)).`,
      );
    }

    const copia = item.clonar();
    this._contadorInstancia += 1;
    const novo: ItemNoTabuleiro = {
      instanciaId: `tab-item-${this._contadorInstancia}`,
      item: copia,
      posicaoInicio: pos,
    };
    this._itens.push(novo);
    this.dispararOnBuyWeapon(copia, []);
    return novo;
  }

  private dispararOnBuyWeapon(itemComprado: Item, skillsAtivadas: string[]): void {
    const ehArma =
      itemComprado.possuiTag('Arma') ||
      itemComprado.nome.toLowerCase().includes('espada') ||
      itemComprado.nome.toLowerCase().includes('adaga') ||
      itemComprado.nome.toLowerCase().includes('arco') ||
      itemComprado.nome.toLowerCase().includes('machado');

    if (!ehArma) return;

    const ferroAfia = this.buscarSkill('skill_13');
    if (ferroAfia && this._itens.length > 0) {
      const ordenados = this.itens;
      const maisAEsquerda = ordenados[0];
      const bonus = Math.round(4 * ferroAfia.multiplicadorRaridade);
      maisAEsquerda.item.adicionarPoderPermanente(bonus);
      skillsAtivadas.push(ferroAfia.id);
    }
  }

  // -------------------------------------------------------------------------
  // Movimentação Tabuleiro <-> Mochila (Baú) e Venda Completa (`onSell`)
  // -------------------------------------------------------------------------

  public moverParaBau(instanciaId: string): ItemNoBau | null {
    if (this._inventarioBau.length >= this._limiteBau) {
      throw new InventarioCheioError('A mochila (Baú) atingiu sua capacidade máxima.');
    }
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

  public equiparDoBau(instanciaId: string): ItemNoTabuleiro {
    const indice = this._inventarioBau.findIndex((entrada) => entrada.instanciaId === instanciaId);
    if (indice === -1) {
      throw new Error('Item não encontrado na mochila.');
    }

    const alvo = this._inventarioBau[indice];
    const pos = this.encontrarPosicaoLivre(alvo.item.tamanhoEspacos);
    if (pos === null) {
      throw new InventarioCheioError(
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

  public static calcularValorVenda(item: Item, tagCompradorEspecial?: string): number {
    const bonusEspecial =
      tagCompradorEspecial && item.possuiTag(tagCompradorEspecial) ? 1 : 0;
    return item.valorVenda + bonusEspecial;
  }

  /**
   * Vende um item do tabuleiro ou da mochila, dispara gatilhos `onSellItem`
   * (como `skill_09` Barganha de Mercado e valorização de itens de Propriedade na mochila)
   * e credita o ouro total ao personagem.
   */
  public venderItem(
    instanciaId: string,
    personagem: Personagem,
    opcoes: OpcoesVendaItem = {},
  ): ResultadoVendaItem | null {
    let itemRemovido: Item | null = null;

    const idxTab = this._itens.findIndex((entrada) => entrada.instanciaId === instanciaId);
    if (idxTab !== -1) {
      itemRemovido = this._itens.splice(idxTab, 1)[0].item;
    } else {
      const idxBau = this._inventarioBau.findIndex(
        (entrada) => entrada.instanciaId === instanciaId,
      );
      if (idxBau !== -1) {
        itemRemovido = this._inventarioBau.splice(idxBau, 1)[0].item;
      }
    }

    if (!itemRemovido) {
      return null;
    }

    const ouroBase = itemRemovido.valorVenda;
    const bonusComprador =
      opcoes.tagCompradorEspecial && itemRemovido.possuiTag(opcoes.tagCompradorEspecial)
        ? 1
        : 0;

    let bonusSkills = 0;
    const skillsAtivadas: string[] = [];

    // Skill 09 — Barganha de Mercado: +1g extra e +2 Vida Máxima permanente ao vender
    const barganha = this.buscarSkill('skill_09');
    if (barganha) {
      const ouroExtra = Math.max(1, Math.floor(1 * barganha.multiplicadorRaridade));
      const vidaExtra = Math.max(2, Math.round(2 * barganha.multiplicadorRaridade));
      bonusSkills += ouroExtra;
      personagem.ganharVidaMaximaPermanente(vidaExtra);
      skillsAtivadas.push(barganha.id);
    }

    // Hook onSell por item: vender Consumivel concede +2 Vida Máxima permanente
    if (itemRemovido.possuiTag('Consumivel')) {
      personagem.ganharVidaMaximaPermanente(2);
    }

    // Hook econômico: itens com tag Propriedade guardados na mochila valorizam +1g a cada venda
    for (const guardado of this._inventarioBau) {
      if (guardado.item.possuiTag('Propriedade')) {
        guardado.item.valorizarVenda(1);
      }
    }

    const ouroTotal = ouroBase + bonusComprador + bonusSkills;
    personagem.ganharOuro(ouroTotal);

    return {
      item: itemRemovido,
      ouroBase,
      bonusComprador,
      bonusSkills,
      ouroTotal,
      ouroGanho: ouroTotal,
      skillsAtivadas,
    };
  }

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
      if (inicio <= outroFim && fim >= outroInicio) {
        return false;
      }
    }
    return true;
  }

  public encontrarPosicaoLivre(tamanho: TamanhoEspacos): number | null {
    for (let pos = 0; pos <= this._capacidadeEspacos - tamanho; pos += 1) {
      if (this.intervaloEstaLivre(pos, tamanho)) {
        return pos;
      }
    }
    return null;
  }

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

    if (this.intervaloEstaLivre(destinoLimitado, tamanho, instanciaId)) {
      alvo.posicaoInicio = destinoLimitado;
      return true;
    }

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

    for (const entrada of this._itens) {
      const nova = posicoesTentativa.get(entrada.instanciaId);
      if (nova !== undefined) {
        entrada.posicaoInicio = nova;
      }
    }
    return true;
  }

  public serializarItensParaFantasma(): ItemSerializadoFantasma[] {
    return this.itens.map((entrada) => ({
      id: entrada.item.id,
      raridade: entrada.item.raridade,
      encantamento: entrada.item.encantamento,
      bonusPoder: entrada.item.bonusPoderPermanente,
    }));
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
