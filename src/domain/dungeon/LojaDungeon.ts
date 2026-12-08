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
      nome: "Poção de Força Suprema",
      categoria: "POCAO",
      classePermitida: null,
      preco: 45,
      descricao: "Concede um grande aumento permanente de Ataque para elevar seu dano.",
      bonus: { vidaMaxima: 0, ataque: 22, defesa: 0, energiaMaxima: 0 },
    },
    {
      id: "pocao-defesa",
      nome: "Poção de Defesa Titânica",
      categoria: "POCAO",
      classePermitida: null,
      preco: 45,
      descricao: "Reforça drasticamente a Defesa permanente para suportar golpes pesados.",
      bonus: { vidaMaxima: 0, ataque: 0, defesa: 18, energiaMaxima: 0 },
    },
    {
      id: "pocao-vida",
      nome: "Poção de Vida Colossal",
      categoria: "POCAO",
      classePermitida: null,
      preco: 45,
      descricao: "Aumenta muito a Vida Máxima e restaura vitalidade imediata.",
      bonus: { vidaMaxima: 180, ataque: 0, defesa: 0, energiaMaxima: 0 },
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
      descricao: "Arma pesada para Guerreiro com enorme bônus de dano físico.",
      bonus: { vidaMaxima: 0, ataque: 30, defesa: 0, energiaMaxima: 0 },
    },
    {
      id: "arma-guerreiro-mana",
      nome: "Lâmina Rúnica de Ferro",
      categoria: "ARMA",
      classePermitida: "Guerreiro",
      preco: 80,
      descricao: "Espada gravada que amplia fortemente a Mana e o Ataque do Guerreiro.",
      bonus: { vidaMaxima: 0, ataque: 10, defesa: 0, energiaMaxima: 45 },
    },
    {
      id: "arma-guerreiro-vida",
      nome: "Montante da Vitalidade",
      categoria: "ARMA",
      classePermitida: "Guerreiro",
      preco: 80,
      descricao: "Espada colossal que reforça muito a Vida Máxima e Defesa do Guerreiro.",
      bonus: { vidaMaxima: 240, ataque: 0, defesa: 8, energiaMaxima: 0 },
    },

    // Mago (3 armas: Ataque, Mana, Vida)
    {
      id: "arma-mago-ataque",
      nome: "Cajado da Chama Eterna",
      categoria: "ARMA",
      classePermitida: "Mago",
      preco: 85,
      descricao: "Cajado ofensivo que potencializa drasticamente o dano mágico do Mago.",
      bonus: { vidaMaxima: 0, ataque: 34, defesa: 0, energiaMaxima: 0 },
    },
    {
      id: "arma-mago-mana",
      nome: "Orbe do Fluxo Infinito",
      categoria: "ARMA",
      classePermitida: "Mago",
      preco: 80,
      descricao: "Foco arcano que expande enormemente a Mana e o poder mágico do Mago.",
      bonus: { vidaMaxima: 0, ataque: 12, defesa: 0, energiaMaxima: 60 },
    },
    {
      id: "arma-mago-vida",
      nome: "Cetro da Longevidade",
      categoria: "ARMA",
      classePermitida: "Mago",
      preco: 80,
      descricao: "Artefato protetor que fortalece muito a Vida Máxima e Defesa do Mago.",
      bonus: { vidaMaxima: 210, ataque: 0, defesa: 8, energiaMaxima: 0 },
    },

    // Arqueiro (3 armas: Ataque, Mana, Vida)
    {
      id: "arma-arqueiro-ataque",
      nome: "Arco Longo de Ébano",
      categoria: "ARMA",
      classePermitida: "Arqueiro",
      preco: 85,
      descricao: "Arco de alta tensão que eleva drasticamente o dano do Arqueiro.",
      bonus: { vidaMaxima: 0, ataque: 32, defesa: 0, energiaMaxima: 0 },
    },
    {
      id: "arma-arqueiro-mana",
      nome: "Aljava Etérea",
      categoria: "ARMA",
      classePermitida: "Arqueiro",
      preco: 80,
      descricao: "Aljava encantada que aumenta muito a Mana e precisão do Arqueiro.",
      bonus: { vidaMaxima: 0, ataque: 10, defesa: 0, energiaMaxima: 50 },
    },
    {
      id: "arma-arqueiro-vida",
      nome: "Arco da Brisa Vital",
      categoria: "ARMA",
      classePermitida: "Arqueiro",
      preco: 80,
      descricao: "Arco élfico que concede muita Vida Máxima e Defesa ao Arqueiro.",
      bonus: { vidaMaxima: 220, ataque: 0, defesa: 8, energiaMaxima: 0 },
    },

    // Paladino (3 armas: Ataque, Mana, Vida)
    {
      id: "arma-paladino-ataque",
      nome: "Martelo da Aurora",
      categoria: "ARMA",
      classePermitida: "Paladino",
      preco: 85,
      descricao: "Martelo consagrado que amplia fortemente o dano do Paladino.",
      bonus: { vidaMaxima: 0, ataque: 28, defesa: 6, energiaMaxima: 0 },
    },
    {
      id: "arma-paladino-mana",
      nome: "Relíquia Sagrada de Mana",
      categoria: "ARMA",
      classePermitida: "Paladino",
      preco: 80,
      descricao: "Símbolo devoto que amplia muito a Mana sagrada do Paladino.",
      bonus: { vidaMaxima: 0, ataque: 8, defesa: 0, energiaMaxima: 52 },
    },
    {
      id: "arma-paladino-vida",
      nome: "Lâmina do Guardião",
      categoria: "ARMA",
      classePermitida: "Paladino",
      preco: 80,
      descricao: "Arma de guarda que eleva muito a Vida Máxima e Defesa do Paladino.",
      bonus: { vidaMaxima: 260, ataque: 0, defesa: 12, energiaMaxima: 0 },
    },

    // Clérigo (3 armas: Ataque, Mana, Vida)
    {
      id: "arma-clerigo-ataque",
      nome: "Maça Solar",
      categoria: "ARMA",
      classePermitida: "Clérigo",
      preco: 85,
      descricao: "Maça abençoada que reforça fortemente o Ataque do Clérigo.",
      bonus: { vidaMaxima: 0, ataque: 26, defesa: 0, energiaMaxima: 10 },
    },
    {
      id: "arma-clerigo-mana",
      nome: "Cálice da Fonte Arcana",
      categoria: "ARMA",
      classePermitida: "Clérigo",
      preco: 80,
      descricao: "Relíquia que expande enormemente a reserva de Mana do Clérigo.",
      bonus: { vidaMaxima: 0, ataque: 8, defesa: 0, energiaMaxima: 60 },
    },
    {
      id: "arma-clerigo-vida",
      nome: "Báculo da Bênção Maior",
      categoria: "ARMA",
      classePermitida: "Clérigo",
      preco: 80,
      descricao: "Báculo restaurador que aumenta muito a Vida Máxima e Defesa do Clérigo.",
      bonus: { vidaMaxima: 240, ataque: 0, defesa: 10, energiaMaxima: 0 },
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
   * Sorteia 3 itens distintos da Loja para escolha direta (1 poção poderosa + 1 arma da classe + 1 item bônus).
   */
  sortearTresOfertas(
    classeHeroi: string,
    nivelLoja: number = 10,
    gerador: () => number = Math.random
  ): ItemLoja[] {
    const todos = this.listarItensParaClasse(classeHeroi, nivelLoja);
    const pocoes = todos.filter((item) => item.categoria === "POCAO");
    const armas = todos.filter((item) => item.categoria === "ARMA");
    const sortearIndice = (tamanho: number): number =>
      Math.min(tamanho - 1, Math.max(0, Math.floor(gerador() * tamanho)));

    const escolhidos: ItemLoja[] = [];
    if (pocoes.length > 0) {
      escolhidos.push(pocoes[sortearIndice(pocoes.length)]);
    }
    if (armas.length > 0) {
      escolhidos.push(armas[sortearIndice(armas.length)]);
    }

    const restantes = todos.filter(
      (item) => !escolhidos.some((sel) => sel.id === item.id)
    );
    while (escolhidos.length < 3 && restantes.length > 0) {
      const idx = sortearIndice(restantes.length);
      escolhidos.push(restantes.splice(idx, 1)[0]);
    }
    return escolhidos;
  }

  /**
   * Seleciona aleatoriamente um item acessível dentre as ofertas da Loja (usado pelo Modo Automático).
   */
  escolherOfertaAleatoria(
    ofertas: readonly ItemLoja[],
    ouroDisponivel: number,
    gerador: () => number = Math.random
  ): ItemLoja | null {
    if (ofertas.length === 0) {
      return null;
    }
    const acessiveis = ofertas.filter((item) => item.preco <= ouroDisponivel);
    const pool = acessiveis.length > 0 ? acessiveis : ofertas;
    const indice = Math.min(
      pool.length - 1,
      Math.max(0, Math.floor(gerador() * pool.length))
    );
    return pool[indice];
  }

  /**
   * Aplica a escolha de 1 item na tela da Loja (debita o preço em ouro quando houver saldo ou concede como recompensa de marco).
   */
  resgatarEscolhaLoja(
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
    if (progressao.ouro >= itemEscalado.preco) {
      progressao.gastarOuro(itemEscalado.preco);
    }
    heroi.aprimorarAtributos(itemEscalado.bonus);
    this._comprasRealizadas.push(itemEscalado.id);

    return {
      item: itemEscalado,
      ouroRestante: progressao.ouro,
    };
  }

  /**
   * Usado pelo Modo Automático: gasta todo o ouro disponível em itens completamente aleatórios da Loja
   * (garantindo ao menos 1 item para liberar a saída e evitando acúmulo excessivo de ouro).
   */
  comprarTudoAleatoriamente(
    heroi: Personagem,
    progressao: ProgressaoJogador,
    nivelLoja: number = 10,
    gerador: () => number = Math.random
  ): ItemLoja[] {
    const catalogo = this.listarItensParaClasse(heroi.classe, nivelLoja);
    if (catalogo.length === 0) {
      return [];
    }

    const comprados: ItemLoja[] = [];
    const menorPreco = Math.min(...catalogo.map((item) => item.preco));

    if (progressao.ouro < menorPreco) {
      const idx = Math.min(
        catalogo.length - 1,
        Math.max(0, Math.floor(gerador() * catalogo.length))
      );
      const resgate = this.resgatarEscolhaLoja(
        catalogo[idx].id,
        heroi,
        progressao,
        nivelLoja
      );
      comprados.push(resgate.item);
      return comprados;
    }

    let limiteSeguranca = 100;
    while (limiteSeguranca > 0) {
      limiteSeguranca -= 1;
      const acessiveis = catalogo.filter((item) => item.preco <= progressao.ouro);
      if (acessiveis.length === 0) {
        break;
      }
      const idx = Math.min(
        acessiveis.length - 1,
        Math.max(0, Math.floor(gerador() * acessiveis.length))
      );
      const resultado = this.comprarItem(
        acessiveis[idx].id,
        heroi,
        progressao,
        nivelLoja
      );
      comprados.push(resultado.item);
    }

    return comprados;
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
