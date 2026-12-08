import { CrescimentoAtributos, Personagem } from "../base/Personagem.js";
import { BatalhaInvalidaError } from "../errors/index.js";
import { ProgressaoJogador } from "./ProgressaoJogador.js";

export type CategoriaItemLoja = "POCAO" | "ARMA";

export interface ItemLoja {
  id: string;
  nome: string;
  categoria: CategoriaItemLoja;
  classePermitida: string | null;
  preco: number;
  descricao: string;
  bonus: CrescimentoAtributos;
}

export interface ResultadoCompraLoja {
  item: ItemLoja;
  ouroRestante: number;
}

/**
 * Catálogo e regras de compra da Loja da Dungeon (desbloqueada a cada 10 níveis).
 *
 * - **Responsabilidade:** Listar poções universais e 3 armas exclusivas por classe (Ataque, Mana ou Vida) e aplicar melhorias compradas.
 * - **Conceito de POO aplicado:** Encapsulamento (`_catalogoBase`, `_comprasRealizadas`) e validação de regras com `BatalhaInvalidaError`.
 * - **Comportamento exclusivo:** Escala preços e bônus conforme o nível da loja e restringe armas à classe correspondente do herói.
 */
export class LojaDungeon {
  private readonly _comprasRealizadas: string[] = [];

  private static readonly _pocoesBase: readonly ItemLoja[] = [
    {
      id: "pocao-forca",
      nome: "Poção de Força",
      categoria: "POCAO",
      classePermitida: null,
      preco: 45,
      descricao: "Aumenta permanentemente o Ataque do herói.",
      bonus: { vidaMaxima: 0, ataque: 6, defesa: 0, energiaMaxima: 0 },
    },
    {
      id: "pocao-defesa",
      nome: "Poção de Defesa",
      categoria: "POCAO",
      classePermitida: null,
      preco: 45,
      descricao: "Aumenta permanentemente a Defesa do herói.",
      bonus: { vidaMaxima: 0, ataque: 0, defesa: 5, energiaMaxima: 0 },
    },
    {
      id: "pocao-vida",
      nome: "Poção de Vida",
      categoria: "POCAO",
      classePermitida: null,
      preco: 45,
      descricao: "Aumenta a Vida Máxima e restaura vitalidade imediata.",
      bonus: { vidaMaxima: 45, ataque: 0, defesa: 0, energiaMaxima: 0 },
    },
  ];

  private static readonly _armasBase: readonly ItemLoja[] = [
    // Guerreiro (3 armas: Ataque, Mana, Vida)
    {
      id: "arma-guerreiro-ataque",
      nome: "Machado do Colosso",
      categoria: "ARMA",
      classePermitida: "Guerreiro",
      preco: 85,
      descricao: "Arma pesada para Guerreiro focada em Ataque bruto.",
      bonus: { vidaMaxima: 0, ataque: 12, defesa: 0, energiaMaxima: 0 },
    },
    {
      id: "arma-guerreiro-mana",
      nome: "Lâmina Rúnica de Ferro",
      categoria: "ARMA",
      classePermitida: "Guerreiro",
      preco: 80,
      descricao: "Espada gravada que amplia a reserva de Mana do Guerreiro.",
      bonus: { vidaMaxima: 0, ataque: 0, defesa: 0, energiaMaxima: 25 },
    },
    {
      id: "arma-guerreiro-vida",
      nome: "Montante da Vitalidade",
      categoria: "ARMA",
      classePermitida: "Guerreiro",
      preco: 80,
      descricao: "Espada colossal que reforça a Vida Máxima do Guerreiro.",
      bonus: { vidaMaxima: 70, ataque: 0, defesa: 0, energiaMaxima: 0 },
    },

    // Mago (3 armas: Ataque, Mana, Vida)
    {
      id: "arma-mago-ataque",
      nome: "Cajado da Chama Eterna",
      categoria: "ARMA",
      classePermitida: "Mago",
      preco: 85,
      descricao: "Cajado ofensivo que potencializa o Ataque mágico do Mago.",
      bonus: { vidaMaxima: 0, ataque: 14, defesa: 0, energiaMaxima: 0 },
    },
    {
      id: "arma-mago-mana",
      nome: "Orbe do Fluxo Infinito",
      categoria: "ARMA",
      classePermitida: "Mago",
      preco: 80,
      descricao: "Foco arcano que expande drasticamente a Mana do Mago.",
      bonus: { vidaMaxima: 0, ataque: 0, defesa: 0, energiaMaxima: 35 },
    },
    {
      id: "arma-mago-vida",
      nome: "Cetro da Longevidade",
      categoria: "ARMA",
      classePermitida: "Mago",
      preco: 80,
      descricao: "Artefato protetor que fortalece a Vida Máxima do Mago.",
      bonus: { vidaMaxima: 55, ataque: 0, defesa: 0, energiaMaxima: 0 },
    },

    // Arqueiro (3 armas: Ataque, Mana, Vida)
    {
      id: "arma-arqueiro-ataque",
      nome: "Arco Longo de Ébano",
      categoria: "ARMA",
      classePermitida: "Arqueiro",
      preco: 85,
      descricao: "Arco de alta tensão que eleva o Ataque do Arqueiro.",
      bonus: { vidaMaxima: 0, ataque: 13, defesa: 0, energiaMaxima: 0 },
    },
    {
      id: "arma-arqueiro-mana",
      nome: "Aljava Etérea",
      categoria: "ARMA",
      classePermitida: "Arqueiro",
      preco: 80,
      descricao: "Aljava encantada que aumenta a Mana disponível do Arqueiro.",
      bonus: { vidaMaxima: 0, ataque: 0, defesa: 0, energiaMaxima: 28 },
    },
    {
      id: "arma-arqueiro-vida",
      nome: "Arco da Brisa Vital",
      categoria: "ARMA",
      classePermitida: "Arqueiro",
      preco: 80,
      descricao: "Arco élfico que concede mais Vida Máxima ao Arqueiro.",
      bonus: { vidaMaxima: 60, ataque: 0, defesa: 0, energiaMaxima: 0 },
    },

    // Paladino (3 armas: Ataque, Mana, Vida)
    {
      id: "arma-paladino-ataque",
      nome: "Martelo da Aurora",
      categoria: "ARMA",
      classePermitida: "Paladino",
      preco: 85,
      descricao: "Martelo consagrado que amplia o Ataque do Paladino.",
      bonus: { vidaMaxima: 0, ataque: 10, defesa: 0, energiaMaxima: 0 },
    },
    {
      id: "arma-paladino-mana",
      nome: "Relíquia Sagrada de Mana",
      categoria: "ARMA",
      classePermitida: "Paladino",
      preco: 80,
      descricao: "Símbolo devoto que amplia a Mana sagrada do Paladino.",
      bonus: { vidaMaxima: 0, ataque: 0, defesa: 0, energiaMaxima: 30 },
    },
    {
      id: "arma-paladino-vida",
      nome: "Lâmina do Guardião",
      categoria: "ARMA",
      classePermitida: "Paladino",
      preco: 80,
      descricao: "Arma de guarda que eleva a Vida Máxima do Paladino.",
      bonus: { vidaMaxima: 85, ataque: 0, defesa: 0, energiaMaxima: 0 },
    },

    // Clérigo (3 armas: Ataque, Mana, Vida)
    {
      id: "arma-clerigo-ataque",
      nome: "Maça Solar",
      categoria: "ARMA",
      classePermitida: "Clérigo",
      preco: 85,
      descricao: "Maça abençoada que reforça o Ataque do Clérigo.",
      bonus: { vidaMaxima: 0, ataque: 9, defesa: 0, energiaMaxima: 0 },
    },
    {
      id: "arma-clerigo-mana",
      nome: "Cálice da Fonte Arcana",
      categoria: "ARMA",
      classePermitida: "Clérigo",
      preco: 80,
      descricao: "Relíquia que expande a reserva de Mana do Clérigo.",
      bonus: { vidaMaxima: 0, ataque: 0, defesa: 0, energiaMaxima: 35 },
    },
    {
      id: "arma-clerigo-vida",
      nome: "Báculo da Bênção Maior",
      categoria: "ARMA",
      classePermitida: "Clérigo",
      preco: 80,
      descricao: "Báculo restaurador que aumenta a Vida Máxima do Clérigo.",
      bonus: { vidaMaxima: 75, ataque: 0, defesa: 0, energiaMaxima: 0 },
    },
  ];

  get comprasRealizadas(): readonly string[] {
    return [...this._comprasRealizadas];
  }

  private escalarItem(base: ItemLoja, nivelLoja: number): ItemLoja {
    const nivel = Math.max(1, Math.round(nivelLoja));
    const escala = 1 + Math.floor(nivel / 20) * 0.35;
    return {
      ...base,
      preco: Math.round(base.preco * (1 + Math.floor(nivel / 20) * 0.25)),
      bonus: {
        vidaMaxima: Math.round(base.bonus.vidaMaxima * escala),
        ataque: Math.round(base.bonus.ataque * escala),
        defesa: Math.round(base.bonus.defesa * escala),
        energiaMaxima: Math.round(base.bonus.energiaMaxima * escala),
      },
    };
  }

  /**
   * Lista as 3 poções universais e as 3 armas exclusivas da classe do herói.
   */
  listarItensParaClasse(classeHeroi: string, nivelLoja: number = 10): ItemLoja[] {
    const pocoes = LojaDungeon._pocoesBase.map((item) =>
      this.escalarItem(item, nivelLoja)
    );
    const armas = LojaDungeon._armasBase
      .filter((item) => item.classePermitida === classeHeroi)
      .map((item) => this.escalarItem(item, nivelLoja));

    return [...pocoes, ...armas];
  }

  /**
   * Valida classe/ouro, debita o custo e aplica o bônus permanente ao herói.
   */
  comprarItem(
    idItem: string,
    heroi: Personagem,
    progressao: ProgressaoJogador,
    nivelLoja: number = 10
  ): ResultadoCompraLoja {
    const catalogo = [...LojaDungeon._pocoesBase, ...LojaDungeon._armasBase];
    const base = catalogo.find((item) => item.id === idItem);
    if (!base) {
      throw new BatalhaInvalidaError("Item selecionado não existe na Loja.");
    }
    if (base.classePermitida !== null && base.classePermitida !== heroi.classe) {
      throw new BatalhaInvalidaError(
        `${base.nome} é exclusivo para a classe ${base.classePermitida}.`
      );
    }

    const itemEscalado = this.escalarItem(base, nivelLoja);
    const ouroRestante = progressao.gastarOuro(itemEscalado.preco);
    heroi.aprimorarAtributos(itemEscalado.bonus);
    this._comprasRealizadas.push(itemEscalado.id);

    return {
      item: itemEscalado,
      ouroRestante,
    };
  }
}
