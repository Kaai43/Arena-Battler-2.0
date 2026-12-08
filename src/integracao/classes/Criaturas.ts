/**
 * Criaturas invocadas pelo Invocador.
 *
 * Cada criatura tem vida própria, duração em turnos e um efeito por ciclo.
 * Quando a vida chega a zero ou a duração termina, ela é removida da coleção
 * ativa do Invocador.
 */

import type { Personagem } from '../nucleo/Personagem.js';
import type { ContextoDeHabilidade } from '../nucleo/Tipos.js';
import { Distancia, TipoDeDano } from '../nucleo/Tipos.js';

/** Base abstrata de uma criatura conjurada. */
export abstract class Criatura {
  public readonly nome: string;
  private vidaAtual: number;
  public readonly vidaMaxima: number;
  private turnosRestantes: number;
  protected poderInterno: number;

  protected constructor(
    nome: string,
    vida: number,
    duracao: number,
    poder: number,
  ) {
    this.nome = nome;
    this.vidaMaxima = Math.max(1, Math.floor(vida));
    this.vidaAtual = this.vidaMaxima;
    this.turnosRestantes = Math.max(1, Math.floor(duracao));
    this.poderInterno = Math.max(0, poder);
  }

  /** Vida restante da criatura. */
  public get vida(): number {
    return this.vidaAtual;
  }

  /** Turnos restantes antes de desaparecer. */
  public get duracao(): number {
    return this.turnosRestantes;
  }

  /** Poder ofensivo usado por comandos e escalonamentos. */
  public get poder(): number {
    return this.poderInterno;
  }

  /** Verdadeiro enquanto houver vida. */
  public get estaViva(): boolean {
    return this.vidaAtual > 0;
  }

  /** Verdadeiro enquanto houver vida e duração. */
  public get ativa(): boolean {
    return this.estaViva && this.turnosRestantes > 0;
  }

  /** Aplica dano à criatura; retorna o dano efetivamente sofrido. */
  public sofrerDano(quantidade: number): number {
    if (!this.estaViva || !Number.isFinite(quantidade) || quantidade <= 0) {
      return 0;
    }
    const dano = Math.min(this.vidaAtual, Math.floor(quantidade));
    this.vidaAtual -= dano;
    return dano;
  }

  /** Cura a criatura sem ultrapassar a vida máxima. */
  public curar(quantidade: number): number {
    if (!this.estaViva || !Number.isFinite(quantidade) || quantidade <= 0) {
      return 0;
    }
    const espaco = this.vidaMaxima - this.vidaAtual;
    const curado = Math.min(espaco, Math.floor(quantidade));
    this.vidaAtual += curado;
    return curado;
  }

  /** Fortalece o poder e prolonga a duração (usado por Elo Espiritual). */
  public fortalecer(fracaoDePoder: number, turnosExtras: number): void {
    this.poderInterno = Math.max(
      0,
      this.poderInterno * (1 + Math.max(0, fracaoDePoder)),
    );
    this.turnosRestantes += Math.max(0, Math.floor(turnosExtras));
  }

  /** Avança um turno da criatura; retorna false quando ela expira. */
  public passarTurno(): boolean {
    this.turnosRestantes = Math.max(0, this.turnosRestantes - 1);
    return this.ativa;
  }

  /**
   * Executa o comportamento da criatura no fim do turno do dono.
   * Retorna o dano efetivamente causado (0 para criaturas defensivas).
   */
  public abstract agir(
    dono: Personagem,
    contexto: ContextoDeHabilidade,
  ): number;

  /** Ataca o primeiro inimigo vivo com o poder atual. */
  protected atacarPrimeiroInimigo(
    dono: Personagem,
    contexto: ContextoDeHabilidade,
    tipo: TipoDeDano,
  ): number {
    const alvo = contexto.inimigos.find((inimigo) => inimigo.estaVivo());
    if (alvo === undefined || this.poderInterno <= 0) {
      return 0;
    }

    const ataque = dono.montarAtaque(contexto, {
      alvo,
      danoBruto: this.poderInterno,
      tipo,
      distancia: Distancia.DISTANCIA,
      chanceDeCritico: 0,
      flags: { semCritico: true },
    });
    const resultado = alvo.receberDano(ataque, contexto);
    dono.registrarDanoCausado(resultado.danoFinal);
    return resultado.danoFinal;
  }
}

/** Espírito Elemental: criatura ofensiva que ataca a cada ciclo. */
export class EspiritoElemental extends Criatura {
  public constructor(vida: number, duracao: number, poder: number) {
    super('Espírito Elemental', vida, duracao, poder);
  }

  public agir(
    dono: Personagem,
    contexto: ContextoDeHabilidade,
  ): number {
    return this.atacarPrimeiroInimigo(dono, contexto, TipoDeDano.MAGICO);
  }
}

/** Guardião Rúnico: criatura defensiva que absorve dano do invocador. */
export class GuardiaoRunico extends Criatura {
  private readonly absorcaoPorTurno: number;

  public constructor(
    vida: number,
    duracao: number,
    absorcaoPorTurno: number,
  ) {
    super('Guardião Rúnico', vida, duracao, 0);
    this.absorcaoPorTurno = Math.max(0, absorcaoPorTurno);
  }

  /** Quanto o guardião ainda consegue absorver neste turno. */
  public get capacidadeDeAbsorcao(): number {
    return Math.min(this.vida, this.absorcaoPorTurno);
  }

  public agir(): number {
    // O guardião não ataca: sua contribuição é a absorção.
    return 0;
  }
}
