import { Personagem } from "../base/Personagem.js";
import { Arqueiro, Guerreiro, Mago } from "../classes/index.js";
import { FabricaInimigo } from "./GerenciadorSpawnInimigos.js";
import { DificuldadeDungeon } from "./MapaDungeon.js";

/** Cria os quatro inimigos comuns com escalonamento por nível (1 a 50 Normal / 1 a 99 Difícil). */
export class FabricaInimigosDungeon {
  private static _contadorEncontros = 0;

  private static escalar(
    inimigo: Personagem,
    nivel: number,
    dificuldade: DificuldadeDungeon,
    fatorVidaProprio: number = 1,
    fatorAtaqueProprio: number = 1
  ): Personagem {
    const nivelValido = Math.max(1, Math.min(99, Math.round(nivel)));
    const fatorDificuldade = dificuldade === "DIFICIL" ? 1.25 : 1;
    const fatorNivel = 1 + (nivelValido - 1) * 0.085;
    const fatorVida = fatorNivel * fatorDificuldade * fatorVidaProprio;
    const fatorAtaque =
      (1 + (nivelValido - 1) * 0.06) * fatorDificuldade * fatorAtaqueProprio;

    inimigo.aprimorarAtributos({
      vidaMaxima: Math.max(0, inimigo.vidaMaxima * (fatorVida - 1)),
      ataque: Math.max(0, inimigo.ataque * (fatorAtaque - 1)),
      defesa: Math.max(0, inimigo.defesa * (fatorVida - 1) * 0.4),
      energiaMaxima: Math.max(0, inimigo.energiaMaxima * (fatorDificuldade - 1)),
    });
    return inimigo;
  }

  /**
   * Cria um inimigo aleatório escalado exatamente para o nível da zona atual da Dungeon.
   */
  static criarInimigoPorNivel(
    nivel: number,
    dificuldade: DificuldadeDungeon,
    gerador: () => number = Math.random
  ): Personagem {
    const nivelValido = Math.max(
      1,
      Math.min(dificuldade === "DIFICIL" ? 99 : 50, Math.round(nivel))
    );
    FabricaInimigosDungeon._contadorEncontros += 1;
    const indice = FabricaInimigosDungeon._contadorEncontros;
    const sorteio = Math.min(0.999999, Math.max(0, gerador()));
    const tipo = Math.floor(sorteio * 4);

    if (tipo === 0) {
      return FabricaInimigosDungeon.escalar(
        new Guerreiro(`Soldado Goblin (Nv. ${nivelValido})`, `goblin-soldado-${indice}`),
        nivelValido,
        dificuldade,
        0.85,
        0.9
      );
    }
    if (tipo === 1) {
      return FabricaInimigosDungeon.escalar(
        new Arqueiro(`Arqueiro Goblin (Nv. ${nivelValido})`, `goblin-arqueiro-${indice}`),
        nivelValido,
        dificuldade,
        0.8,
        0.95
      );
    }
    if (tipo === 2) {
      return FabricaInimigosDungeon.escalar(
        new Mago(`Bruxa das Ruínas (Nv. ${nivelValido})`, `bruxa-${indice}`),
        nivelValido,
        dificuldade,
        1.05,
        1.05
      );
    }
    return FabricaInimigosDungeon.escalar(
      new Guerreiro(`Gigante Ancião (Nv. ${nivelValido})`, `gigante-${indice}`),
      nivelValido,
      dificuldade,
      1.65,
      1.15
    );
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
          1.65,
          1.15
        ),
    ];
  }
}
