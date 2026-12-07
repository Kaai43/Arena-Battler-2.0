import { Personagem } from '../models/index.js';

export type TipoDeRound = 'PREPARACAO' | 'PVE' | 'PVP';

export interface ResultadoDeRound {
  readonly diaAtual: number;
  readonly roundAtual: number;
  readonly roundsPorDia: number;
  readonly tipoRound: TipoDeRound;
  readonly ouroGanho: number;
  readonly virouDia: boolean;
}

/**
 * Controla a progressão de Dias e Rounds da partida (padrão: 6 rounds por dia,
 * Round 3 = PvE, Round 6 = PvP) e o ganho de ouro (income) a cada rodada.
 */
export class CicloDeDias {
  private _diaAtual: number;
  private _roundAtual: number;
  private readonly _roundsPorDia: number;
  private readonly _roundPvE: number;
  private readonly _roundPvP: number;
  private readonly _ouroInicial: number;
  private _incomePorRound: number;

  constructor(ouroInicial = 5, incomePorRound = 3, roundsPorDia = 6) {
    this._diaAtual = 1;
    this._roundAtual = 1;
    this._roundsPorDia = Math.max(2, Math.floor(roundsPorDia));
    this._roundPvE = 3;
    this._roundPvP = this._roundsPorDia;
    this._ouroInicial = Math.max(0, Math.floor(ouroInicial));
    this._incomePorRound = Math.max(0, Math.floor(incomePorRound));
  }

  public get diaAtual(): number {
    return this._diaAtual;
  }

  public get roundAtual(): number {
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
      throw new Error('O income por rodada deve ser um número válido maior ou igual a zero.');
    }
    this._incomePorRound = Math.floor(valor);
  }

  /** Identifica se o round informado é de Preparação, PvE (round 3) ou PvP (round 6). */
  public obterTipoDeRound(round = this._roundAtual): TipoDeRound {
    if (round === this._roundPvE) {
      return 'PVE';
    }
    if (round === this._roundPvP) {
      return 'PVP';
    }
    return 'PREPARACAO';
  }

  /** Converte o enum `TipoDeRound` em rótulo amigável para exibição na interface. */
  public obterRotuloTipoRound(tipo = this.obterTipoDeRound()): string {
    switch (tipo) {
      case 'PVE':
        return 'PvE';
      case 'PVP':
        return 'PvP';
      default:
        return 'Preparação';
    }
  }

  /**
   * Avança uma rodada: entrega o income atual de ouro ao personagem,
   * incrementa o round e inicia um novo dia após completar o 6º round.
   */
  public avancarRound(personagem: Personagem): ResultadoDeRound {
    const ouroGanho = this._incomePorRound;
    personagem.ganharOuro(ouroGanho);

    let virouDia = false;
    if (this._roundAtual >= this._roundsPorDia) {
      this._roundAtual = 1;
      this._diaAtual += 1;
      virouDia = true;
    } else {
      this._roundAtual += 1;
    }

    return {
      diaAtual: this._diaAtual,
      roundAtual: this._roundAtual,
      roundsPorDia: this._roundsPorDia,
      tipoRound: this.obterTipoDeRound(),
      ouroGanho,
      virouDia,
    };
  }
}
