import { Personagem } from "../base/Personagem.js";
import { DificuldadeDungeon } from "./MapaDungeon.js";

/**
 * Chefe celestial da sala final da Dungeon.
 *
 * - **Responsabilidade:** Representar o confronto final da masmorra no nível 50 (Normal) ou nível 99 (Difícil).
 * - **Conceito de POO aplicado:** Herança (`extends Personagem`), Encapsulamento (`_dificuldade`, `_nivel`) e Sobrescrita (`override`).
 * - **Comportamento exclusivo:** Escala seus atributos para o nível fixo da dificuldade (50 no Normal, 99 no Difícil) e perfura 60% da defesa com *Julgamento Celestial*.
 */
export class AnjoBoss extends Personagem {
  private static readonly _custoJulgamento = 30;
  private readonly _dificuldade: DificuldadeDungeon;
  private readonly _nivel: number;

  constructor(dificuldade: DificuldadeDungeon = "NORMAL") {
    const dificil = dificuldade === "DIFICIL";
    const nivelFixo = dificil ? 99 : 50;

    super({
      id: "anjo-boss",
      nome: `Anjo Boss (Nv. ${nivelFixo})`,
      vidaMaxima: (dificil ? 1350 : 850) + nivelFixo * (dificil ? 48 : 32),
      ataque: (dificil ? 75 : 52) + nivelFixo * (dificil ? 4 : 3),
      defesa: (dificil ? 35 : 22) + nivelFixo,
      energia: dificil ? 260 : 190,
    });
    this._dificuldade = dificuldade;
    this._nivel = nivelFixo;
  }

  override get classe(): string {
    return "Anjo Boss";
  }

  override get descricao(): string {
    return "Guardião celestial da sala final: nível 50 no modo Normal e nível 99 no modo Difícil.";
  }

  override get nomeHabilidadeEspecial(): string {
    return "Julgamento Celestial";
  }

  override get custoHabilidadeEspecial(): number {
    return AnjoBoss._custoJulgamento;
  }

  get dificuldade(): DificuldadeDungeon {
    return this._dificuldade;
  }

  get nivel(): number {
    return this._nivel;
  }

  override get descricaoHabilidadeEspecial(): string {
    return "Invoca luz sagrada causando 165% do ataque e ignorando 60% da defesa.";
  }

  override usarHabilidadeEspecial(alvo: Personagem): number {
    return this.executarAtaqueTatico(alvo, {
      nome: this.nomeHabilidadeEspecial,
      custo: this.custoHabilidadeEspecial,
      multiplicador: 1.65,
      penetracaoDefesa: 0.6,
    });
  }
}
