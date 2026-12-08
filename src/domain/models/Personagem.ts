import {
  BatalhaInvalidaError,
  EnergiaInsuficienteError,
  JogadorDerrotadoError,
} from "../errors/index.js";

export interface AtributosIniciais {
  id: string;
  nome: string;
  vidaMaxima: number;
  ataque: number;
  defesa: number;
  energia: number;
}

/**
 * Classe base abstrata para todos os personagens do RPG Arena de Batalha 2.0.
 */
export abstract class Personagem {
  private readonly _id: string;
  private readonly _nome: string;
  protected _vida: number;
  protected readonly _vidaMaxima: number;
  protected _ataque: number;
  protected _defesa: number;
  protected _energia: number;

  constructor(atributos: AtributosIniciais) {
    if (!atributos.id.trim()) {
      throw new BatalhaInvalidaError("O identificador do personagem não pode ser vazio.");
    }
    if (!atributos.nome.trim()) {
      throw new BatalhaInvalidaError("O nome do personagem não pode ser vazio.");
    }
    if (!Number.isFinite(atributos.vidaMaxima) || atributos.vidaMaxima <= 0) {
      throw new BatalhaInvalidaError("A vida máxima do personagem deve ser maior que zero.");
    }
    if (!Number.isFinite(atributos.ataque) || atributos.ataque < 0) {
      throw new BatalhaInvalidaError("O ataque do personagem não pode ser negativo.");
    }
    if (!Number.isFinite(atributos.defesa) || atributos.defesa < 0) {
      throw new BatalhaInvalidaError("A defesa do personagem não pode ser negativa.");
    }
    if (!Number.isFinite(atributos.energia) || atributos.energia < 0) {
      throw new BatalhaInvalidaError("A energia do personagem não pode ser negativa.");
    }

    this._id = atributos.id.trim();
    this._nome = atributos.nome.trim();
    this._vidaMaxima = Math.round(atributos.vidaMaxima);
    this._vida = this._vidaMaxima;
    this._ataque = Math.round(atributos.ataque);
    this._defesa = Math.round(atributos.defesa);
    this._energia = Math.round(atributos.energia);
  }

  get id(): string {
    return this._id;
  }

  get nome(): string {
    return this._nome;
  }

  get vida(): number {
    return this._vida;
  }

  get vidaMaxima(): number {
    return this._vidaMaxima;
  }

  get ataque(): number {
    return this._ataque;
  }

  get defesa(): number {
    return this._defesa;
  }

  get energia(): number {
    return this._energia;
  }

  abstract get classe(): string;
  abstract get descricao(): string;
  abstract get nomeHabilidadeEspecial(): string;
  abstract get custoHabilidadeEspecial(): number;

  estaVivo(): boolean {
    return this._vida > 0;
  }

  receberDano(dano: number): number {
    if (!Number.isFinite(dano) || dano < 0) {
      throw new BatalhaInvalidaError("O dano recebido não pode ser negativo ou inválido.");
    }

    const danoAplicado = Math.max(0, Math.round(dano));
    const vidaAnterior = this._vida;
    this._vida = Math.max(0, this._vida - danoAplicado);
    return vidaAnterior - this._vida;
  }

  receberCura(quantidade: number): number {
    if (!Number.isFinite(quantidade) || quantidade < 0) {
      throw new BatalhaInvalidaError("A cura recebida não pode ser negativa ou inválida.");
    }
    if (!this.estaVivo()) {
      throw new JogadorDerrotadoError(
        `${this._nome} já foi derrotado e não pode receber cura.`
      );
    }

    const vidaAnterior = this._vida;
    this._vida = Math.min(this._vidaMaxima, this._vida + Math.round(quantidade));
    return this._vida - vidaAnterior;
  }

  protected validarAcao(alvo: Personagem, permitirAutoAlvo: boolean): void {
    if (!this.estaVivo()) {
      throw new JogadorDerrotadoError(
        `${this._nome} já foi derrotado e não pode agir.`
      );
    }
    if (!alvo.estaVivo()) {
      throw new JogadorDerrotadoError(
        `${alvo.nome} já foi derrotado e não pode ser alvo desta ação.`
      );
    }
    if (!permitirAutoAlvo && alvo === this) {
      throw new BatalhaInvalidaError(
        `${this._nome} não pode atacar a si mesmo.`
      );
    }
  }

  protected consumirEnergia(custo: number): void {
    if (!Number.isFinite(custo) || custo < 0) {
      throw new BatalhaInvalidaError("O custo de energia da habilidade é inválido.");
    }
    if (this._energia < custo) {
      throw new EnergiaInsuficienteError(
        `${this._nome} não possui energia suficiente (${this._energia}/${custo}) para usar ${this.nomeHabilidadeEspecial}.`
      );
    }
    this._energia -= custo;
  }

  atacar(alvo: Personagem): number {
    this.validarAcao(alvo, false);
    const danoCalculado = Math.max(1, this._ataque - Math.floor(alvo.defesa * 0.5));
    return alvo.receberDano(danoCalculado);
  }

  abstract usarHabilidadeEspecial(alvo: Personagem): number;
}
