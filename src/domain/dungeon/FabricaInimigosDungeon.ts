import { Personagem } from "../base/Personagem.js";
import { Arqueiro, Guerreiro, Mago } from "../classes/index.js";
import { FabricaInimigo } from "./GerenciadorSpawnInimigos.js";
import { DificuldadeDungeon } from "./MapaDungeon.js";

/** Cria os quatro inimigos comuns com escalonamento por nível e dificuldade. */
export class FabricaInimigosDungeon {
  private static escalar(
    inimigo: Personagem,
    nivel: number,
    dificuldade: DificuldadeDungeon,
    fatorVidaProprio: number = 1,
    fatorAtaqueProprio: number = 1
  ): Personagem {
    const fatorDificuldade = dificuldade === "DIFICIL" ? 1.3 : 1;
    const fatorNivel = 1 + Math.max(0, nivel - 1) * 0.075;
    const fatorVida = fatorNivel * fatorDificuldade * fatorVidaProprio;
    const fatorAtaque = (1 + Math.max(0, nivel - 1) * 0.05) * fatorDificuldade * fatorAtaqueProprio;

    inimigo.aprimorarAtributos({
      vidaMaxima: Math.max(0, inimigo.vidaMaxima * (fatorVida - 1)),
      ataque: Math.max(0, inimigo.ataque * (fatorAtaque - 1)),
      defesa: Math.max(0, inimigo.defesa * (fatorVida - 1) * 0.45),
      energiaMaxima: Math.max(0, inimigo.energiaMaxima * (fatorDificuldade - 1)),
    });
    return inimigo;
  }

  static criarPool(
    obterNivelHeroi: () => number,
    dificuldade: DificuldadeDungeon
  ): FabricaInimigo[] {
    return [
      (indice) =>
        FabricaInimigosDungeon.escalar(
          new Guerreiro(`Soldado Goblin ${indice}`, `goblin-soldado-${indice}`),
          obterNivelHeroi(),
          dificuldade,
          0.85,
          0.9
        ),
      (indice) =>
        FabricaInimigosDungeon.escalar(
          new Arqueiro(`Arqueiro Goblin ${indice}`, `goblin-arqueiro-${indice}`),
          obterNivelHeroi(),
          dificuldade,
          0.8,
          0.95
        ),
      (indice) =>
        FabricaInimigosDungeon.escalar(
          new Mago(`Bruxa das Ruínas ${indice}`, `bruxa-${indice}`),
          obterNivelHeroi(),
          dificuldade,
          1.05,
          1.05
        ),
      (indice) =>
        FabricaInimigosDungeon.escalar(
          new Guerreiro(`Gigante Ancião ${indice}`, `gigante-${indice}`),
          obterNivelHeroi(),
          dificuldade,
          1.85,
          1.15
        ),
    ];
  }
}
