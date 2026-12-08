import { CONFIG_ARENA } from './Config.js';
import { Personagem } from './Personagem.js';

export interface CriaturaAuxiliar {
  readonly nome: string;
  readonly poder: number;
}

/**
 * Subclasse Invocador: mantém criaturas auxiliares (`_criaturas`) com poder próprio
 * que escalam o dano causado pelo grupo em combate.
 */
export class Invocador extends Personagem {
  private _criaturas: CriaturaAuxiliar[];

  constructor(id: string, nome: string) {
    const cfg = CONFIG_ARENA.classes.Invocador;
    super(id, nome, {
      vidaMaxima: cfg.vidaMaxima,
      ataque: cfg.ataque,
      defesa: cfg.defesa,
      aceleracao: cfg.aceleracao,
      escudo: cfg.escudo,
      ouro: CONFIG_ARENA.economia.ouroInicial,
    });
    this._criaturas = [{ nome: 'Familiar Arcano', poder: cfg.bonusDanoPorCriatura }];
  }

  public get classe(): string {
    return 'Invocador';
  }

  public get criaturas(): readonly CriaturaAuxiliar[] {
    return [...this._criaturas];
  }

  /** Invoca uma nova criatura auxiliar respeitando o limite de grupo. */
  public invocarCriatura(
    nomeCriatura: string,
    poder: number = CONFIG_ARENA.classes.Invocador.bonusDanoPorCriatura,
  ): boolean {
    const nomeLimpo = nomeCriatura.trim();
    if (!nomeLimpo || this._criaturas.length >= CONFIG_ARENA.classes.Invocador.limiteCriaturas) {
      return false;
    }
    this._criaturas.push({ nome: nomeLimpo, poder: Math.max(1, Math.floor(poder)) });
    return true;
  }

  /** Sobrescrita: soma ao dano base o poder acumulado de todas as criaturas auxiliares ativas. */
  public override calcularDano(): number {
    const danoBase = super.calcularDano();
    const bonusGrupo = this._criaturas.reduce((soma, c) => soma + c.poder, 0);
    return danoBase + bonusGrupo;
  }
}
