/**
 * Efeitos de status.
 *
 * EfeitoDeStatus é a classe abstrata base. Os efeitos genéricos (queimadura,
 * sangramento, bênção etc.) ficam neste arquivo. Efeitos estritamente ligados a
 * uma classe podem ficar no arquivo da classe, reutilizando esta base.
 */

import type { ContextoDeCombate } from './ContextoDeCombate';
import type { Personagem } from './Personagem';
import type { Ataque, Combatente } from './Tipos';
import {
  Atributo,
  Empilhamento,
  TipoDeDano,
  TipoDeEfeito,
} from './Tipos';

/** Opções aceitas por qualquer efeito concreto. */
export interface OpcoesEfeito {
  readonly tipo: TipoDeEfeito;
  readonly nome: string;
  readonly duracao: number;
  readonly positivo?: boolean;
  readonly origem?: Combatente;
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

  public get duracao(): number {
    return this.duracaoRestante;
  }

  public get ativo(): boolean {
    return this.duracaoRestante > 0;
  }

  public reduzirDuracao(quantidade = 1): void {
    this.duracaoRestante = Math.max(0, this.duracaoRestante - quantidade);
  }

  public renovarDuracao(duracao: number): void {
    this.duracaoRestante = Math.max(this.duracaoRestante, Math.floor(duracao));
  }

  /** Soma duração e delega o acúmulo de potência para a subclasse. */
  public acumular(outro: EfeitoDeStatus): void {
    this.duracaoRestante += outro.duracao;
    this.aoAcumular(outro);
  }

  // --- Ganchos ------------------------------------------------------------

  public aoAplicar(_portador: Personagem): void {
    // Gancho opcional.
  }

  /** Executado no fim do turno do portador. */
  public aoTodoTurno(_portador: Combatente, _contexto: ContextoDeCombate): void {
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
abstract class DanoPorTurno extends EfeitoDeStatus {
  protected potencia: number;

  protected constructor(
    opcoes: OpcoesEfeito,
    potencia: number,
  ) {
    super(opcoes);
    this.potencia = Math.max(1, potencia);
  }

  public get danoPorTurno(): number {
    return this.potencia;
  }

  public override aoTodoTurno(
    portador: Combatente,
    _contexto: ContextoDeCombate,
  ): void {
    portador.sofrerDanoDireto(this.potencia, this.tipoDeDano(), this.origem);
  }

  protected abstract tipoDeDano(): TipoDeDano;

  protected override aoAcumular(outro: EfeitoDeStatus): void {
    if (outro instanceof DanoPorTurno) {
      this.potencia += outro.potencia;
    }
  }
}

/** Queimadura: dano de fogo por turno. */
export class Queimadura extends DanoPorTurno {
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

/** Atordoado: o portador perde o turno. */
export class Atordoado extends EfeitoDeStatus {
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

  public override aoTodoTurno(portador: Combatente, _contexto: ContextoDeCombate): void {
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
