/**
 * Progressão do jogador: contagem de runs concluídas por classe e desbloqueio.
 *
 * As regras de desbloqueio ficam em Config.ts (requisitosDeDesbloqueio). Esta
 * classe apenas mantém o estado encapsulado e responde às consultas.
 */

import {
  ClasseDePersonagem,
  TODAS_AS_CLASSES,
} from '../nucleo/Tipos';
import type { RequisitoDeDesbloqueio } from '../nucleo/Tipos';
import { CONFIG } from '../nucleo/Config';

export class ProgressoDoJogador {
  private readonly runsPorClasse = new Map<ClasseDePersonagem, number>();

  /** Registra a conclusão de uma run e retorna o novo total da classe. */
  public registrarRunFinalizada(classe: ClasseDePersonagem): number {
    const total = this.runsFinalizadas(classe) + 1;
    this.runsPorClasse.set(classe, total);
    return total;
  }

  public runsFinalizadas(classe: ClasseDePersonagem): number {
    return this.runsPorClasse.get(classe) ?? 0;
  }

  public classeDesbloqueada(classe: ClasseDePersonagem): boolean {
    const requisitos: readonly RequisitoDeDesbloqueio[] =
      CONFIG.requisitosDeDesbloqueio[classe];
    return requisitos.every(
      (requisito) =>
        this.runsFinalizadas(requisito.classe) >= requisito.runs,
    );
  }

  public classesDisponiveis(): readonly ClasseDePersonagem[] {
    return Object.freeze(
      TODAS_AS_CLASSES.filter((classe) => this.classeDesbloqueada(classe)),
    );
  }

  public requisitosDe(classe: ClasseDePersonagem): readonly RequisitoDeDesbloqueio[] {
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
