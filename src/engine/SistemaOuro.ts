import { Carta, Personagem, Raridade, SkillPassiva } from '../models/index.js';

const RECOMPENSA_POR_RARIDADE: Readonly<Record<Raridade, number>> = {
  Bronze: 3,
  Prata: 4,
  Ouro: 5,
  Diamante: 7,
};

export interface ResultadoViradaDiaEconomia {
  readonly rendaBase: number;
  readonly jurosExtras: number;
  readonly totalGanho: number;
  readonly skillsAtivadas: readonly string[];
}

/**
 * Controla operações econômicas da arena: renda diária, juros compostos (`skill_08`),
 * reroll transparente (`OuroInsuficienteError`) e recompensas escalonadas por raridade.
 */
export class SistemaOuro {
  private readonly _recompensaBaseVitoria: number;

  constructor(recompensaBaseVitoria = 4) {
    this._recompensaBaseVitoria = Math.max(1, Math.floor(recompensaBaseVitoria));
  }

  public get recompensaBaseVitoria(): number {
    return this._recompensaBaseVitoria;
  }

  /** Compra uma carta consumindo ouro (lança `OuroInsuficienteError` se faltar saldo). */
  public comprarCarta(personagem: Personagem, carta: Carta): void {
    personagem.gastarOuro(carta.custoOuro);
    personagem.adicionarCarta(carta);
  }

  /** Executa reroll pago na loja (lança `OuroInsuficienteError` se faltar saldo). */
  public pagarReroll(personagem: Personagem, custoReroll: number): number {
    const custo = Math.max(1, Math.floor(custoReroll));
    personagem.gastarOuro(custo);
    return custo;
  }

  /** Concede recompensa de combate escalonada pela dificuldade/raridade do encontro. */
  public concederRecompensaPorRaridade(personagem: Personagem, raridade: Raridade): number {
    const valor = RECOMPENSA_POR_RARIDADE[raridade];
    personagem.ganharOuro(valor);
    return valor;
  }

  /** Concede recompensa de ouro genérica com multiplicador. */
  public concederRecompensaVitoria(personagem: Personagem, multiplicador = 1): number {
    const valor = Math.max(1, Math.floor(this._recompensaBaseVitoria * multiplicador));
    personagem.ganharOuro(valor);
    return valor;
  }

  /**
   * Processa o início de um novo Dia: calcula juros compostos (`skill_08`) sobre
   * o saldo acumulado antes da renda, entrega `_rendaDiaria` e limpa buffs temporários.
   */
  public static processarInicioDeDia(
    personagem: Personagem,
    skills: readonly SkillPassiva[] = [],
  ): ResultadoViradaDiaEconomia {
    const skillsAtivadas: string[] = [];
    let jurosExtras = 0;

    const jurosSkill = skills.find((s) => s.id === 'skill_08');
    if (jurosSkill) {
      const tetoJuros = Math.round(5 * jurosSkill.multiplicadorRaridade);
      jurosExtras = Math.min(tetoJuros, Math.floor(personagem.ouro / 10));
      if (jurosExtras > 0) {
        personagem.ganharOuro(jurosExtras);
        skillsAtivadas.push(jurosSkill.id);
      }
    }

    const rendaBase = personagem.receberRendaDiaria();
    personagem.limparBuffsDoDia();

    return {
      rendaBase,
      jurosExtras,
      totalGanho: rendaBase + jurosExtras,
      skillsAtivadas,
    };
  }
}
