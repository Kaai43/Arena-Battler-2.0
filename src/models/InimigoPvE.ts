import { AtributosIniciais, Personagem } from './Personagem.js';

export type DificuldadePvE = 'FACIL' | 'MEDIO' | 'DIFICIL' | 'CHEFE';

export interface ConfiguracaoInimigoPvE extends AtributosIniciais {
  readonly dificuldade: DificuldadePvE;
  readonly ordemDificuldade: number;
  readonly recompensaOuro: number;
  readonly descricao: string;
}

/**
 * Classe base abstrata para inimigos do round PvE (Round 3 de cada dia).
 * Herda de `Personagem` para reaproveitar combate, vida, defesa, escudo e aceleração.
 */
export abstract class InimigoPvE extends Personagem {
  private readonly _dificuldade: DificuldadePvE;
  private readonly _ordemDificuldade: number;
  private readonly _recompensaOuro: number;
  private readonly _descricao: string;

  protected constructor(id: string, nome: string, config: ConfiguracaoInimigoPvE) {
    super(id, nome, {
      vidaMaxima: config.vidaMaxima,
      ataque: config.ataque,
      defesa: config.defesa,
      aceleracao: config.aceleracao,
      escudo: config.escudo ?? 0,
      ouro: 0,
    });
    this._dificuldade = config.dificuldade;
    this._ordemDificuldade = config.ordemDificuldade;
    this._recompensaOuro = Math.max(0, Math.floor(config.recompensaOuro));
    this._descricao = config.descricao.trim();
  }

  public get dificuldade(): DificuldadePvE {
    return this._dificuldade;
  }

  /** Posição na régua de dificuldade: 1 (esquerda, mais fácil) até 4 (direita, mais difícil). */
  public get ordemDificuldade(): number {
    return this._ordemDificuldade;
  }

  public get recompensaOuro(): number {
    return this._recompensaOuro;
  }

  public get descricao(): string {
    return this._descricao;
  }
}

/** 1 (Esquerda — Mais fácil): inimigo introdutório com atributos baixos. */
export class SlimeErrante extends InimigoPvE {
  constructor(id = 'pve-slime') {
    super(id, 'Slime Errante', {
      vidaMaxima: 55,
      ataque: 7,
      defesa: 2,
      aceleracao: 6,
      escudo: 0,
      dificuldade: 'FACIL',
      ordemDificuldade: 1,
      recompensaOuro: 4,
      descricao: 'Inimigo mais fácil. Ideal para garantir ouro seguro no início da partida.',
    });
  }

  public get classe(): string {
    return 'PvE — Fácil';
  }
}

/** 2 (Centro-esquerda — Médio): inimigo ágil com dano moderado. */
export class GoblinSaqueador extends InimigoPvE {
  constructor(id = 'pve-goblin') {
    super(id, 'Goblin Saqueador', {
      vidaMaxima: 85,
      ataque: 12,
      defesa: 4,
      aceleracao: 12,
      escudo: 4,
      dificuldade: 'MEDIO',
      ordemDificuldade: 2,
      recompensaOuro: 7,
      descricao: 'Inimigo intermediário. Ataca rápido e entrega recompensa equilibrada.',
    });
  }

  public get classe(): string {
    return 'PvE — Médio';
  }
}

/** 3 (Centro-direita — Difícil): guerreiro blindado com defesa e escudo altos. */
export class CavaleiroSombrio extends InimigoPvE {
  constructor(id = 'pve-cavaleiro') {
    super(id, 'Cavaleiro Sombrio', {
      vidaMaxima: 130,
      ataque: 17,
      defesa: 8,
      aceleracao: 14,
      escudo: 12,
      dificuldade: 'DIFICIL',
      ordemDificuldade: 3,
      recompensaOuro: 11,
      descricao: 'Inimigo difícil. Alta resistência física e boa recompensa em ouro.',
    });
  }

  public get classe(): string {
    return 'PvE — Difícil';
  }
}

/** 4 (Direita — Mais difícil / Chefe): desafio máximo do round PvE. */
export class DragaoDaArena extends InimigoPvE {
  constructor(id = 'pve-dragao') {
    super(id, 'Dragão da Arena', {
      vidaMaxima: 195,
      ataque: 24,
      defesa: 11,
      aceleracao: 18,
      escudo: 20,
      dificuldade: 'CHEFE',
      ordemDificuldade: 4,
      recompensaOuro: 18,
      descricao: 'Inimigo mais difícil. Exige build forte, mas concede a maior recompensa.',
    });
  }

  public get classe(): string {
    return 'PvE — Chefe';
  }
}

/**
 * Retorna os 4 esqueletos de inimigos PvE ordenados da esquerda (mais fácil)
 * até a direita (mais difícil).
 */
export function criarInimigosPvEOrdenados(): InimigoPvE[] {
  return [
    new SlimeErrante(),
    new GoblinSaqueador(),
    new CavaleiroSombrio(),
    new DragaoDaArena(),
  ].sort((a, b) => a.ordemDificuldade - b.ordemDificuldade);
}
