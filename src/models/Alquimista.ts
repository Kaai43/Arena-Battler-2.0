import { JogadorDerrotadoError, MunicaoInsuficienteError } from '../errors/index.js';
import { Personagem } from './Personagem.js';

export type TipoPocao = 'VENENO' | 'QUEIMADURA';

/** Subclasse Alquimista: utiliza munição limitada para lançar poções de Veneno ou Queimadura. */
export class Alquimista extends Personagem {
  private _municao: number;
  private _municaoMaxima: number;

  constructor(id: string, nome: string) {
    super(id, nome, {
      vidaMaxima: 100,
      ataque: 12,
      defesa: 5,
      aceleracao: 16,
      escudo: 4,
      ouro: 5,
    });
    this._municaoMaxima = 4;
    this._municao = this._municaoMaxima;
  }

  public get classe(): string {
    return 'Alquimista';
  }

  public get municao(): number {
    return this._municao;
  }

  public get municaoMaxima(): number {
    return this._municaoMaxima;
  }

  public recarregarMunicao(extra = 0): void {
    this._municao = this._municaoMaxima + Math.max(0, Math.floor(extra));
  }

  /**
   * Usa uma poção consumindo 1 de munição (lança `MunicaoInsuficienteError` se zerada)
   * e aplicando Veneno ou Queimadura no alvo.
   */
  public lancarPocao(alvo: Personagem, tipo: TipoPocao): number {
    if (!this.estaVivo()) {
      throw new JogadorDerrotadoError(this.nome);
    }
    if (this._municao <= 0) {
      throw new MunicaoInsuficienteError(1, this._municao);
    }

    this._municao -= 1;
    if (tipo === 'VENENO') {
      alvo.aplicarVeneno(4);
      return alvo.receberDanoVeneno(8);
    }
    alvo.aplicarQueimadura(4);
    return alvo.receberDano(12, false);
  }
}
