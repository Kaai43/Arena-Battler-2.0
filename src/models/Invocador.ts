import { Personagem } from './Personagem.js';

export class Invocador extends Personagem {
  private _criaturas: string[];

  constructor(id: string, nome: string) {
    super(id, nome, {
      vidaMaxima: 95,
      ataque: 11,
      defesa: 4,
      aceleracao: 14,
      escudo: 5,
      ouro: 10,
    });
    this._criaturas = ['Familiar Arcano'];
  }

  public get classe(): string {
    return 'Invocador';
  }

  public get criaturas(): readonly string[] {
    return [...this._criaturas];
  }

  public invocarCriatura(nomeCriatura: string): void {
    const nomeLimpo = nomeCriatura.trim();
    if (nomeLimpo) {
      this._criaturas.push(nomeLimpo);
    }
  }

  /**
   * Sobrescrita: dano escala com a quantidade de criaturas auxiliares ativas.
   */
  public override calcularDano(): number {
    const danoBase = super.calcularDano();
    const bonusCriaturas = this._criaturas.length * 4;
    return danoBase + bonusCriaturas;
  }
}
