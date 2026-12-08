import { Personagem, SkillPassiva } from '../models/index.js';
import { PeriodoCombate } from './MotorBatalhaTicks.js';
import { ResultadoViradaDiaEconomia, SistemaOuro } from './SistemaOuro.js';

export type TipoDeRound = 'PREPARACAO' | 'PVE' | 'PVP';

export interface ResultadoDeRound {
  readonly diaAtual: number;
  readonly roundAtual: number;
  readonly horaAtual: number;
  readonly roundsPorDia: number;
  readonly periodo: PeriodoCombate;
  readonly tipoRound: TipoDeRound;
  readonly ouroGanho: number;
  readonly virouDia: boolean;
  readonly resumoViradaDia?: ResultadoViradaDiaEconomia;
}

/**
 * Controla a progressão de Dias e Horas (1..6) da partida:
 * - Horas 1 e 2: Dia (Preparação — favorece mercado, defesa e escudo)
 * - Hora 3: Dia (Combate PvE — escolha de monstro Bronze/Prata/Ouro)
 * - Horas 4 e 5: Noite (Preparação Noturna — encontros raros e arriscados)
 * - Hora 6: Noite (Combate Principal contra Fantasma/Chefe)
 * Na virada para um novo Dia, paga automaticamente `_rendaDiaria` + juros (`skill_08`).
 */
export class CicloDeDias {
  private _diaAtual: number;
  private _roundAtual: number;
  private readonly _roundsPorDia: number;
  private readonly _roundPvE: number;
  private readonly _roundPvP: number;
  private readonly _ouroInicial: number;
  private _incomePorRound: number;
  private _prestigio: number;

  constructor(ouroInicial = 5, incomeDiario = 5, roundsPorDia = 6) {
    this._diaAtual = 1;
    this._roundAtual = 1;
    this._roundsPorDia = Math.max(2, Math.floor(roundsPorDia));
    this._roundPvE = 3;
    this._roundPvP = this._roundsPorDia;
    this._ouroInicial = Math.max(0, Math.floor(ouroInicial));
    this._incomePorRound = Math.max(0, Math.floor(incomeDiario));
    this._prestigio = 20;
  }

  public get diaAtual(): number {
    return this._diaAtual;
  }

  public get roundAtual(): number {
    return this._roundAtual;
  }

  /** Alias semântico de `roundAtual` (Hora 1 a 6 do Dia). */
  public get horaAtual(): number {
    return this._roundAtual;
  }

  public get roundsPorDia(): number {
    return this._roundsPorDia;
  }

  public get ouroInicial(): number {
    return this._ouroInicial;
  }

  public get incomePorRound(): number {
    return this._incomePorRound;
  }

  public set incomePorRound(valor: number) {
    if (!Number.isFinite(valor) || valor < 0) {
      throw new Error('A renda deve ser um número válido maior ou igual a zero.');
    }
    this._incomePorRound = Math.floor(valor);
  }

  public get prestigio(): number {
    return this._prestigio;
  }

  /** Retorna `'DIA'` nas Horas 1–3 e `'NOITE'` nas Horas 4–6. */
  public obterPeriodo(hora = this._roundAtual): PeriodoCombate {
    return hora <= 3 ? 'DIA' : 'NOITE';
  }

  /** Identifica se a hora informada é Preparação, PvE (Hora 3) ou PvP (Hora 6). */
  public obterTipoDeRound(round = this._roundAtual): TipoDeRound {
    if (round === this._roundPvE) {
      return 'PVE';
    }
    if (round === this._roundPvP) {
      return 'PVP';
    }
    return 'PREPARACAO';
  }

  public obterRotuloTipoRound(tipo = this.obterTipoDeRound()): string {
    const periodoTxt = this.obterPeriodo() === 'DIA' ? '☀ Dia' : '🌙 Noite';
    switch (tipo) {
      case 'PVE':
        return `${periodoTxt} • Combate PvE`;
      case 'PVP':
        return `${periodoTxt} • Batalha Fantasma`;
      default:
        return `${periodoTxt} • Encontros`;
    }
  }

  /** Desconta Prestígio ao perder uma luta noturna contra Fantasma (mínimo 0). */
  public descontarPrestigioDerrota(): number {
    const perda = Math.min(this._prestigio, this._diaAtual);
    this._prestigio = Math.max(0, this._prestigio - perda);
    return perda;
  }

  /**
   * Avança 1 Hora no relógio da partida.
   * Ao virar do fim da Hora 6 para a Hora 1 do próximo Dia, paga automaticamente
   * a Renda Diária do jogador + Juros Compostos (`skill_08`).
   */
  public avancarHora(
    personagem: Personagem,
    skills: readonly SkillPassiva[] = [],
  ): ResultadoDeRound {
    let virouDia = false;
    let ouroGanho = 0;
    let resumoViradaDia: ResultadoViradaDiaEconomia | undefined;

    if (this._roundAtual >= this._roundsPorDia) {
      this._roundAtual = 1;
      this._diaAtual += 1;
      virouDia = true;
      resumoViradaDia = SistemaOuro.processarInicioDeDia(personagem, skills);
      ouroGanho = resumoViradaDia.totalGanho;
    } else {
      this._roundAtual += 1;
    }

    return {
      diaAtual: this._diaAtual,
      roundAtual: this._roundAtual,
      horaAtual: this._roundAtual,
      roundsPorDia: this._roundsPorDia,
      periodo: this.obterPeriodo(),
      tipoRound: this.obterTipoDeRound(),
      ouroGanho,
      virouDia,
      resumoViradaDia,
    };
  }

  /** Mantém compatibilidade com chamadas existentes de avanço de rodada. */
  public avancarRound(
    personagem: Personagem,
    skills: readonly SkillPassiva[] = [],
  ): ResultadoDeRound {
    return this.avancarHora(personagem, skills);
  }
}
