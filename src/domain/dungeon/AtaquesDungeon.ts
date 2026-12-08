import { AtaqueTatico } from "../base/Personagem.js";
import { BatalhaInvalidaError } from "../errors/index.js";

export type TipoAtaqueDungeon =
  | "ATAQUE_BASICO"
  | "GOLPE_PODEROSO"
  | "ATAQUE_PERFURANTE"
  | "INVESTIDA_HEROICA"
  | "EXPLOSAO_ARCANA"
  | "GOLPE_LENDARIO";

export interface AtaqueDungeon extends AtaqueTatico {
  id: TipoAtaqueDungeon;
  nivelMinimo: number;
  descricao: string;
}

/**
 * Catálogo progressivo de habilidades desbloqueáveis conforme o nível do herói (pico no Nível 99).
 *
 * - **Responsabilidade:** Fornecer ataques táticos desbloqueados pelo nível atual e informar o próximo desbloqueio.
 * - **Conceito de POO aplicado:** Encapsulamento do catálogo imutável de habilidades de domínio.
 * - **Comportamento exclusivo:** Libera habilidades em marcos de nível até o *Golpe Lendário* no Nível 99.
 */
export class CatalogoAtaquesDungeon {
  private static readonly _ataques: readonly AtaqueDungeon[] = [
    {
      id: "ATAQUE_BASICO",
      nome: "Ataque Básico",
      custo: 0,
      multiplicador: 1,
      penetracaoDefesa: 0,
      nivelMinimo: 1,
      descricao: "Golpe sem custo de mana; recupera +6 de mana ao virar a rodada.",
    },
    {
      id: "GOLPE_PODEROSO",
      nome: "Golpe Poderoso",
      custo: 10,
      multiplicador: 1.35,
      penetracaoDefesa: 0,
      nivelMinimo: 5,
      descricao: "Nível 5+: concentra força para causar 135% do ataque.",
    },
    {
      id: "ATAQUE_PERFURANTE",
      nome: "Ataque Perfurante",
      custo: 15,
      multiplicador: 1.25,
      penetracaoDefesa: 0.65,
      nivelMinimo: 15,
      descricao: "Nível 15+: ignora 65% da mitigação oferecida pela defesa.",
    },
    {
      id: "INVESTIDA_HEROICA",
      nome: "Investida Heroica",
      custo: 20,
      multiplicador: 1.6,
      penetracaoDefesa: 0.35,
      nivelMinimo: 35,
      descricao: "Nível 35+: avanço de 160% do ataque com 35% de penetração.",
    },
    {
      id: "EXPLOSAO_ARCANA",
      nome: "Explosão Arcana",
      custo: 25,
      multiplicador: 1.85,
      penetracaoDefesa: 1,
      nivelMinimo: 60,
      descricao: "Nível 60+: dano arcano de 185% ignorando toda a defesa.",
    },
    {
      id: "GOLPE_LENDARIO",
      nome: "Juízo Final (Nv. 99)",
      custo: 35,
      multiplicador: 9.0,
      penetracaoDefesa: 1,
      nivelMinimo: 99,
      descricao: "Nível 99: golpe supremo de 900% do ataque ignorando 100% da defesa.",
    },
  ];

  static listar(): AtaqueDungeon[] {
    return CatalogoAtaquesDungeon._ataques.map((ataque) => ({ ...ataque }));
  }

  /**
   * Retorna apenas os golpes desbloqueados para o nível informado.
   */
  static listarDesbloqueados(nivel: number): AtaqueDungeon[] {
    const nivelValido = Math.max(1, Math.round(nivel));
    return CatalogoAtaquesDungeon._ataques
      .filter((ataque) => ataque.nivelMinimo <= nivelValido)
      .map((ataque) => ({ ...ataque }));
  }

  /**
   * Retorna a próxima habilidade a ser desbloqueada acima do nível atual, ou `null` no Nível 99.
   */
  static proximoDesbloqueio(nivel: number): AtaqueDungeon | null {
    const nivelValido = Math.max(1, Math.round(nivel));
    const proximo = CatalogoAtaquesDungeon._ataques.find(
      (ataque) => ataque.nivelMinimo > nivelValido
    );
    return proximo ? { ...proximo } : null;
  }

  static obter(id: TipoAtaqueDungeon): AtaqueDungeon {
    const ataque = CatalogoAtaquesDungeon._ataques.find((item) => item.id === id);
    if (!ataque) {
      throw new BatalhaInvalidaError("O ataque escolhido não existe na Dungeon.");
    }
    return { ...ataque };
  }
}
