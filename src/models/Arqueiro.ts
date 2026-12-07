import { Personagem } from './Personagem.js';

/** Subclasse Arqueiro: alta aceleração (Haste) com chance de rajada/dano crítico ao atacar. */
export class Arqueiro extends Personagem {
  private _chanceCritico: number;

  constructor(id: string, nome: string) {
    super(id, nome, {
      vidaMaxima: 95,
      ataque: 16,
      defesa: 4,
      aceleracao: 25,
      escudo: 0,
      ouro: 5,
    });
    this._chanceCritico = 0.25;
  }

  public get classe(): string {
    return 'Arqueiro';
  }

  public get chanceCritico(): number {
    return this._chanceCritico;
  }

  /**
   * Sobrescrita: chance de crítico e bônus favorecido pela aceleração (haste).
   */
  public override atacar(alvo: Personagem): number {
    const danoPrincipal = super.atacar(alvo);
    const chanceEfetiva = Math.min(0.75, this._chanceCritico + this.aceleracao * 0.005);

    if (alvo.estaVivo() && Math.random() < chanceEfetiva) {
      const danoRajada = Math.max(1, Math.floor(this.calcularDano() * 0.5));
      return danoPrincipal + alvo.receberDano(danoRajada, false);
    }

    return danoPrincipal;
  }
}
