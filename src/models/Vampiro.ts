import { CONFIG_ARENA } from './Config.js';
import { Personagem } from './Personagem.js';

/**
 * Subclasse Vampiro: sobrescreve `atacar()` usando `super.atacar(alvo)` para
 * converter parte do dano causado em cura (Roubo de Vida), convertendo o excesso
 * (overheal) em Escudo de Sangue até `_overhealMaximoEscudo`.
 */
export class Vampiro extends Personagem {
  private readonly _taxaRouboVida: number;
  private readonly _overhealMaximoEscudo: number;

  constructor(id: string, nome: string) {
    const cfg = CONFIG_ARENA.classes.Vampiro;
    super(id, nome, {
      vidaMaxima: cfg.vidaMaxima,
      ataque: cfg.ataque,
      defesa: cfg.defesa,
      aceleracao: cfg.aceleracao,
      escudo: cfg.escudo,
      ouro: CONFIG_ARENA.economia.ouroInicial,
    });
    this._taxaRouboVida = cfg.taxaRouboVida;
    this._overhealMaximoEscudo = cfg.overhealMaximoEscudo;
  }

  public get classe(): string {
    return 'Vampiro';
  }

  public get taxaRouboVida(): number {
    return this._taxaRouboVida;
  }

  public get overhealMaximoEscudo(): number {
    return this._overhealMaximoEscudo;
  }

  /**
   * Sobrescrita: chama `super.atacar(alvo)` e drena vida proporcional ao dano.
   * Qualquer excedente acima de `_vidaMaxima` vira Escudo de Sangue limitado por `_overhealMaximoEscudo`.
   */
  public override atacar(alvo: Personagem): number {
    const danoCausado = super.atacar(alvo);
    const curaTotal = Math.floor(danoCausado * this._taxaRouboVida);
    if (curaTotal > 0) {
      const faltaVida = this.vidaMaxima - this.vida;
      this.curar(curaTotal);
      const excesso = curaTotal - faltaVida;
      if (excesso > 0 && this.escudo < this._overhealMaximoEscudo) {
        const escudoExtra = Math.min(excesso, this._overhealMaximoEscudo - this.escudo);
        this.adicionarEscudo(escudoExtra);
      }
    }
    return danoCausado;
  }
}
