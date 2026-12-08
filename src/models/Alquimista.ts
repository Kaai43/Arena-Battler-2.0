import { JogadorDerrotadoError, MunicaoInsuficienteError } from '../errors/index.js';
import { CONFIG_ARENA } from './Config.js';
import { Personagem } from './Personagem.js';

export type TipoPocao = 'VENENO' | 'QUEIMADURA';

/** Subclasse Alquimista: utiliza munição limitada para lançar poções de Veneno ou Queimadura. */
export class Alquimista extends Personagem {
  private _municao: number;
  private _municaoMaxima: number;

  constructor(id: string, nome: string) {
    const cfg = CONFIG_ARENA.classes.Alquimista;
    super(id, nome, {
      vidaMaxima: cfg.vidaMaxima,
      ataque: cfg.ataque,
      defesa: cfg.defesa,
      aceleracao: cfg.aceleracao,
      escudo: cfg.escudo,
      ouro: CONFIG_ARENA.economia.ouroInicial,
    });
    this._municaoMaxima = cfg.municaoMaxima;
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
