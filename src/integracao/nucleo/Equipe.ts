/**
 * Grupo de personagens.
 *
 * A equipe é uma estrutura de gerenciamento dos personagens, não um motor de
 * combate. Ela mantém até quatro membros, delega a interceptação de dano aos
 * ganchos dos próprios personagens e não conhece turnos nem inimigos.
 */

import type { Ataque, ContextoDeHabilidade } from './Tipos.js';
import type { Personagem } from './Personagem.js';

/** Capacidade máxima de uma equipe, conforme a especificação. */
export const LIMITE_DE_MEMBROS_POR_EQUIPE = 4;

/**
 * Representa um grupo de até quatro personagens.
 *
 * O construtor valida o nome e adiciona os membros iniciais um a um, o que
 * garante que as mesmas regras de duplicidade e limite sejam aplicadas.
 */
export class Equipe {
  private readonly membrosInternos: Personagem[] = [];

  /**
   * Cria uma equipe.
   *
   * @param nome Nome exibido; não pode ser vazio.
   * @param membros Personagens que entram já na criação (opcional).
   */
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

  /** Cópia imutável dos membros, na ordem de entrada. */
  public get membros(): readonly Personagem[] {
    return Object.freeze([...this.membrosInternos]);
  }

  /** Cópia imutável apenas dos membros ainda vivos. */
  public get membrosVivos(): readonly Personagem[] {
    return Object.freeze(
      this.membrosInternos.filter((membro) => membro.estaVivo()),
    );
  }

  /** Quantidade atual de membros. */
  public get quantidadeDeMembros(): number {
    return this.membrosInternos.length;
  }

  /**
   * Adiciona um personagem à equipe.
   *
   * @returns `true` se entrou; `false` se já era membro.
   * @throws Se a equipe já estiver cheia.
   */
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

  /**
   * Remove um personagem da equipe.
   *
   * @returns `true` se ele estava na equipe; `false` caso contrário.
   */
  public remover(personagem: Personagem): boolean {
    const indice = this.membrosInternos.indexOf(personagem);
    if (indice < 0) return false;
    this.membrosInternos.splice(indice, 1);
    personagem.sairDaEquipe();
    return true;
  }

  /** Informa se o personagem pertence a esta equipe. */
  public contem(personagem: Personagem): boolean {
    return this.membrosInternos.includes(personagem);
  }

  /**
   * Deixa os demais membros vivos tentarem absorver o dano do alvo.
   *
   * A ordem é a de entrada na equipe e a interceptação para assim que o dano
   * chega a zero. O valor devolvido é o que ainda deve ser aplicado ao alvo
   * original.
   */
  public interceptarDano(
    alvo: Personagem,
    ataque: Ataque,
    contexto?: ContextoDeHabilidade,
  ): number {
    let restante = Math.max(0, ataque.danoBruto);

    for (const membro of this.membrosInternos) {
      if (restante <= 0) break;
      if (membro === alvo || !membro.estaVivo()) continue;

      // A flag `danoRedirecionado` evita que a interceptação se repita em
      // cascata quando o dano passa de um membro para outro.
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
