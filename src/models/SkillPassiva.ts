import { Raridade } from './Item.js';

export type GatilhoSkill =
  | 'onBattleStart'
  | 'passive'
  | 'onHpBelow50'
  | 'onHpBelow70'
  | 'onDayStart'
  | 'onSellItem'
  | 'onApplyBurn'
  | 'onPoisonTick'
  | 'onBuyWeapon'
  | 'onOverheal'
  | 'onCrit'
  | 'onFatalDamage';

export interface DadosSkillPassiva {
  readonly id: string;
  readonly nome: string;
  readonly raridade: Raridade;
  readonly foco: string;
  readonly gatilho: GatilhoSkill;
  readonly efeito: string;
  readonly icone: string;
}

const ORDEM_RARIDADE_SKILL: readonly Raridade[] = ['Bronze', 'Prata', 'Ouro', 'Diamante'];

const CUSTO_SKILL_POR_RARIDADE: Readonly<Record<Raridade, number>> = {
  Bronze: 4,
  Prata: 6,
  Ouro: 9,
  Diamante: 12,
};

const MULTIPLICADOR_SKILL: Readonly<Record<Raridade, number>> = {
  Bronze: 1,
  Prata: 1.35,
  Ouro: 1.75,
  Diamante: 2.25,
};

/**
 * Representa uma Skill Passiva (medalhão circular exibido fora do tabuleiro).
 * Não ocupa espaço de itens, é permanente na run e reage a gatilhos de combate ou economia.
 */
export class SkillPassiva {
  private readonly _id: string;
  private readonly _nome: string;
  private _raridade: Raridade;
  private readonly _foco: string;
  private readonly _gatilho: GatilhoSkill;
  private readonly _efeito: string;
  private readonly _icone: string;

  constructor(dados: DadosSkillPassiva) {
    this._id = dados.id.trim();
    this._nome = dados.nome.trim();
    this._raridade = dados.raridade;
    this._foco = dados.foco.trim();
    this._gatilho = dados.gatilho;
    this._efeito = dados.efeito.trim();
    this._icone = dados.icone;
  }

  public get id(): string {
    return this._id;
  }

  public get nome(): string {
    return this._nome;
  }

  public get raridade(): Raridade {
    return this._raridade;
  }

  public get foco(): string {
    return this._foco;
  }

  public get gatilho(): GatilhoSkill {
    return this._gatilho;
  }

  public get efeito(): string {
    return this._efeito;
  }

  public get icone(): string {
    return this._icone;
  }

  public get custoOuro(): number {
    return CUSTO_SKILL_POR_RARIDADE[this._raridade];
  }

  public get multiplicadorRaridade(): number {
    return MULTIPLICADOR_SKILL[this._raridade];
  }

  /** Promove a raridade do medalhão para o próximo tier (até Diamante). */
  public promoverRaridade(): boolean {
    const idx = ORDEM_RARIDADE_SKILL.indexOf(this._raridade);
    if (idx < 0 || idx >= ORDEM_RARIDADE_SKILL.length - 1) {
      return false;
    }
    this._raridade = ORDEM_RARIDADE_SKILL[idx + 1];
    return true;
  }

  public clonar(): SkillPassiva {
    return new SkillPassiva({
      id: this._id,
      nome: this._nome,
      raridade: this._raridade,
      foco: this._foco,
      gatilho: this._gatilho,
      efeito: this._efeito,
      icone: this._icone,
    });
  }
}
