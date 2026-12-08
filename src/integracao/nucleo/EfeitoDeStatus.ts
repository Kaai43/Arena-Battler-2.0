/**
 * Efeitos de status.
 *
 * EfeitoDeStatus é a classe abstrata base. Os efeitos genéricos (queimadura,
 * sangramento, bênção etc.) ficam neste arquivo. Efeitos estritamente ligados a
 * uma classe podem ficar no arquivo da classe, reutilizando esta base.
 */

import type { ContextoDeHabilidade } from './Tipos.js';
import type { Personagem } from './Personagem.js';
import type { Ataque, Combatente } from './Tipos.js';
import {
  Atributo,
  Distancia,
  Empilhamento,
  TipoDeDano,
  TipoDeEfeito,
} from './Tipos.js';
import { CONFIG } from './Config.js';

/** Opções aceitas por qualquer efeito concreto. */
export interface OpcoesEfeito {
  /** Identificador estável do efeito (usado para empilhar/remover). */
  readonly tipo: TipoDeEfeito;
  /** Nome exibido em logs e mensagens. */
  readonly nome: string;
  /** Duração em turnos; valores menores que 1 viram 1. */
  readonly duracao: number;
  /** Indica se o efeito é benéfico (usado pela Cura Restauradora). */
  readonly positivo?: boolean;
  /** Quem aplicou o efeito, quando relevante para dano/cura. */
  readonly origem?: Combatente;
  /** Política usada quando o mesmo efeito é aplicado de novo. */
  readonly empilhamento?: Empilhamento;
}

/**
 * Classe base abstrata de todos os efeitos.
 *
 * O ciclo de vida é controlado pelo Personagem: aoAplicar, aoTodoTurno,
 * aoExpirar e os modificadores. Nenhum efeito conhece o motor de batalha.
 */
export abstract class EfeitoDeStatus {
  public readonly tipo: TipoDeEfeito;
  public readonly nome: string;
  public readonly positivo: boolean;
  public readonly origem?: Combatente;
  public readonly empilhamento: Empilhamento;

  private duracaoRestante: number;

  protected constructor(opcoes: OpcoesEfeito) {
    this.tipo = opcoes.tipo;
    this.nome = opcoes.nome;
    this.duracaoRestante = Math.max(1, Math.floor(opcoes.duracao));
    this.positivo = opcoes.positivo ?? false;
    this.origem = opcoes.origem;
    this.empilhamento = opcoes.empilhamento ?? Empilhamento.RENOVAR_DURACAO;
  }

  /** Duração restante em turnos. */
  public get duracao(): number {
    return this.duracaoRestante;
  }

  /** Verdadeiro enquanto ainda houver duração. */
  public get ativo(): boolean {
    return this.duracaoRestante > 0;
  }

  /**
   * Categoria usada por efeitos de limpeza (Purificar).
   * O padrão do projeto é `positivo: true` para buffs; todo o restante é
   * tratado como negativo.
   */
  public get categoria(): 'positivo' | 'negativo' {
    return this.positivo ? 'positivo' : 'negativo';
  }

  /** Reduz a duração em `quantidade` turnos, sem ficar negativa. */
  public reduzirDuracao(quantidade = 1): void {
    this.duracaoRestante = Math.max(0, this.duracaoRestante - quantidade);
  }

  /**
   * Renova a duração mantendo o maior valor entre a atual e a nova.
   * É usada pela política de empilhamento `NENHUM`.
   */
  public renovarDuracao(duracao: number): void {
    this.duracaoRestante = Math.max(this.duracaoRestante, Math.floor(duracao));
  }

  /**
   * Soma a duração do novo efeito e delega o acúmulo de potência para a
   * subclasse (usado pela política `ACUMULAR`).
   */
  public acumular(outro: EfeitoDeStatus): void {
    this.duracaoRestante += outro.duracao;
    this.aoAcumular(outro);
  }

  // --- Ganchos ------------------------------------------------------------

  /** Executado uma única vez, quando o efeito entra no personagem. */
  public aoAplicar(_portador: Personagem): void {
    // Gancho opcional.
  }

  /** Executado no fim do turno do portador. */
  public aoTodoTurno(_portador: Combatente, _contexto: ContextoDeHabilidade): void {
    // Gancho opcional.
  }

  public aoExpirar(_portador: Personagem): void {
    // Gancho opcional.
  }

  /** Altera os atributos efetivos do portador (cópia mutável). */
  public modificarAtributos(
    _portador: Personagem,
    _atributos: Record<Atributo, number>,
  ): void {
    // Gancho opcional.
  }

  /** Retorna o dano já modificado por este efeito. */
  public modificarDanoRecebido(
    _portador: Personagem,
    dano: number,
    _ataque: Ataque,
  ): number {
    return dano;
  }

  /** Retorna o dano causado já modificado por este efeito. */
  public modificarDanoCausado(
    _portador: Personagem,
    dano: number,
    _tipo: TipoDeDano,
  ): number {
    return dano;
  }

  /** Retorna a cura já modificada por este efeito. */
  public modificarCuraRecebida(_portador: Personagem, cura: number): number {
    return cura;
  }

  /** Bônus somado à chance de acerto do próximo ataque. */
  public modificarChanceDeAcerto(_portador: Personagem, chance: number): number {
    return chance;
  }

  /** Bônus somado à chance de crítico do próximo ataque. */
  public modificarChanceDeCritico(_portador: Personagem, chance: number): number {
    return chance;
  }

  /** Retorna a esquiva já modificada por este efeito. */
  public modificarEsquiva(_portador: Personagem, esquiva: number): number {
    return esquiva;
  }

  /** Indica se o efeito é consumido após um ataque básico. */
  public consumirAposAtaque(): boolean {
    return false;
  }

  /** Gancho opcional chamado quando outro efeito do mesmo tipo é acumulado. */
  protected aoAcumular(_outro: EfeitoDeStatus): void {
    // Gancho opcional.
  }
}

// ---------------------------------------------------------------------------
// Efeitos de dano por turno
// ---------------------------------------------------------------------------

/** Base para efeitos que causam dano direto no fim do turno. */
export abstract class DanoPorTurno extends EfeitoDeStatus {
  protected potencia: number;

  /**
   * @param opcoes Dados comuns do efeito (tipo, nome, duração, origem...).
   * @param potencia Dano aplicado a cada turno; mínimo 1.
   */
  protected constructor(
    opcoes: OpcoesEfeito,
    potencia: number,
  ) {
    super(opcoes);
    this.potencia = Math.max(1, potencia);
  }

  /** Dano aplicado a cada turno. */
  public get danoPorTurno(): number {
    return this.potencia;
  }

  /** Dano total que ainda seria aplicado se o efeito durasse até o fim. */
  public get danoRestanteAcumulado(): number {
    return this.potencia * Math.max(0, this.duracao);
  }

  /** Aplica o dano direto no portador (sem defesa nem esquiva). */
  public override aoTodoTurno(
    portador: Combatente,
    _contexto: ContextoDeHabilidade,
  ): void {
    portador.sofrerDanoDireto(this.potencia, this.tipoDeDano(), this.origem);
  }

  /** Tipo de dano específico de cada efeito concreto. */
  protected abstract tipoDeDano(): TipoDeDano;

  /** Ao acumular, soma a potência do novo efeito. */
  protected override aoAcumular(outro: EfeitoDeStatus): void {
    if (outro instanceof DanoPorTurno) {
      this.potencia += outro.potencia;
    }
  }
}

/** Queimadura: dano de fogo por turno. */
export class Queimadura extends DanoPorTurno {
  /** @param potencia Dano por turno; @param duracao Turnos; @param origem Quem aplicou. */
  public constructor(potencia: number, duracao: number, origem?: Combatente) {
    super(
      {
        tipo: TipoDeEfeito.QUEIMADURA,
        nome: 'Queimadura',
        duracao,
        origem,
        empilhamento: Empilhamento.ACUMULAR,
      },
      potencia,
    );
  }

  protected tipoDeDano(): TipoDeDano {
    return TipoDeDano.FOGO;
  }
}

/** Sangramento: dano físico contínuo, removível por Cura Restauradora. */
export class Sangramento extends DanoPorTurno {
  /** @param potencia Dano por turno; @param duracao Turnos; @param origem Quem aplicou. */
  public constructor(potencia: number, duracao: number, origem?: Combatente) {
    super(
      {
        tipo: TipoDeEfeito.SANGRAMENTO,
        nome: 'Sangramento',
        duracao,
        origem,
        empilhamento: Empilhamento.RENOVAR_DURACAO,
      },
      potencia,
    );
  }

  protected tipoDeDano(): TipoDeDano {
    return TipoDeDano.SANGRAMENTO;
  }
}

/** Veneno: dano contínuo, removível por Cura Restauradora. */
export class Veneno extends DanoPorTurno {
  /** @param potencia Dano por turno; @param duracao Turnos; @param origem Quem aplicou. */
  public constructor(potencia: number, duracao: number, origem?: Combatente) {
    super(
      {
        tipo: TipoDeEfeito.VENENO,
        nome: 'Veneno',
        duracao,
        origem,
        empilhamento: Empilhamento.ACUMULAR,
      },
      potencia,
    );
  }

  protected tipoDeDano(): TipoDeDano {
    return TipoDeDano.VENENO;
  }
}

// ---------------------------------------------------------------------------
// Controle e vulnerabilidade
// ---------------------------------------------------------------------------

/** Lentidão: reduz agilidade, iniciativa e, por consequência, esquiva. */
export class Lentidao extends EfeitoDeStatus {
  private readonly reducaoDeAgilidade: number;

  /**
   * @param reducaoDeAgilidade Fração de redução (0 a 0.9).
   * @param duracao Turnos de duração.
   * @param origem Quem aplicou.
   */
  public constructor(
    reducaoDeAgilidade = 0.35,
    duracao = 2,
    origem?: Combatente,
  ) {
    super({
      tipo: TipoDeEfeito.LENTIDAO,
      nome: 'Lentidão',
      duracao,
      origem,
      empilhamento: Empilhamento.RENOVAR_DURACAO,
    });
    this.reducaoDeAgilidade = Math.min(0.9, Math.max(0, reducaoDeAgilidade));
  }

  public override modificarAtributos(
    _portador: Personagem,
    atributos: Record<Atributo, number>,
  ): void {
    const atual = atributos[Atributo.AGILIDADE];
    atributos[Atributo.AGILIDADE] = Math.max(
      0,
      Math.round(atual * (1 - this.reducaoDeAgilidade)),
    );
  }
}

/**
 * Base de efeitos que impedem a ação enquanto durar.
 *
 * Ao terminar, concede imunidade curta a novo controle para evitar que o alvo
 * fique preso em uma corrente infinita de atordoamentos/congelamentos.
 */
export abstract class EfeitoDeControle extends EfeitoDeStatus {
  public override aoExpirar(portador: Personagem): void {
    portador.aplicarEfeito(
      new ImunidadeAControle(CONFIG.controle.imunidadePosControle),
    );
  }
}

/** Atordoado: o portador perde o turno. */
export class Atordoado extends EfeitoDeControle {
  /** @param duracao Turnos de duração; @param origem Quem aplicou. */
  public constructor(duracao = 1, origem?: Combatente) {
    super({
      tipo: TipoDeEfeito.ATORDOADO,
      nome: 'Atordoado',
      duracao,
      origem,
      empilhamento: Empilhamento.RENOVAR_DURACAO,
    });
  }
}

/** Molhado: marca de vulnerabilidade a raio. */
export class Molhado extends EfeitoDeStatus {
  /** @param duracao Turnos de duração; @param origem Quem aplicou. */
  public constructor(duracao = 2, origem?: Combatente) {
    super({
      tipo: TipoDeEfeito.MOLHADO,
      nome: 'Molhado',
      duracao,
      origem,
      empilhamento: Empilhamento.RENOVAR_DURACAO,
    });
  }
}

// ---------------------------------------------------------------------------
// Buffs e utilidades
// ---------------------------------------------------------------------------

/** Regeneração: cura por turno. */
export class Regeneracao extends EfeitoDeStatus {
  private potencia: number;

  /** @param potencia Cura por turno; @param duracao Turnos; @param origem Quem aplicou. */
  public constructor(potencia: number, duracao: number, origem?: Combatente) {
    super({
      tipo: TipoDeEfeito.REGENERACAO,
      nome: 'Regeneração',
      duracao,
      positivo: true,
      origem,
      empilhamento: Empilhamento.ACUMULAR,
    });
    this.potencia = Math.max(1, potencia);
  }

  public get curaPorTurno(): number {
    return this.potencia;
  }

  public override aoTodoTurno(portador: Combatente, _contexto: ContextoDeHabilidade): void {
    portador.curar?.(this.potencia, this.origem);
  }

  protected override aoAcumular(outro: EfeitoDeStatus): void {
    if (outro instanceof Regeneracao) {
      this.potencia += outro.potencia;
    }
  }
}

/** Bênção: aumenta o dano causado e reduz o dano recebido. */
export class Bencao extends EfeitoDeStatus {
  public readonly bonusDeDano: number;
  public readonly reducaoDeDano: number;

  /**
   * @param bonusDeDano Fração de aumento de dano (ex.: 0.15 = +15%).
   * @param reducaoDeDano Fração de redução de dano recebido.
   * @param duracao Turnos de duração.
   * @param origem Quem aplicou.
   */
  public constructor(
    bonusDeDano: number,
    reducaoDeDano: number,
    duracao: number,
    origem?: Combatente,
  ) {
    super({
      tipo: TipoDeEfeito.BENCAO,
      nome: 'Bênção Divina',
      duracao,
      positivo: true,
      origem,
      empilhamento: Empilhamento.RENOVAR_DURACAO,
    });
    this.bonusDeDano = bonusDeDano;
    this.reducaoDeDano = reducaoDeDano;
  }

  public override modificarDanoCausado(
    _portador: Personagem,
    dano: number,
    _tipo: TipoDeDano,
  ): number {
    return dano * (1 + this.bonusDeDano);
  }

  public override modificarDanoRecebido(
    _portador: Personagem,
    dano: number,
    _ataque: Ataque,
  ): number {
    return dano * (1 - this.reducaoDeDano);
  }
}

/** Postura Defensiva: reduz dano recebido e habilita contra-ataque. */
export class PosturaDefensiva extends EfeitoDeStatus {
  public readonly reducaoDeDano: number;

  /**
   * @param reducaoDeDano Fração de redução do dano recebido.
   * @param duracao Turnos de duração.
   * @param origem Quem aplicou.
   */
  public constructor(reducaoDeDano: number, duracao: number, origem?: Combatente) {
    super({
      tipo: TipoDeEfeito.POSTURA_DEFENSIVA,
      nome: 'Postura Defensiva',
      duracao,
      positivo: true,
      origem,
      empilhamento: Empilhamento.RENOVAR_DURACAO,
    });
    this.reducaoDeDano = reducaoDeDano;
  }

  public override modificarDanoRecebido(
    _portador: Personagem,
    dano: number,
    _ataque: Ataque,
  ): number {
    return dano * (1 - this.reducaoDeDano);
  }
}

/** Golpe Preciso Preparado: consumido no próximo ataque básico. */
export class GolpePrecisoPreparado extends EfeitoDeStatus {
  public readonly bonusDeDano: number;
  public readonly bonusDeAcerto: number;

  /**
   * @param bonusDeDano Fração de aumento de dano.
   * @param bonusDeAcerto Bônus somado à chance de acerto (0 a 1).
   * @param duracao Turnos de duração.
   * @param origem Quem aplicou.
   */
  public constructor(
    bonusDeDano: number,
    bonusDeAcerto: number,
    duracao: number,
    origem?: Combatente,
  ) {
    super({
      tipo: TipoDeEfeito.GOLPE_PRECISO,
      nome: 'Golpe Preciso Preparado',
      duracao,
      positivo: true,
      origem,
      empilhamento: Empilhamento.RENOVAR_DURACAO,
    });
    this.bonusDeDano = bonusDeDano;
    this.bonusDeAcerto = bonusDeAcerto;
  }

  public override modificarDanoCausado(
    _portador: Personagem,
    dano: number,
    _tipo: TipoDeDano,
  ): number {
    return dano * (1 + this.bonusDeDano);
  }

  public override modificarChanceDeAcerto(
    _portador: Personagem,
    chance: number,
  ): number {
    return chance + this.bonusDeAcerto;
  }

  public override consumirAposAtaque(): boolean {
    return true;
  }
}

/**
 * Berserk: multiplica a FORÇA do portador.
 *
 * O multiplicador é calculado pelo Bárbaro no momento da ativação, pois
 * depende da vitalidade daquele personagem.
 */
export class Berserk extends EfeitoDeStatus {
  private readonly multiplicadorDeForca: number;

  /**
   * @param multiplicadorDeForca Fator aplicado à FORÇA (mínimo 1).
   * @param duracao Turnos de duração.
   * @param origem Quem aplicou.
   */
  public constructor(
    multiplicadorDeForca: number,
    duracao: number,
    origem?: Combatente,
  ) {
    super({
      tipo: TipoDeEfeito.BERSERK,
      nome: 'Berserk',
      duracao,
      positivo: true,
      origem,
      empilhamento: Empilhamento.RENOVAR_DURACAO,
    });
    this.multiplicadorDeForca = Math.max(1, multiplicadorDeForca);
  }

  public override modificarAtributos(
    _portador: Personagem,
    atributos: Record<Atributo, number>,
  ): void {
    atributos[Atributo.FORCA] = Math.round(
      atributos[Atributo.FORCA] * this.multiplicadorDeForca,
    );
  }
}

// ---------------------------------------------------------------------------
// Proteção Divina
// ---------------------------------------------------------------------------

/** Resultado de uma absorção de dano pela Proteção Divina. */
export interface ResultadoDeAbsorcao {
  /** Dano bruto retirado do aliado. */
  readonly absorvido: number;
  /** Dano efetivamente aplicado ao Paladino. */
  readonly custo: number;
  /** Dano que sobrou para o aliado. */
  readonly restante: number;
  /** Indica que o teto de absorção foi atingido. */
  readonly esgotou: boolean;
}

/**
 * Proteção Divina: reduz o dano recebido até um teto.
 *
 * Em PARTY, o Paladino usa esta instância para interceptar dano de aliados.
 * Em SOLO, a mesma instância funciona como barreira pessoal.
 */
export class ProtecaoDivina extends EfeitoDeStatus {
  public readonly reducaoDeDano: number;
  public readonly capacidadeTotal: number;
  private absorvidoTotal = 0;

  /**
   * @param reducaoDeDano Fração de redução aplicada ao custo pago (0 a 0.95).
   * @param capacidadeTotal Dano bruto máximo que pode ser absorvido.
   * @param duracao Turnos de duração.
   * @param origem Quem aplicou.
   */
  public constructor(
    reducaoDeDano: number,
    capacidadeTotal: number,
    duracao: number,
    origem?: Combatente,
  ) {
    super({
      tipo: TipoDeEfeito.PROTECAO_DIVINA,
      nome: 'Proteção Divina',
      duracao,
      positivo: true,
      origem,
      empilhamento: Empilhamento.RENOVAR_DURACAO,
    });
    this.reducaoDeDano = Math.min(0.95, Math.max(0, reducaoDeDano));
    this.capacidadeTotal = Math.max(1, capacidadeTotal);
  }

  public get absorvido(): number {
    return this.absorvidoTotal;
  }

  public get capacidadeRestante(): number {
    return Math.max(0, this.capacidadeTotal - this.absorvidoTotal);
  }

  /**
   * Absorve até o limite disponível.
   *
   * A capacidade controla o dano bruto retirado dos aliados; o custo pago pelo
   * Paladino é esse valor já reduzido pelo percentual de proteção.
   */
  public absorverDano(danoBruto: number): ResultadoDeAbsorcao {
    const restanteDeCapacidade = this.capacidadeRestante;
    const absorvido = Math.min(Math.max(0, danoBruto), restanteDeCapacidade);
    const custo = absorvido * (1 - this.reducaoDeDano);
    const restante = Math.max(0, danoBruto - absorvido);
    this.absorvidoTotal += absorvido;

    const esgotou = this.capacidadeRestante <= 0;
    if (esgotou) {
      this.reduzirDuracao(this.duracao);
    }

    return { absorvido, custo, restante, esgotou };
  }
}

// ---------------------------------------------------------------------------
// Efeitos genéricos das novas habilidades
// ---------------------------------------------------------------------------

/** Opções do efeito que altera dano causado/recebido. */
export interface OpcoesModificadorDeDano {
  readonly tipo: TipoDeEfeito;
  readonly nome: string;
  readonly duracao: number;
  /** Multiplicador do dano causado (1 = neutro). */
  readonly multiplicadorDeDanoCausado?: number;
  /** Multiplicador do dano recebido (1 = neutro). */
  readonly multiplicadorDeDanoRecebido?: number;
  /** Multiplicador extra apenas contra dano sagrado. */
  readonly multiplicadorDeDanoRecebidoSagrado?: number;
  /** Restringe o modificador de dano recebido a estes tipos. */
  readonly filtroDeTipoRecebido?: readonly TipoDeDano[];
  /** Restringe o modificador de dano recebido a esta distância. */
  readonly filtroDeDistanciaRecebida?: Distancia;
  readonly positivo?: boolean;
  readonly origem?: Combatente;
}

/**
 * Efeito parametrizado que altera dano causado e/ou recebido.
 *
 * Centraliza Armadura Quebrada, Grito Intimidador, Julgamento Divino e a parte
 * de dano da Armadilha, evitando uma classe por variação.
 */
export class EfeitoModificadorDeDano extends EfeitoDeStatus {
  private readonly multiplicadorDeDanoCausado: number;
  private readonly multiplicadorDeDanoRecebido: number;
  private readonly multiplicadorDeDanoRecebidoSagrado: number;
  private readonly filtroDeTipoRecebido?: readonly TipoDeDano[];
  private readonly filtroDeDistanciaRecebida?: Distancia;

  public constructor(opcoes: OpcoesModificadorDeDano) {
    super({
      tipo: opcoes.tipo,
      nome: opcoes.nome,
      duracao: opcoes.duracao,
      positivo: opcoes.positivo ?? false,
      origem: opcoes.origem,
      empilhamento: Empilhamento.NENHUM,
    });
    this.multiplicadorDeDanoCausado = opcoes.multiplicadorDeDanoCausado ?? 1;
    this.multiplicadorDeDanoRecebido = opcoes.multiplicadorDeDanoRecebido ?? 1;
    this.multiplicadorDeDanoRecebidoSagrado =
      opcoes.multiplicadorDeDanoRecebidoSagrado ?? 1;
    this.filtroDeTipoRecebido = opcoes.filtroDeTipoRecebido;
    this.filtroDeDistanciaRecebida = opcoes.filtroDeDistanciaRecebida;
  }

  public override modificarDanoCausado(
    _portador: Personagem,
    dano: number,
    _tipo: TipoDeDano,
  ): number {
    return dano * this.multiplicadorDeDanoCausado;
  }

  public override modificarDanoRecebido(
    _portador: Personagem,
    dano: number,
    ataque: Ataque,
  ): number {
    if (
      this.filtroDeTipoRecebido !== undefined &&
      !this.filtroDeTipoRecebido.includes(ataque.tipo)
    ) {
      return dano;
    }
    if (
      this.filtroDeDistanciaRecebida !== undefined &&
      ataque.distancia !== this.filtroDeDistanciaRecebida
    ) {
      return dano;
    }

    let resultado = dano * this.multiplicadorDeDanoRecebido;
    if (ataque.tipo === TipoDeDano.SAGRADO) {
      resultado *= this.multiplicadorDeDanoRecebidoSagrado;
    }
    return resultado;
  }
}

/** Resultado de uma absorção de barreira simples. */
export interface ResultadoDeBarreira {
  readonly absorvido: number;
  readonly restante: number;
  readonly esgotou: boolean;
}

/**
 * Barreira simples: consome dano antes de chegar aos PV.
 *
 * A absorção acontece depois da defesa (mesmo ponto em que os efeitos de
 * redução são consultados), então a barreira protege apenas o dano que passou
 * pela mitigação natural.
 */
export class EfeitoDeBarreira extends EfeitoDeStatus {
  public readonly capacidadeTotal: number;
  private absorvidoTotal = 0;

  public constructor(
    tipo: TipoDeEfeito,
    nome: string,
    capacidade: number,
    duracao: number,
    origem?: Combatente,
  ) {
    super({
      tipo,
      nome,
      duracao,
      positivo: true,
      origem,
      empilhamento: Empilhamento.NENHUM,
    });
    this.capacidadeTotal = Math.max(1, capacidade);
  }

  public get absorvido(): number {
    return this.absorvidoTotal;
  }

  public get capacidadeRestante(): number {
    return Math.max(0, this.capacidadeTotal - this.absorvidoTotal);
  }

  public absorverDano(danoBruto: number): ResultadoDeBarreira {
    const absorvido = Math.min(
      Math.max(0, danoBruto),
      this.capacidadeRestante,
    );
    this.absorvidoTotal += absorvido;
    return {
      absorvido,
      restante: Math.max(0, danoBruto - absorvido),
      esgotou: this.capacidadeRestante <= 0,
    };
  }

  public override modificarDanoRecebido(
    portador: Personagem,
    dano: number,
    _ataque: Ataque,
  ): number {
    const resultado = this.absorverDano(dano);
    if (resultado.esgotou) {
      portador.removerEfeito(this.tipo);
    }
    return resultado.restante;
  }
}

/**
 * Marca/estado sem lógica própria, consultado por outras habilidades.
 * Imobilizado é o primeiro uso; o tipo fica parametrizado para reuso.
 */
export class EfeitoDeMarca extends EfeitoDeStatus {
  public constructor(
    tipo: TipoDeEfeito,
    nome: string,
    duracao: number,
    origem?: Combatente,
    positivo = false,
  ) {
    super({
      tipo,
      nome,
      duracao,
      positivo,
      origem,
      empilhamento: Empilhamento.NENHUM,
    });
  }
}

/**
 * Congelado: impede a ação e quebra ao receber fogo ou dano físico.
 *
 * O bônus de dano é aplicado no mesmo golpe que remove o efeito, por isso o
 * retorno já sai multiplicado.
 */
export class Congelado extends EfeitoDeControle {
  public constructor(duracao = 1, origem?: Combatente) {
    super({
      tipo: TipoDeEfeito.CONGELADO,
      nome: 'Congelado',
      duracao,
      origem,
      empilhamento: Empilhamento.RENOVAR_DURACAO,
    });
  }

  public override modificarDanoRecebido(
    portador: Personagem,
    dano: number,
    ataque: Ataque,
  ): number {
    if (ataque.tipo === TipoDeDano.FOGO || ataque.tipo === TipoDeDano.FISICO) {
      portador.removerEfeito(TipoDeEfeito.CONGELADO);
      return dano * (1 + CONFIG.controle.bonusDanoQuebraGelo);
    }
    return dano;
  }
}

/** Mira Afiada: o próximo Tiro Crítico força crítico e consome o efeito. */
export class MiraAfiada extends EfeitoDeStatus {
  public constructor(duracao: number, origem?: Combatente) {
    super({
      tipo: TipoDeEfeito.MIRA_AFIADA,
      nome: 'Mira Afiada',
      duracao,
      positivo: true,
      origem,
      empilhamento: Empilhamento.NENHUM,
    });
  }
}

/** Esquiva Aumentada: soma uma fração à esquiva do portador. */
export class EsquivaAumentada extends EfeitoDeStatus {
  private readonly bonus: number;

  public constructor(bonus: number, duracao: number, origem?: Combatente) {
    super({
      tipo: TipoDeEfeito.ESQUIVA_AUMENTADA,
      nome: 'Esquiva Aumentada',
      duracao,
      positivo: true,
      origem,
      empilhamento: Empilhamento.NENHUM,
    });
    this.bonus = Math.max(0, bonus);
  }

  public override modificarEsquiva(
    _portador: Personagem,
    esquiva: number,
  ): number {
    return esquiva + this.bonus;
  }
}

/** Provocado: o portador deve mirar no provocador enquanto ele estiver vivo. */
export class Provocado extends EfeitoDeStatus {
  public readonly provocador: Personagem;

  public constructor(
    provocador: Personagem,
    duracao: number,
    origem?: Combatente,
  ) {
    super({
      tipo: TipoDeEfeito.PROVOCADO,
      nome: 'Provocado',
      duracao,
      positivo: false,
      origem: origem ?? provocador,
      empilhamento: Empilhamento.NENHUM,
    });
    this.provocador = provocador;
  }
}

/** Imunidade a Debuffs: bloqueia a aplicação de novos efeitos negativos. */
export class ImunidadeADebuffs extends EfeitoDeStatus {
  public constructor(duracao = 1, origem?: Combatente) {
    super({
      tipo: TipoDeEfeito.IMUNIDADE_A_DEBUFFS,
      nome: 'Imunidade a Debuffs',
      duracao,
      positivo: true,
      origem,
      empilhamento: Empilhamento.NENHUM,
    });
  }
}

/** Imunidade a Controle: impede novo atordoamento/congelamento por 1 turno. */
export class ImunidadeAControle extends EfeitoDeStatus {
  public constructor(duracao = 1, origem?: Combatente) {
    super({
      tipo: TipoDeEfeito.IMUNIDADE_A_CONTROLE,
      nome: 'Imunidade a Controle',
      duracao,
      positivo: true,
      origem,
      empilhamento: Empilhamento.NENHUM,
    });
  }
}

/** Sede de Sangue: cura uma fração do dano causado enquanto durar. */
export class SedeDeSangue extends EfeitoDeStatus {
  public readonly fracaoDeCura: number;

  public constructor(
    fracaoDeCura: number,
    duracao: number,
    origem?: Combatente,
  ) {
    super({
      tipo: TipoDeEfeito.SEDE_DE_SANGUE,
      nome: 'Sede de Sangue',
      duracao,
      positivo: true,
      origem,
      empilhamento: Empilhamento.NENHUM,
    });
    this.fracaoDeCura = Math.max(0, fracaoDeCura);
  }
}
