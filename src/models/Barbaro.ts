import { Personagem } from './Personagem.js';

/** Subclasse Bárbaro: ganha bônus de dano (Fúria) proporcional à vida perdida. */
export class Barbaro extends Personagem {
  private _multiplicadorFuria: number;

  constructor(id: string, nome: string) {
    super(id, nome, {
      vidaMaxima: 120,
      ataque: 18,
      defesa: 5,
      aceleracao: 10,
      escudo: 0,
      ouro: 5,
    });
    this._multiplicadorFuria = 0.5;
  }

  public get classe(): string {
    return 'Bárbaro';
  }

  public get multiplicadorFuria(): number {
    return this._multiplicadorFuria;
  }

  /**
   * Sobrescrita (Fúria): quanto menor a vida atual, maior o dano causado.
   */
  public override calcularDano(): number {
    const danoBase = super.calcularDano();
    const percentualPerdido = 1 - this.vida / this.vidaMaxima;
    const bonusFuria = Math.floor(danoBase * percentualPerdido * this._multiplicadorFuria);
    return danoBase + bonusFuria;
  }
}
