/**
 * Contexto de combate e equipe.
 *
 * O contexto é passado explicitamente para habilidades e efeitos, mantendo o
 * núcleo desacoplado de um motor de batalha completo. A Equipe implementa a
 * interceptação de dano consultando os ganchos dos próprios personagens.
 */

import type { Ataque, Combatente } from './Tipos';
import { ModoDeJogo } from './Tipos';
import type { Personagem } from './Personagem';
import type { GeradorAleatorio } from './GeradorAleatorio';
import { GeradorAleatorioPadrao } from './GeradorAleatorio';

export class ContextoDeCombate {
  public turnoAtual: number;

  public constructor(
    public readonly modo: ModoDeJogo,
    public readonly aliados: readonly Personagem[],
    public readonly inimigos: readonly Combatente[],
    public readonly rng: GeradorAleatorio = new GeradorAleatorioPadrao(),
    turnoAtual = 1,
  ) {
    this.turnoAtual = Math.max(1, Math.floor(turnoAtual));
  }

  public get aliadosVivos(): readonly Personagem[] {
    return this.aliados.filter((aliado) => aliado.estaVivo());
  }

  public get inimigosVivos(): readonly Combatente[] {
    return this.inimigos.filter((inimigo) => inimigo.estaVivo());
  }

  public avancarTurno(): number {
    this.turnoAtual += 1;
    return this.turnoAtual;
  }

  /** Cria um contexto SOLO com o próprio personagem como único aliado. */
  public static criarSolo(
    usuario: Personagem,
    inimigos: readonly Combatente[],
    rng?: GeradorAleatorio,
  ): ContextoDeCombate {
    return new ContextoDeCombate(
      ModoDeJogo.SOLO,
      [usuario],
      inimigos,
      rng ?? new GeradorAleatorioPadrao(),
    );
  }

  /** Cria um contexto PARTY a partir dos membros vivos da equipe. */
  public static criarParty(
    equipe: Equipe,
    inimigos: readonly Combatente[],
    rng?: GeradorAleatorio,
  ): ContextoDeCombate {
    return new ContextoDeCombate(
      ModoDeJogo.PARTY,
      equipe.membros,
      inimigos,
      rng ?? new GeradorAleatorioPadrao(),
    );
  }
}

/** Capacidade máxima de uma equipe, conforme a especificação. */
export const LIMITE_DE_MEMBROS_POR_EQUIPE = 4;

/**
 * Grupo de até 4 personagens.
 *
 * A equipe não conhece regras específicas de classe: apenas pergunta a cada
 * membro se ele intercepta o dano. O Paladino é quem implementa a resposta.
 */
export class Equipe {
  private readonly membrosInternos: Personagem[] = [];

  public constructor(
    public readonly nome: string,
    membros: readonly Personagem[] = [],
  ) {
    const nomeLimpo = nome.trim();
    if (nomeLimpo.length === 0) {
      throw new Error('O nome da equipe não pode ser vazio.');
    }
    for (const membro of membros) {
      this.adicionar(membro);
    }
  }

  public get membros(): readonly Personagem[] {
    return Object.freeze([...this.membrosInternos]);
  }

  public get membrosVivos(): readonly Personagem[] {
    return Object.freeze(
      this.membrosInternos.filter((membro) => membro.estaVivo()),
    );
  }

  public get quantidadeDeMembros(): number {
    return this.membrosInternos.length;
  }

  public adicionar(personagem: Personagem): boolean {
    if (this.membrosInternos.includes(personagem)) {
      return false;
    }
    if (this.membrosInternos.length >= LIMITE_DE_MEMBROS_POR_EQUIPE) {
      throw new Error(
        `A equipe "${this.nome}" já possui ${LIMITE_DE_MEMBROS_POR_EQUIPE} membros.`,
      );
    }
    personagem.entrarNaEquipe(this);
    this.membrosInternos.push(personagem);
    return true;
  }

  public remover(personagem: Personagem): boolean {
    const indice = this.membrosInternos.indexOf(personagem);
    if (indice < 0) return false;
    this.membrosInternos.splice(indice, 1);
    personagem.sairDaEquipe();
    return true;
  }

  public contem(personagem: Personagem): boolean {
    return this.membrosInternos.includes(personagem);
  }

  /**
   * Consulta todos os demais membros vivos, na ordem de entrada, até que o
   * dano seja zerado. Retorna o dano restante para o alvo original.
   */
  public interceptarDano(
    alvo: Personagem,
    ataque: Ataque,
    contexto?: ContextoDeCombate,
  ): number {
    let restante = Math.max(0, ataque.danoBruto);

    for (const membro of this.membrosInternos) {
      if (restante <= 0) break;
      if (membro === alvo || !membro.estaVivo()) continue;

      const ataqueRedirecionado = {
        ...ataque,
        danoBruto: restante,
        flags: { ...(ataque.flags ?? {}), danoRedirecionado: true },
      };
      const novoRestante = membro.interceptarDanoDeAliado(
        alvo,
        ataqueRedirecionado,
        contexto,
      );
      restante = Math.max(0, Math.min(restante, novoRestante));
    }

    return restante;
  }
}
