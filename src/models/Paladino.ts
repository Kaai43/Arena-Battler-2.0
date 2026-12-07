import { Personagem } from './Personagem.js';

/** Subclasse Paladino: reduz dano recebido e converte ouro em escudo ou vida máxima. */
export class Paladino extends Personagem {
  private _reducaoDanoPercentual: number;

  constructor(id: string, nome: string) {
    super(id, nome, {
      vidaMaxima: 130,
      ataque: 13,
      defesa: 9,
      aceleracao: 8,
      escudo: 10,
      ouro: 5,
    });
    this._reducaoDanoPercentual = 0.15;
  }

  public get classe(): string {
    return 'Paladino';
  }

  public get reducaoDanoPercentual(): number {
    return this._reducaoDanoPercentual;
  }

  /**
   * Sobrescrita: reduz parte do dano recebido antes da defesa/escudo.
   */
  public override receberDano(valor: number, ignorarDefesa = false): number {
    const valorReduzido = Math.max(1, Math.floor(valor * (1 - this._reducaoDanoPercentual)));
    return super.receberDano(valorReduzido, ignorarDefesa);
  }

  /**
   * Esqueleto da mecânica exclusiva: converte ouro em escudo.
   */
  public converterOuroEmEscudo(custoOuro: number): number {
    this.gastarOuro(custoOuro);
    const escudoGanho = custoOuro * 2;
    this.adicionarEscudo(escudoGanho);
    return escudoGanho;
  }

  /**
   * Esqueleto da mecânica exclusiva: converte ouro em vida máxima.
   */
  public converterOuroEmVidaMaxima(custoOuro: number): number {
    this.gastarOuro(custoOuro);
    const vidaGanha = custoOuro * 3;
    this.aumentarVidaMaxima(vidaGanha);
    return vidaGanha;
  }
}
