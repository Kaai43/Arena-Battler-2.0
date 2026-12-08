import { BatalhaObrigatoriaError } from '../errors/index.js';
import { CONFIG_ARENA, Personagem, SkillPassiva } from '../models/index.js';
import { PeriodoCombate } from './MotorBatalhaTicks.js';
import { ResultadoViradaDiaEconomia, SistemaOuro } from './SistemaOuro.js';

export type TipoDeRound = 'PREPARACAO' | 'PVE' | 'PVP';

export type EstadoCampanhaRun = 'EM_ANDAMENTO' | 'VITORIA_SUPREMA' | 'ELIMINADO';

export interface ResultadoDeRound {
  readonly diaAtual: number;
  readonly roundAtual: number;
  readonly horaAtual: number;
  readonly roundsPorDia: number;
  readonly periodo: PeriodoCombate;
  readonly tipoRound: TipoDeRound;
  readonly combatePendente: boolean;
  readonly ouroGanho: number;
  readonly virouDia: boolean;
  readonly resumoViradaDia?: ResultadoViradaDiaEconomia;
}

/**
 * Controla a progressão de Dias e Horas (1..6), a trava de combate obrigatório
 * (`_combatePendente`), a Vida Geral (`_vidaGeral` = 10/10) e a meta de 10 Vitórias
 * padronizada para os Modos 2 (Sobrevivência) e 3 (Arena de Fantasmas).
 */
export class CicloDeDias {
  private _diaAtual: number;
  private _roundAtual: number;
  private readonly _roundsPorDia: number;
  private readonly _roundPvE: number;
  private readonly _roundPvP: number;
  private readonly _ouroInicial: number;
  private _incomePorRound: number;
  private _vidaGeral: number;
  private readonly _vidaGeralMaxima: number;
  private _vitorias: number;
  private readonly _metaVitorias: number;
  private _combatePendente: boolean;

  constructor(ouroInicial = 5, incomeDiario = 5, roundsPorDia = 6) {
    this._diaAtual = 1;
    this._roundAtual = 1;
    this._roundsPorDia = Math.max(2, Math.floor(roundsPorDia));
    this._roundPvE = CONFIG_ARENA.ciclo.horaPvE;
    this._roundPvP = this._roundsPorDia;
    this._ouroInicial = Math.max(0, Math.floor(ouroInicial));
    this._incomePorRound = Math.max(0, Math.floor(incomeDiario));
    this._vidaGeralMaxima = CONFIG_ARENA.ciclo.vidaGeralMaxima;
    this._vidaGeral = this._vidaGeralMaxima;
    this._vitorias = 0;
    this._metaVitorias = CONFIG_ARENA.ciclo.metaVitoriasRun;
    this._combatePendente = false;
  }

  public get diaAtual(): number {
    return this._diaAtual;
  }

  public get roundAtual(): number {
    return this._roundAtual;
  }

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

  /** Vida Geral (Prestígio) da campanha: inicia em 10/10. */
  public get vidaGeral(): number {
    return this._vidaGeral;
  }

  public get vidaGeralMaxima(): number {
    return this._vidaGeralMaxima;
  }

  /** Alias de compatibilidade para Prestígio = Vida Geral. */
  public get prestigio(): number {
    return this._vidaGeral;
  }

  /** Vitórias acumuladas na run (meta: 10 vitórias). */
  public get vitorias(): number {
    return this._vitorias;
  }

  public get metaVitorias(): number {
    return this._metaVitorias;
  }

  /** Trava de segurança: `true` quando há combate PvE (Hora 3) ou PvP (Hora 6) obrigatório pendente. */
  public get combatePendente(): boolean {
    return this._combatePendente;
  }

  /** Estado atual da campanha: em andamento, vitória suprema (10 vitórias) ou eliminado (0 vida geral). */
  public get estadoCampanha(): EstadoCampanhaRun {
    if (this._vitorias >= this._metaVitorias) return 'VITORIA_SUPREMA';
    if (this._vidaGeral <= 0) return 'ELIMINADO';
    return 'EM_ANDAMENTO';
  }

  /** Retorna `'DIA'` nas Horas 1–3 e `'NOITE'` nas Horas 4–6. */
  public obterPeriodo(hora = this._roundAtual): PeriodoCombate {
    return hora <= 3 ? 'DIA' : 'NOITE';
  }

  /** Identifica se a hora informada é Preparação, PvE (Hora 3) ou PvP (Hora 6). */
  public obterTipoDeRound(round = this._roundAtual): TipoDeRound {
    if (round === this._roundPvE) return 'PVE';
    if (round === this._roundPvP) return 'PVP';
    return 'PREPARACAO';
  }

  public obterRotuloTipoRound(tipo = this.obterTipoDeRound()): string {
    const periodoTxt = this.obterPeriodo() === 'DIA' ? '☀ Dia' : '🌙 Noite';
    switch (tipo) {
      case 'PVE':
        return `${periodoTxt} • Combate PvE Obrigatório`;
      case 'PVP':
        return `${periodoTxt} • Batalha Fantasma Obrigatória`;
      default:
        return `${periodoTxt} • Encontros`;
    }
  }

  /**
   * Registra a conclusão de um combate obrigatório, liberando `_combatePendente = false`
   * e aplicando as regras de Vida Geral e Vitórias:
   * - Vitória em PvP/Sobrevivência: `_vitorias += 1`
   * - Derrota em PvE: NÃO perde Vida Geral (apenas libera o avanço)
   * - Derrota em PvP/Sobrevivência: perde `diaAtual` de Vida Geral (mínimo 0)
   */
  public registrarResultadoCombate(opcoes: {
    venceu: boolean;
    ehPvP: boolean;
  }): { perdaVidaGeral: number; estadoCampanha: EstadoCampanhaRun } {
    this._combatePendente = false;
    let perdaVidaGeral = 0;

    if (opcoes.venceu) {
      if (opcoes.ehPvP) {
        this._vitorias += 1;
      }
    } else if (opcoes.ehPvP) {
      perdaVidaGeral = this.descontarPrestigioDerrota();
    }

    return {
      perdaVidaGeral,
      estadoCampanha: this.estadoCampanha,
    };
  }

  /** Desconta Vida Geral (Prestígio) igual ao Dia atual ao perder um combate PvP/Sobrevivência. */
  public descontarPrestigioDerrota(): number {
    const perda = Math.min(this._vidaGeral, this._diaAtual);
    this._vidaGeral = Math.max(0, this._vidaGeral - perda);
    return perda;
  }

  /**
   * Avança 1 Hora no relógio da partida.
   * Lança `BatalhaObrigatoriaError` se `_combatePendente === true`.
   * Ao entrar na Hora 3 (PvE) ou Hora 6 (PvP), ativa automaticamente `_combatePendente = true`.
   */
  public avancarHora(
    personagem: Personagem,
    skills: readonly SkillPassiva[] = [],
  ): ResultadoDeRound {
    if (this._combatePendente) {
      throw new BatalhaObrigatoriaError(
        'Você precisa enfrentar o oponente atual antes de avançar o dia!',
      );
    }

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

    const tipoAtual = this.obterTipoDeRound();
    this._combatePendente = tipoAtual === 'PVE' || tipoAtual === 'PVP';

    return {
      diaAtual: this._diaAtual,
      roundAtual: this._roundAtual,
      horaAtual: this._roundAtual,
      roundsPorDia: this._roundsPorDia,
      periodo: this.obterPeriodo(),
      tipoRound: tipoAtual,
      combatePendente: this._combatePendente,
      ouroGanho,
      virouDia,
      resumoViradaDia,
    };
  }

  public avancarRound(
    personagem: Personagem,
    skills: readonly SkillPassiva[] = [],
  ): ResultadoDeRound {
    return this.avancarHora(personagem, skills);
  }
}
