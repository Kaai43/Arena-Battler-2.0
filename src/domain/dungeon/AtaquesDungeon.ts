import { AtaqueTatico } from "../base/Personagem.js";
import { BatalhaInvalidaError } from "../errors/index.js";

export type TipoAtaqueDungeon =
  | "ATAQUE_BASICO"
  | "GOLPE_PODEROSO"
  | "ATAQUE_PERFURANTE"
  | "EXPLOSAO_ARCANA"
  | "INVESTIDA_HEROICA";

export interface AtaqueDungeon extends AtaqueTatico {
  id: TipoAtaqueDungeon;
  descricao: string;
}

/** Catálogo dos cinco golpes selecionáveis em qualquer encontro da Dungeon. */
export class CatalogoAtaquesDungeon {
  private static readonly _ataques: readonly AtaqueDungeon[] = [
    {
      id: "ATAQUE_BASICO",
      nome: "Ataque Básico",
      custo: 0,
      multiplicador: 1,
      penetracaoDefesa: 0,
      descricao: "Golpe sem custo de mana, mitigado pela defesa do alvo.",
    },
    {
      id: "GOLPE_PODEROSO",
      nome: "Golpe Poderoso",
      custo: 10,
      multiplicador: 1.35,
      penetracaoDefesa: 0,
      descricao: "Concentra força para causar 135% do ataque.",
    },
    {
      id: "ATAQUE_PERFURANTE",
      nome: "Ataque Perfurante",
      custo: 15,
      multiplicador: 1.2,
      penetracaoDefesa: 0.65,
      descricao: "Ignora 65% da mitigação oferecida pela defesa.",
    },
    {
      id: "EXPLOSAO_ARCANA",
      nome: "Explosão Arcana",
      custo: 25,
      multiplicador: 1.75,
      penetracaoDefesa: 1,
      descricao: "Dano arcano de 175% que ignora completamente a defesa.",
    },
    {
      id: "INVESTIDA_HEROICA",
      nome: "Investida Heroica",
      custo: 20,
      multiplicador: 1.55,
      penetracaoDefesa: 0.3,
      descricao: "Avanço de 155% do ataque com 30% de penetração.",
    },
  ];

  static listar(): AtaqueDungeon[] {
    return CatalogoAtaquesDungeon._ataques.map((ataque) => ({ ...ataque }));
  }

  static obter(id: TipoAtaqueDungeon): AtaqueDungeon {
    const ataque = CatalogoAtaquesDungeon._ataques.find((item) => item.id === id);
    if (!ataque) {
      throw new BatalhaInvalidaError("O ataque escolhido não existe na Dungeon.");
    }
    return { ...ataque };
  }
}
