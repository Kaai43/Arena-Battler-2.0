import { EnergiaInsuficienteError, JogadorDerrotadoError } from '../errors/index.js';
import { Personagem } from './Personagem.js';

export type TipoPocao = 'VENENO' | 'QUEIMADURA';

/** Subclasse Alquimista: utiliza munição limitada para lançar poções de Veneno ou Queimadura. */
export class Alquimista extends Personagem {
  private _municao: number;

  constructor(id: string, nome: string) {
    super(id, nome, {
      vidaMaxima: 100,
      ataque: 12,
      defesa: 5,
      aceleracao: 16,
      escudo: 4,
      ouro: 5,
    });
    this._municao = 4;
  }

  public get classe(): string {
    return 'Alquimista';
  }

  public get municao(): number {
    return this._municao;
  }

  /**
   * Esqueleto de uso de poção com munição limitada (Veneno ou Queimadura).
   */
  public lancarPocao(alvo: Personagem, tipo: TipoPocao): number {
    if (!this.estaVivo()) {
      throw new JogadorDerrotadoError(`${this.nome} está derrotado e não pode lançar poções.`);
    }
    if (this._municao <= 0) {
      throw new EnergiaInsuficienteError(`${this.nome} não possui mais munição de poções.`);
    }

    this._municao -= 1;
    const ignorarDefesa = tipo === 'VENENO';
    const dano = tipo === 'VENENO' ? 10 : 14;
    return alvo.receberDano(dano, ignorarDefesa);
  }
}
