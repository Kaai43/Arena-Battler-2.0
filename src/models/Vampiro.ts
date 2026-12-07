import { Personagem } from './Personagem.js';

/** Subclasse Vampiro: recupera parte do dano causado em ataques (Roubo de Vida). */
export class Vampiro extends Personagem {
  private _taxaRouboVida: number;

  constructor(id: string, nome: string) {
    super(id, nome, {
      vidaMaxima: 105,
      ataque: 15,
      defesa: 5,
      aceleracao: 15,
      escudo: 0,
      ouro: 5,
    });
    this._taxaRouboVida = 0.35;
  }

  public get classe(): string {
    return 'Vampiro';
  }

  public get taxaRouboVida(): number {
    return this._taxaRouboVida;
  }

  /**
   * Sobrescrita: usa super.atacar(alvo) e converte parte do dano causado em cura.
   */
  public override atacar(alvo: Personagem): number {
    const danoCausado = super.atacar(alvo);
    const cura = Math.floor(danoCausado * this._taxaRouboVida);
    if (cura > 0) {
      this.curar(cura);
    }
    return danoCausado;
  }
}
