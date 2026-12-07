import { ClasseItem, Item, Personagem } from '../models/index.js';
import { CatalogoItens } from './CatalogoItens.js';

export type CategoriaLoja =
  | 'ARMAS_NEUTRAS'
  | 'ARMAS_E_AMIGOS'
  | 'ALIADOS'
  | 'ITENS_ATAQUE'
  | 'CURA_E_PROTECAO'
  | 'HASTE';

/**
 * Classe base abstrata das lojas do jogo (polimorfismo).
 * Cada loja concreta define seu filtro de itens elegíveis no catálogo.
 */
export abstract class Loja {
  private readonly _id: string;
  private readonly _nome: string;
  private readonly _descricao: string;
  private readonly _categoria: CategoriaLoja;

  protected constructor(
    id: string,
    nome: string,
    descricao: string,
    categoria: CategoriaLoja,
  ) {
    this._id = id;
    this._nome = nome;
    this._descricao = descricao;
    this._categoria = categoria;
  }

  public get id(): string {
    return this._id;
  }

  public get nome(): string {
    return this._nome;
  }

  public get descricao(): string {
    return this._descricao;
  }

  public get categoria(): CategoriaLoja {
    return this._categoria;
  }

  /** Seleciona os itens do catálogo compatíveis com a especialidade desta loja. */
  public abstract filtrarItensElegiveis(
    catalogo: CatalogoItens,
    classePersonagem?: ClasseItem,
  ): Item[];

  /** Sorteia até `quantidade` itens (padrão 3) dentre os elegíveis desta loja. */
  public gerarOfertas(
    catalogo: CatalogoItens,
    quantidade = 3,
    classePersonagem?: ClasseItem,
  ): Item[] {
    const elegiveis = [...this.filtrarItensElegiveis(catalogo, classePersonagem)];
    for (let i = elegiveis.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [elegiveis[i], elegiveis[j]] = [elegiveis[j], elegiveis[i]];
    }
    return elegiveis.slice(0, Math.max(0, Math.min(quantidade, elegiveis.length)));
  }

  /**
   * Esqueleto de compra na loja: consome o custo do item em ouro do personagem
   * (lança `OuroInsuficienteError` se o saldo for insuficiente).
   */
  public comprarItem(personagem: Personagem, item: Item): void {
    personagem.gastarOuro(item.custoOuro);
  }

  /** Utilitário protegido para verificar se o item contém alguma palavra-chave nas tags ou efeito. */
  protected contemPalavraChave(item: Item, termos: readonly string[]): boolean {
    const texto = `${item.tags.join(' ')} ${item.efeito}`.toLowerCase();
    return termos.some((termo) => texto.includes(termo.toLowerCase()));
  }
}

/** 1. Esqueleto da loja focada em armas neutras. */
export class LojaArmasNeutras extends Loja {
  constructor() {
    super(
      'loja-armas-neutras',
      'Loja de Armas Neutras',
      'Oferece armas e equipamentos neutros utilizáveis por qualquer classe.',
      'ARMAS_NEUTRAS',
    );
  }

  public override filtrarItensElegiveis(catalogo: CatalogoItens): Item[] {
    return catalogo.itens.filter(
      (item) =>
        item.classe === 'Neutro' &&
        this.contemPalavraChave(item, ['arma', 'adaga', 'espada', 'ataque', 'ferramenta']),
    );
  }
}

/** 2. Esqueleto da loja focada em armas e amigos/criaturas. */
export class LojaArmasEAmigos extends Loja {
  constructor() {
    super(
      'loja-armas-amigos',
      'Loja de Armas e Amigos',
      'Combina armamentos ofensivos com criaturas e companheiros de combate.',
      'ARMAS_E_AMIGOS',
    );
  }

  public override filtrarItensElegiveis(
    catalogo: CatalogoItens,
    classePersonagem?: ClasseItem,
  ): Item[] {
    return catalogo.itens.filter(
      (item) =>
        (item.classe === 'Neutro' || !classePersonagem || item.classe === classePersonagem) &&
        this.contemPalavraChave(item, ['arma', 'amigo', 'criatura', 'invoca', 'familiar']),
    );
  }
}

/** 3. Esqueleto da loja focada em aliados e criaturas auxiliares. */
export class LojaAliados extends Loja {
  constructor() {
    super(
      'loja-aliados',
      'Loja de Aliados',
      'Especializada em aliados, criaturas invocadas e sinergias de grupo.',
      'ALIADOS',
    );
  }

  public override filtrarItensElegiveis(
    catalogo: CatalogoItens,
    classePersonagem?: ClasseItem,
  ): Item[] {
    return catalogo.itens.filter(
      (item) =>
        (item.classe === 'Neutro' || !classePersonagem || item.classe === classePersonagem) &&
        this.contemPalavraChave(item, ['aliado', 'criatura', 'invoca', 'familiar', 'enxame']),
    );
  }
}

/** 4. Esqueleto da loja focada em itens de ataque e dano. */
export class LojaItensAtaque extends Loja {
  constructor() {
    super(
      'loja-ataque',
      'Loja de Itens de Ataque',
      'Concentra itens voltados para dano direto, crítico e escalonamento ofensivo.',
      'ITENS_ATAQUE',
    );
  }

  public override filtrarItensElegiveis(
    catalogo: CatalogoItens,
    classePersonagem?: ClasseItem,
  ): Item[] {
    return catalogo.itens.filter(
      (item) =>
        (item.classe === 'Neutro' || !classePersonagem || item.classe === classePersonagem) &&
        this.contemPalavraChave(item, ['dano', 'ataque', 'crítico', 'critico', 'arma']),
    );
  }
}

/** 5. Esqueleto da loja focada em itens de cura, escudo e proteção. */
export class LojaCuraEProtecao extends Loja {
  constructor() {
    super(
      'loja-cura-protecao',
      'Loja de Cura e Proteção',
      'Oferece escudos, defesas, regeneração e recuperação de vida.',
      'CURA_E_PROTECAO',
    );
  }

  public override filtrarItensElegiveis(
    catalogo: CatalogoItens,
    classePersonagem?: ClasseItem,
  ): Item[] {
    return catalogo.itens.filter(
      (item) =>
        (item.classe === 'Neutro' || !classePersonagem || item.classe === classePersonagem) &&
        this.contemPalavraChave(item, ['cura', 'escudo', 'defesa', 'prote', 'vida']),
    );
  }
}

/** 6. Esqueleto da loja focada em Aceleração (Haste) e recarga rápida. */
export class LojaHaste extends Loja {
  constructor() {
    super(
      'loja-haste',
      'Loja de Haste',
      'Especializada em Aceleração (Haste) e redução de tempo de recarga.',
      'HASTE',
    );
  }

  public override filtrarItensElegiveis(
    catalogo: CatalogoItens,
    classePersonagem?: ClasseItem,
  ): Item[] {
    return catalogo.itens.filter(
      (item) =>
        (item.classe === 'Neutro' || !classePersonagem || item.classe === classePersonagem) &&
        this.contemPalavraChave(item, ['aceleração', 'aceleracao', 'haste', 'recarga']),
    );
  }
}

/** Instancia e retorna os 6 esqueletos de lojas padrão do jogo. */
export function criarLojasPadrao(): Loja[] {
  return [
    new LojaArmasNeutras(),
    new LojaArmasEAmigos(),
    new LojaAliados(),
    new LojaItensAtaque(),
    new LojaCuraEProtecao(),
    new LojaHaste(),
  ];
}
