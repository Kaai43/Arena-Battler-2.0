/**
 * Fachada única usada pela interface.
 *
 * Mantém os dois jogadores criados e o duelo atual. Nenhuma regra de batalha
 * vive aqui: as validações e os turnos ficam em `JogadorDeDuelo` e `Duelo`.
 */

import type { DadosDeCriacao } from './JogadorDeDuelo.js';
import { JogadorDeDuelo } from './JogadorDeDuelo.js';
import { Duelo } from './modos/Duelo.js';
import { BatalhaInvalidaError } from './excecoes/BatalhaInvalidaError.js';

/** Ponto de entrada do modo Duelo local. */
export class Jogo {
  private jogador1Interno: JogadorDeDuelo | null = null;
  private jogador2Interno: JogadorDeDuelo | null = null;
  private dueloInterno: Duelo | null = null;

  /**
   * @param sorteio Fonte de aleatoriedade; a interface injeta `Math.random`.
   */
  public constructor(
    private readonly sorteio: () => number = Math.random,
  ) {}

  /** Cria (ou substitui) um dos jogadores. */
  public criarJogador(
    numero: 1 | 2,
    dados: DadosDeCriacao,
  ): JogadorDeDuelo {
    const jogador = JogadorDeDuelo.criar(numero, dados);
    if (numero === 1) {
      this.jogador1Interno = jogador;
    } else {
      this.jogador2Interno = jogador;
    }
    return jogador;
  }

  /** Inicia o duelo; exige os dois jogadores criados. */
  public iniciarDuelo(): Duelo {
    if (this.jogador1Interno === null || this.jogador2Interno === null) {
      throw new BatalhaInvalidaError(
        'Crie os dois jogadores antes de iniciar o duelo.',
      );
    }
    this.dueloInterno = new Duelo(
      this.jogador1Interno,
      this.jogador2Interno,
      this.sorteio,
    );
    return this.dueloInterno;
  }

  /** Descarta jogadores e duelo, voltando ao menu. */
  public novoDuelo(): void {
    this.jogador1Interno = null;
    this.jogador2Interno = null;
    this.dueloInterno = null;
  }

  /** Jogador 1, se já criado. */
  public get jogador1(): JogadorDeDuelo | null {
    return this.jogador1Interno;
  }

  /** Jogador 2, se já criado. */
  public get jogador2(): JogadorDeDuelo | null {
    return this.jogador2Interno;
  }

  /** Duelo atual, se iniciado. */
  public get duelo(): Duelo | null {
    return this.dueloInterno;
  }
}
