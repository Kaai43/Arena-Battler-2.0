import type { Personagem } from './Personagem.js';
import type { SkillPassiva } from './SkillPassiva.js';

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

/** Níveis de raridade (tier) para itens e skills no estilo The Bazaar. */
export type Raridade = 'Bronze' | 'Prata' | 'Ouro' | 'Diamante';

/** Encantamentos especiais concedidos por eventos como Festival/Fonte dos Desejos. */
export type EncantamentoItem = 'Ardente' | 'Toxico' | 'Veloz';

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
  readonly raridade?: Raridade;
  readonly encantamento?: EncantamentoItem | null;
}

const ORDEM_RARIDADE: readonly Raridade[] = ['Bronze', 'Prata', 'Ouro', 'Diamante'];

const MULTIPLICADOR_RARIDADE: Readonly<Record<Raridade, number>> = {
  Bronze: 1,
  Prata: 1.5,
  Ouro: 2.1,
  Diamante: 3.0,
};

export const TOOLTIP_VENENO =
  'Veneno: Causa dano igual ao total de acúmulos a cada 1,0s. IGNORA Escudo (atinge direto a Vida) e NÃO diminui sozinho ao longo da luta.';

export const TOOLTIP_QUEIMADURA =
  'Queimadura: Causa dano rápido a cada 0,5s e causa o DOBRO de dano contra Escudo, mas reduz em -1 acúmulo a cada tick até apagar.';

export interface DetalheStatusAplicado {
  readonly base: number;
  readonly bonus: number;
  readonly total: number;
}

export interface DetalheEscalamentoItem {
  readonly tipoPrincipal: 'DANO' | 'ESCUDO' | 'CURA' | 'VENENO' | 'QUEIMADURA';
  readonly valorBase: number;
  readonly bonusTotal: number;
  readonly valorFinal: number;
  readonly estaEscalado: boolean;
  readonly etiquetaDestaque: string;
  readonly formulaDetalhada: string;
  readonly regraExplicativa: string;
  readonly venenoAplicado: DetalheStatusAplicado | null;
  readonly queimaduraAplicada: DetalheStatusAplicado | null;
}

export interface ContextoEscalamentoItem {
  readonly qtdAmigos?: number;
  readonly skills?: readonly SkillPassiva[];
  readonly bonusCombate?: number;
}

const BONUS_VENDA_RARIDADE: Readonly<Record<Raridade, number>> = {
  Bronze: 0,
  Prata: 1,
  Ouro: 3,
  Diamante: 5,
};

/**
 * Representa um item do catálogo (`itens_catalogo.json`) exibido nas lojas
 * e posicionado no tabuleiro conforme seu tamanho em espaços (1, 2 ou 3),
 * suportando upgrade de raridade, encantamentos e valorização de venda.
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
  private _raridade: Raridade;
  private _encantamento: EncantamentoItem | null;
  private _bonusPoderPermanente: number;
  private _valorVendaExtra: number;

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
    this._raridade = dados.raridade ?? Item.inferirRaridadeInicial(this._custoOuro);
    this._encantamento = dados.encantamento ?? null;
    this._bonusPoderPermanente = 0;
    this._valorVendaExtra = 0;
  }

  public get id(): string {
    return this._id;
  }

  public get nome(): string {
    return this._encantamento ? `${this._nome} (${this._encantamento})` : this._nome;
  }

  public get nomeBase(): string {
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
    if (this._recargaSegundos === null) return null;
    const fatorVeloz = this._encantamento === 'Veloz' ? 0.85 : 1;
    return Number(Math.max(1.0, this._recargaSegundos * fatorVeloz).toFixed(2));
  }

  public get custoOuro(): number {
    return this._custoOuro;
  }

  public get municao(): number | null {
    return this._municao;
  }

  public get efeito(): string {
    const sufixos: string[] = [];
    if (this._raridade !== 'Bronze') {
      sufixos.push(`Tier ${this._raridade} (${MULTIPLICADOR_RARIDADE[this._raridade]}x)`);
    }
    if (this._bonusPoderPermanente > 0) {
      sufixos.push(`+${this._bonusPoderPermanente} Poder`);
    }
    if (this._encantamento === 'Ardente') {
      sufixos.push('Encantamento Ardente: +3 Queimadura');
    } else if (this._encantamento === 'Toxico') {
      sufixos.push('Encantamento Tóxico: +3 Veneno');
    } else if (this._encantamento === 'Veloz') {
      sufixos.push('Encantamento Veloz: -15% Recarga');
    }
    return sufixos.length > 0 ? `${this._efeito} [${sufixos.join(' • ')}]` : this._efeito;
  }

  public get tamanhoEspacos(): TamanhoEspacos {
    return this._tamanhoEspacos;
  }

  public get raridade(): Raridade {
    return this._raridade;
  }

  public get encantamento(): EncantamentoItem | null {
    return this._encantamento;
  }

  public get bonusPoderPermanente(): number {
    return this._bonusPoderPermanente;
  }

  /** Multiplicador numérico da raridade atual (Bronze 1x, Prata 1.5x, Ouro 2.1x, Diamante 3x). */
  public get multiplicadorRaridade(): number {
    return MULTIPLICADOR_RARIDADE[this._raridade];
  }

  /**
   * Valor de venda: 50% do custo base arredondado para cima (mínimo 1g),
   * somado ao bônus de raridade e eventual valorização econômica dinâmica.
   */
  public get valorVenda(): number {
    const base = Math.max(1, Math.ceil(this._custoOuro * 0.5));
    return base + BONUS_VENDA_RARIDADE[this._raridade] + this._valorVendaExtra;
  }

  /** Verifica se o item possui determinada tag (case-insensitive). */
  public possuiTag(tag: string): boolean {
    const alvo = tag.trim().toLowerCase();
    return this._tags.some((t) => t.toLowerCase() === alvo);
  }

  /** Promove o item para o próximo tier de raridade (até Diamante). Retorna `true` se subiu. */
  public promoverRaridade(): boolean {
    const idx = ORDEM_RARIDADE.indexOf(this._raridade);
    if (idx < 0 || idx >= ORDEM_RARIDADE.length - 1) {
      return false;
    }
    this._raridade = ORDEM_RARIDADE[idx + 1];
    return true;
  }

  /** Aplica um encantamento especial ao item. */
  public aplicarEncantamento(encantamento: EncantamentoItem): void {
    this._encantamento = encantamento;
  }

  /** Concede bônus permanente de ataque/poder ao item (ex.: Skill Ferro Afia Ferro). */
  public adicionarPoderPermanente(valor: number): void {
    if (Number.isFinite(valor) && valor > 0) {
      this._bonusPoderPermanente += Math.floor(valor);
    }
  }

  /** Aumenta dinamicamente o valor de venda do item em ouro. */
  public valorizarVenda(valor: number): void {
    if (Number.isFinite(valor) && valor > 0) {
      this._valorVendaExtra += Math.floor(valor);
    }
  }

  /** Cria uma cópia independente deste item (para instâncias distintas na loja/tabuleiro). */
  public clonar(): Item {
    const copia = new Item({
      id: this._id,
      nome: this._nome,
      classe: this._classe,
      tags: this._tags,
      tipo: this._tipo,
      recargaSegundos: this._recargaSegundos,
      custoOuro: this._custoOuro,
      municao: this._municao,
      efeito: this._efeito,
      tamanhoEspacos: this._tamanhoEspacos,
      raridade: this._raridade,
      encantamento: this._encantamento,
    });
    if (this._bonusPoderPermanente > 0) {
      copia.adicionarPoderPermanente(this._bonusPoderPermanente);
    }
    if (this._valorVendaExtra > 0) {
      copia.valorizarVenda(this._valorVendaExtra);
    }
    return copia;
  }

  private static inferirRaridadeInicial(custo: number): Raridade {
    if (custo >= 9) return 'Ouro';
    if (custo >= 6) return 'Prata';
    return 'Bronze';
  }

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

  /**
   * Calcula dinamicamente o valor efetivo da carta (dano, escudo, cura, veneno ou queimadura),
   * detalhando Base + Bônus de escalamento (Fúria, Amigos, Escudo, Raridade e Skills).
   */
  public getDetalheEscalamento(
    portador?: Personagem | null,
    contexto: ContextoEscalamentoItem = {},
  ): DetalheEscalamentoItem {
    const texto = `${this._tags.join(' ')} ${this._efeito}`.toLowerCase();
    const multTier = this.multiplicadorRaridade;
    const qtdAmigos = contexto.qtdAmigos ?? 0;
    const skills = contexto.skills ?? [];
    const bonusCombate = contexto.bonusCombate ?? 0;

    // Detecção de Veneno / Queimadura aplicados pela carta
    let venenoAplicado: DetalheStatusAplicado | null = null;
    if (texto.includes('veneno') || this._encantamento === 'Toxico') {
      const base = Math.max(2, Math.round(2 + this._custoOuro * 0.5));
      const bonusTier = Math.max(0, Math.round(base * (multTier - 1)));
      const bonusEnc = this._encantamento === 'Toxico' ? 3 : 0;
      const bonus = bonusTier + bonusEnc;
      venenoAplicado = { base, bonus, total: base + bonus };
    }

    let queimaduraAplicada: DetalheStatusAplicado | null = null;
    if (texto.includes('queimadura') || texto.includes('incendi') || this._encantamento === 'Ardente') {
      const base = Math.max(2, Math.round(2 + this._custoOuro * 0.5));
      const bonusTier = Math.max(0, Math.round(base * (multTier - 1)));
      const bonusEnc = this._encantamento === 'Ardente' ? 3 : 0;
      const chama = skills.find((s) => s.id === 'skill_11');
      const bonusSkill = chama ? Math.round(2 * chama.multiplicadorRaridade) : 0;
      const bonus = bonusTier + bonusEnc + bonusSkill;
      queimaduraAplicada = { base, bonus, total: base + bonus };
    }

    // 1. Cura
    if (texto.includes('cura') || texto.includes('restaura')) {
      const base = Math.max(8, Math.round(10 + this._custoOuro * 2.2));
      const sede = skills.find((s) => s.id === 'skill_07');
      const multCura = sede ? 1 + 0.25 * sede.multiplicadorRaridade : 1;
      const finalVal = Math.max(base, Math.round((base + this._bonusPoderPermanente) * multTier * multCura));
      const bonus = finalVal - base;
      return {
        tipoPrincipal: 'CURA',
        valorBase: base,
        bonusTotal: bonus,
        valorFinal: finalVal,
        estaEscalado: bonus > 0,
        etiquetaDestaque: `💚 ${finalVal} Cura`,
        formulaDetalhada: `Base: ${base} + ${bonus} (Raridade/Skills) = ${finalVal} de Cura`,
        regraExplicativa: 'Restaura Vida respeitando a Vida Máxima.',
        venenoAplicado,
        queimaduraAplicada,
      };
    }

    // 2. Escudo puro
    if (texto.includes('escudo') && !texto.includes('dano') && !texto.includes('causa')) {
      const base = Math.max(8, Math.round(8 + this._custoOuro * 2.2));
      const bonusDef = portador ? portador.defesa : 0;
      const finalVal = Math.max(base, Math.round((base + bonusDef + this._bonusPoderPermanente) * multTier));
      const bonus = finalVal - base;
      return {
        tipoPrincipal: 'ESCUDO',
        valorBase: base,
        bonusTotal: bonus,
        valorFinal: finalVal,
        estaEscalado: bonus > 0,
        etiquetaDestaque: `🛡️ ${finalVal} Escudo`,
        formulaDetalhada: `Base: ${base} + ${bonus} (Defesa/Raridade) = ${finalVal} de Escudo`,
        regraExplicativa: 'Absorve dano antes da Vida (Queimadura causa 2x em Escudo; Veneno ignora).',
        venenoAplicado,
        queimaduraAplicada,
      };
    }

    // 3. Dano ofensivo (com escalamento explícito por classe!)
    const base = Math.max(6, Math.round(this._custoOuro * 2.5 + (portador ? portador.ataqueBase * 0.5 : 4)));
    const partesBonus: string[] = [];
    let bonusTotal = 0;

    if (portador) {
      if (portador.classe === 'Bárbaro') {
        const pctPerdido = Math.max(0, 1 - portador.vida / portador.vidaMaxima);
        const bonusVidaPerdida = Math.floor((pctPerdido * 100) / 5) * 2;
        const bonusFuria = portador.furia + bonusVidaPerdida;
        if (bonusFuria > 0) {
          bonusTotal += bonusFuria;
          partesBonus.push(`+${bonusFuria} (Fúria/Vida Perdida)`);
        }
      } else if (portador.classe === 'Invocador' && qtdAmigos > 0) {
        const bonusAmigos = qtdAmigos * 4;
        bonusTotal += bonusAmigos;
        partesBonus.push(`+${bonusAmigos} (${qtdAmigos} Amigos x +4)`);
      } else if (portador.classe === 'Paladino' && portador.escudo > 0) {
        const bonusEscudo = Math.floor(portador.escudo * 0.5);
        if (bonusEscudo > 0) {
          bonusTotal += bonusEscudo;
          partesBonus.push(`+${bonusEscudo} (50% Escudo)`);
        }
      }
    }

    const bonusExtra =
      Math.max(0, Math.round(base * (multTier - 1))) + this._bonusPoderPermanente + bonusCombate;
    if (bonusExtra > 0) {
      bonusTotal += bonusExtra;
      partesBonus.push(`+${bonusExtra} (Tier/Buffs)`);
    }

    const valorFinal = base + bonusTotal;
    let regraExplicativa = 'Escala com Ataque do portador, Raridade e Skills Passivas.';
    if (portador?.classe === 'Bárbaro') {
      regraExplicativa = 'Regra: +2 de dano para cada 5% de Vida perdida + Fúria acumulada.';
    } else if (portador?.classe === 'Invocador') {
      regraExplicativa = 'Regra: +4 de dano por cada Amigo no tabuleiro.';
    } else if (portador?.classe === 'Paladino') {
      regraExplicativa = 'Regra: +50% do Escudo atual convertido em poder ofensivo.';
    }

    let etiquetaDestaque = `⚔️ ${valorFinal} Dano`;
    if (venenoAplicado) {
      etiquetaDestaque = `🧪 ${venenoAplicado.total} Veneno • ⚔️ ${valorFinal}`;
    } else if (queimaduraAplicada) {
      etiquetaDestaque = `🔥 ${queimaduraAplicada.total} Fogo • ⚔️ ${valorFinal}`;
    }

    const formulaDetalhada =
      partesBonus.length > 0
        ? `Base: ${base} ${partesBonus.join(' ')} = ${valorFinal} de Dano`
        : `Base: ${base} = ${valorFinal} de Dano`;

    return {
      tipoPrincipal: venenoAplicado ? 'VENENO' : queimaduraAplicada ? 'QUEIMADURA' : 'DANO',
      valorBase: base,
      bonusTotal,
      valorFinal,
      estaEscalado: bonusTotal > 0,
      etiquetaDestaque,
      formulaDetalhada,
      regraExplicativa,
      venenoAplicado,
      queimaduraAplicada,
    };
  }

  /** Monta a linha de descrição exibida no meio da carta (raridade, tipo, tamanho, recarga, custo e venda). */
  public obterDescricao(): string {
    const rotuloTamanho =
      this._tamanhoEspacos === 1 ? '1 espaço' : `${this._tamanhoEspacos} espaços`;
    const partes: string[] = [this._raridade, this._tipo, this._classe, rotuloTamanho];

    if (this._tags.length > 0) {
      partes.push(this._tags.join(', '));
    }
    if (this.recargaSegundos !== null) {
      partes.push(`${this.recargaSegundos}s`);
    }
    if (this._municao !== null) {
      partes.push(`Mun: ${this._municao}`);
    }
    partes.push(`Venda: +${this.valorVenda}g`);
    return partes.join(' • ');
  }
}
