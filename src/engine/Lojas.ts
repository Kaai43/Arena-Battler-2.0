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
 * Cada loja possui um lojista nomeado (`_nomeLojista`), o que vende (`_oQueVende`)
 * e o filtro próprio de itens elegíveis no catálogo.
 */
export abstract class Loja {
  private readonly _id: string;
  private readonly _nome: string;
  private readonly _nomeLojista: string;
  private readonly _oQueVende: string;
  private readonly _descricao: string;
  private readonly _categoria: CategoriaLoja;

  protected constructor(
    id: string,
    nome: string,
    nomeLojista: string,
    oQueVende: string,
    descricao: string,
    categoria: CategoriaLoja,
  ) {
    this._id = id;
    this._nome = nome;
    this._nomeLojista = nomeLojista;
    this._oQueVende = oQueVende;
    this._descricao = descricao;
    this._categoria = categoria;
  }

  public get id(): string {
    return this._id;
  }

  public get nome(): string {
    return this._nome;
  }

  /** Nome do lojista exibido no centro do círculo clicável acima do tabuleiro. */
  public get nomeLojista(): string {
    return this._nomeLojista;
  }

  /** Rótulo curto do que o lojista vende, exibido embaixo do nome no círculo. */
  public get oQueVende(): string {
    return this._oQueVende;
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

  /**
   * Sorteia até `quantidade` itens (padrão 3) dentre os elegíveis desta loja.
   * Se o filtro específico tiver menos itens que `quantidade`, completa com itens neutros/da classe.
   */
  public gerarOfertas(
    catalogo: CatalogoItens,
    quantidade = 3,
    classePersonagem?: ClasseItem,
  ): Item[] {
    const elegiveis = [...this.filtrarItensElegiveis(catalogo, classePersonagem)];
    const embaralhados = this.embaralhar(elegiveis);
    const selecionados = embaralhados.slice(0, Math.min(quantidade, embaralhados.length));

    if (selecionados.length < quantidade) {
      const idsUsados = new Set(selecionados.map((item) => item.id));
      const extras = catalogo
        .sortearItens(quantidade * 2, classePersonagem)
        .filter((item) => !idsUsados.has(item.id));
      for (const extra of extras) {
        if (selecionados.length >= quantidade) break;
        selecionados.push(extra);
        idsUsados.add(extra.id);
      }
    }

    return selecionados;
  }

  /**
   * Executa a compra de um item na loja: consome o custo em ouro do personagem
   * (lança `OuroInsuficienteError` se o saldo for insuficiente).
   */
  public comprarItem(personagem: Personagem, item: Item): void {
    personagem.gastarOuro(item.custoOuro);
  }

  /** Utilitário protegido para verificar se o item contém alguma palavra-chave nas tags ou efeito. */
  protected contemPalavraChave(item: Item, termos: readonly string[]): boolean {
    const texto = `${item.nome} ${item.tags.join(' ')} ${item.efeito}`.toLowerCase();
    return termos.some((termo) => texto.includes(termo.toLowerCase()));
  }

  private embaralhar(lista: Item[]): Item[] {
    const copia = [...lista];
    for (let i = copia.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [copia[i], copia[j]] = [copia[j], copia[i]];
    }
    return copia;
  }
}

/** 1. Lojista Borin — Armas Neutras. */
export class LojaArmasNeutras extends Loja {
  constructor() {
    super(
      'loja-armas-neutras',
      'Loja de Armas Neutras',
      'Borin',
      'Armas Neutras',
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

/** 2. Lojista Mira — Armas e Amigos. */
export class LojaArmasEAmigos extends Loja {
  constructor() {
    super(
      'loja-armas-amigos',
      'Loja de Armas e Amigos',
      'Mira',
      'Armas e Amigos',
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

/** 3. Lojista Talia — Aliados. */
export class LojaAliados extends Loja {
  constructor() {
    super(
      'loja-aliados',
      'Loja de Aliados',
      'Talia',
      'Aliados',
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

/** 4. Lojista Krag — Itens de Ataque. */
export class LojaItensAtaque extends Loja {
  constructor() {
    super(
      'loja-ataque',
      'Loja de Itens de Ataque',
      'Krag',
      'Itens de Ataque',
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

/** 5. Lojista Elara — Cura e Proteção. */
export class LojaCuraEProtecao extends Loja {
  constructor() {
    super(
      'loja-cura-protecao',
      'Loja de Cura e Proteção',
      'Elara',
      'Cura e Proteção',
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

/** 6. Lojista Zed — Haste. */
export class LojaHaste extends Loja {
  constructor() {
    super(
      'loja-haste',
      'Loja de Haste',
      'Zed',
      'Haste',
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

/** Sorteia `quantidade` lojas aleatórias (padrão 3) para exibição como círculos de lojistas. */
export function sortearLojas(quantidade = 3): Loja[] {
  const todas = criarLojasPadrao();
  for (let i = todas.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [todas[i], todas[j]] = [todas[j], todas[i]];
  }
  return todas.slice(0, Math.max(1, Math.min(quantidade, todas.length)));
}
