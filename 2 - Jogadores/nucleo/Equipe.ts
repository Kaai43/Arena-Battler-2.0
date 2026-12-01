/**
 * Grupo de personagens.
 *
 * A equipe é uma estrutura de gerenciamento dos personagens (não um motor de
 * combate): ela mantém até quatro membros e delega a interceptação de dano aos
 * ganchos dos próprios personagens. O Paladino é quem implementa a resposta.
 */

import type { Ataque, ContextoDeHabilidade } from './Tipos';
import type { Personagem } from './Personagem';

/** Capacidade máxima de uma equipe, conforme a especificação. */
export const LIMITE_DE_MEMBROS_POR_EQUIPE = 4;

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
    contexto?: ContextoDeHabilidade,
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
