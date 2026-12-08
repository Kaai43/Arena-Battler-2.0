/**
 * Progressão do jogador: contagem de runs concluídas por classe e desbloqueio.
 *
 * As regras de desbloqueio ficam em `Config.ts` (requisitosDeDesbloqueio).
 * Esta classe apenas mantém o estado encapsulado e responde às consultas.
 */

import { TODAS_AS_CLASSES } from '../nucleo/Tipos.js';
import type {
  ClasseDePersonagem,
  RequisitoDeDesbloqueio,
} from '../nucleo/Tipos.js';
import { CONFIG } from '../nucleo/Config.js';

/**
 * Guarda o progresso persistente do jogador entre runs.
 *
 * O estado é um mapa "classe -> quantidade de runs vencidas". Não há limite de
 * runs: os requisitos apenas comparam o total atual com o mínimo exigido.
 */
export class ProgressoDoJogador {
  private readonly runsPorClasse = new Map<ClasseDePersonagem, number>();

  /** Registra a conclusão de uma run e retorna o novo total da classe. */
  public registrarRunFinalizada(classe: ClasseDePersonagem): number {
    const total = this.runsFinalizadas(classe) + 1;
    this.runsPorClasse.set(classe, total);
    return total;
  }

  /** Quantidade de runs já concluídas com a classe informada. */
  public runsFinalizadas(classe: ClasseDePersonagem): number {
    return this.runsPorClasse.get(classe) ?? 0;
  }

  /**
   * Verifica se todos os requisitos da classe foram cumpridos.
   * Uma classe sem requisitos já começa desbloqueada.
   */
  public classeDesbloqueada(classe: ClasseDePersonagem): boolean {
    const requisitos = this.requisitosDe(classe);
    return requisitos.every(
      (requisito) =>
        this.runsFinalizadas(requisito.classe) >= requisito.runs,
    );
  }

  /** Lista, em ordem canônica, as classes atualmente disponíveis. */
  public classesDisponiveis(): readonly ClasseDePersonagem[] {
    return Object.freeze(
      TODAS_AS_CLASSES.filter((classe) => this.classeDesbloqueada(classe)),
    );
  }

  /** Requisitos necessários para desbloquear a classe informada. */
  public requisitosDe(
    classe: ClasseDePersonagem,
  ): readonly RequisitoDeDesbloqueio[] {
    return CONFIG.requisitosDeDesbloqueio[classe];
  }

  /** Cópia imutável do mapa de runs, útil para debug e demonstração. */
  public get resumoDeRuns(): Readonly<Record<string, number>> {
    const resumo: Record<string, number> = {};
    for (const classe of TODAS_AS_CLASSES) {
      resumo[classe] = this.runsFinalizadas(classe);
    }
    return Object.freeze({ ...resumo });
  }
}
