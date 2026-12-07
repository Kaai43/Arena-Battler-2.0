import { JogadorDerrotadoError, OuroInsuficienteError } from '../errors/index.js';
import { Carta } from './Carta.js';

export interface AtributosIniciais {
  readonly vidaMaxima: number;
  readonly ataque: number;
  readonly defesa: number;
  readonly aceleracao: number;
  readonly escudo?: number;
  readonly ouro?: number;
}

export interface SnapshotPersonagem {
  readonly id: string;
  readonly nome: string;
  readonly classe: string;
  readonly vidaMaxima: number;
  readonly ataque: number;
  readonly defesa: number;
  readonly aceleracao: number;
  readonly escudo: number;
  readonly ouro: number;
  readonly cartasIds: string[];
}

/**
 * Classe base abstrata de todos os personagens jogáveis e Fantasmas.
 * Centraliza atributos encapsulados (`_vida`, `_ataque`, `_defesa`, `_aceleracao`,
 * `_escudo`, `_ouro`, `_cartas`) e o ciclo básico de combate (polimorfismo).
 */
export abstract class Personagem {
  private readonly _id: string;
  private _nome: string;
  private _vida: number;
  private _vidaMaxima: number;
  private _ataque: number;
  private _defesa: number;
  private _aceleracao: number;
  private _escudo: number;
  private _ouro: number;
  private _cartas: Carta[];

  protected constructor(id: string, nome: string, atributos: AtributosIniciais) {
    const idLimpo = id.trim();
    const nomeLimpo = nome.trim();

    if (!idLimpo) {
      throw new Error('O identificador do personagem não pode ser vazio.');
    }
    if (!nomeLimpo) {
      throw new Error('O nome do personagem não pode ser vazio.');
    }

    this._id = idLimpo;
    this._nome = nomeLimpo;
    this._vidaMaxima = Math.max(1, Math.floor(atributos.vidaMaxima));
    this._vida = this._vidaMaxima;
    this._ataque = Math.max(0, Math.floor(atributos.ataque));
    this._defesa = Math.max(0, Math.floor(atributos.defesa));
    this._aceleracao = Math.max(0, Math.floor(atributos.aceleracao));
    this._escudo = Math.max(0, Math.floor(atributos.escudo ?? 0));
    this._ouro = Math.max(0, Math.floor(atributos.ouro ?? 5));
    this._cartas = [];
  }

  public abstract get classe(): string;

  public get id(): string {
    return this._id;
  }

  public get nome(): string {
    return this._nome;
  }

  public set nome(valor: string) {
    const limpo = valor.trim();
    if (!limpo) {
      throw new Error('O nome do personagem não pode ser vazio.');
    }
    this._nome = limpo;
  }

  public get vida(): number {
    return this._vida;
  }

  public get vidaMaxima(): number {
    return this._vidaMaxima;
  }

  public get ataque(): number {
    return this._ataque;
  }

  public get defesa(): number {
    return this._defesa;
  }

  public get aceleracao(): number {
    return this._aceleracao;
  }

  public get escudo(): number {
    return this._escudo;
  }

  public get ouro(): number {
    return this._ouro;
  }

  public get cartas(): readonly Carta[] {
    return [...this._cartas];
  }

  /** Retorna `true` enquanto o personagem possuir vida maior que zero. */
  public estaVivo(): boolean {
    return this._vida > 0;
  }

  // -------------------------------------------------------------------------
  // Economia (Ouro)
  // -------------------------------------------------------------------------

  /** Adiciona ouro ao saldo do personagem (ignora valores negativos ou inválidos). */
  public ganharOuro(valor: number): void {
    if (!Number.isFinite(valor) || valor <= 0) {
      return;
    }
    this._ouro += Math.floor(valor);
  }

  /** Desconta ouro do saldo ou lança `OuroInsuficienteError` se não houver saldo suficiente. */
  public gastarOuro(valor: number): void {
    if (!Number.isFinite(valor) || valor < 0) {
      throw new OuroInsuficienteError('Valor de ouro inválido para gasto.');
    }
    const custo = Math.floor(valor);
    if (this._ouro < custo) {
      throw new OuroInsuficienteError(
        `${this._nome} possui ${this._ouro} de ouro, mas precisa de ${custo}.`,
      );
    }
    this._ouro -= custo;
  }

  // -------------------------------------------------------------------------
  // Cartas e modificadores de atributos
  // -------------------------------------------------------------------------

  /** Vincula uma carta ao personagem e aplica imediatamente seus bônus de atributos. */
  public adicionarCarta(carta: Carta): void {
    this._cartas.push(carta);
    this.aplicarBonusDeCarta(carta);
  }

  /** Aplica os bônus numéricos de uma carta (vida, ataque, defesa, aceleração, escudo e ouro). */
  protected aplicarBonusDeCarta(carta: Carta): void {
    const { vida, ataque, defesa, aceleracao, escudo, ouro } = carta.bonus;

    if (vida && vida > 0) {
      this._vidaMaxima += vida;
      this._vida = Math.min(this._vidaMaxima, this._vida + vida);
    }
    if (ataque && ataque > 0) {
      this._ataque += ataque;
    }
    if (defesa && defesa > 0) {
      this._defesa += defesa;
    }
    if (aceleracao && aceleracao > 0) {
      this._aceleracao += aceleracao;
    }
    if (escudo && escudo > 0) {
      this._escudo += escudo;
    }
    if (ouro && ouro > 0) {
      this.ganharOuro(ouro);
    }
  }

  /** Soma escudo temporário que absorve dano antes da vida. */
  public adicionarEscudo(valor: number): void {
    if (!Number.isFinite(valor) || valor <= 0) {
      return;
    }
    this._escudo += Math.floor(valor);
  }

  /** Expande a vida máxima e soma o mesmo valor à vida atual. */
  protected aumentarVidaMaxima(valor: number): void {
    if (!Number.isFinite(valor) || valor <= 0) {
      return;
    }
    const incremento = Math.floor(valor);
    this._vidaMaxima += incremento;
    this._vida = Math.min(this._vidaMaxima, this._vida + incremento);
  }

  /** Restaura a vida atual para o valor máximo (usado ao final do Modo Duelo). */
  public restaurarVidaTotal(): void {
    this._vida = this._vidaMaxima;
  }

  // -------------------------------------------------------------------------
  // Combate (esqueleto base passível de sobrescrita)
  // -------------------------------------------------------------------------

  /** Calcula o dano base do ataque; subclasses podem sobrescrever (ex.: Fúria do Bárbaro). */
  public calcularDano(): number {
    return Math.max(1, this._ataque);
  }

  /** Executa um ataque contra `alvo`; lança `JogadorDerrotadoError` se algum combatente estiver sem vida. */
  public atacar(alvo: Personagem): number {
    if (!this.estaVivo()) {
      throw new JogadorDerrotadoError(
        `${this._nome} está derrotado e não pode atacar.`,
      );
    }
    if (!alvo.estaVivo()) {
      throw new JogadorDerrotadoError(
        `${alvo.nome} já foi derrotado e não pode receber ataques.`,
      );
    }

    const danoBruto = this.calcularDano();
    return alvo.receberDano(danoBruto, false);
  }

  /** Aplica dano respeitando defesa (exceto se `ignorarDefesa = true`) e escudo antes da vida. */
  public receberDano(valor: number, ignorarDefesa = false): number {
    if (!this.estaVivo() || valor <= 0) {
      return 0;
    }

    const danoAposDefesa = ignorarDefesa
      ? Math.max(0, Math.floor(valor))
      : Math.max(1, Math.floor(valor) - this._defesa);

    let danoRestante = danoAposDefesa;

    if (this._escudo > 0) {
      const absorvido = Math.min(this._escudo, danoRestante);
      this._escudo -= absorvido;
      danoRestante -= absorvido;
    }

    const vidaAntes = this._vida;
    this._vida = Math.max(0, this._vida - danoRestante);
    return vidaAntes - this._vida;
  }

  /** Recupera vida sem ultrapassar `_vidaMaxima` e retorna o total efetivamente curado. */
  public curar(valor: number): number {
    if (!this.estaVivo() || !Number.isFinite(valor) || valor <= 0) {
      return 0;
    }

    const vidaAntes = this._vida;
    this._vida = Math.min(this._vidaMaxima, this._vida + Math.floor(valor));
    return this._vida - vidaAntes;
  }

  /** Serializa o estado atual do personagem em snapshot JSON (usado na Arena de Fantasmas). */
  public toSnapshot(): SnapshotPersonagem {
    return {
      id: this._id,
      nome: this._nome,
      classe: this.classe,
      vidaMaxima: this._vidaMaxima,
      ataque: this._ataque,
      defesa: this._defesa,
      aceleracao: this._aceleracao,
      escudo: this._escudo,
      ouro: this._ouro,
      cartasIds: this._cartas.map((carta) => carta.id),
    };
  }
}
