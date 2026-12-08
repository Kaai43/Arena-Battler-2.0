import { Personagem } from "../base/Personagem.js";
import { DificuldadeDungeon } from "./MapaDungeon.js";

/** Chefe único da sala final, com atributos elevados e golpe que perfura armadura. */
export class AnjoBoss extends Personagem {
  private static readonly _custoJulgamento = 30;
  private readonly _dificuldade: DificuldadeDungeon;

  constructor(nivelHeroi: number = 1, dificuldade: DificuldadeDungeon = "NORMAL") {
    const nivel = Math.max(1, Math.min(99, Math.round(nivelHeroi)));
    const dificil = dificuldade === "DIFICIL";
    super({
      id: "anjo-boss",
      nome: "Anjo Boss",
      vidaMaxima: (dificil ? 1150 : 800) + nivel * (dificil ? 48 : 34),
      ataque: (dificil ? 68 : 52) + nivel * (dificil ? 4 : 3),
      defesa: (dificil ? 30 : 22) + nivel,
      energia: dificil ? 220 : 180,
    });
    this._dificuldade = dificuldade;
  }

  override get classe(): string {
    return "Anjo Boss";
  }

  override get descricao(): string {
    return "Guardião celestial da área final, com vida e ataque muito acima dos inimigos comuns.";
  }

  override get nomeHabilidadeEspecial(): string {
    return "Julgamento Celestial";
  }

  override get custoHabilidadeEspecial(): number {
    return AnjoBoss._custoJulgamento;
  }

  override get descricaoHabilidadeEspecial(): string {
    return "Invoca luz sagrada causando 165% do ataque e ignorando 60% da defesa.";
  }

  get dificuldade(): DificuldadeDungeon {
    return this._dificuldade;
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
