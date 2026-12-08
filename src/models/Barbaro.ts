import { CONFIG_ARENA } from './Config.js';
import { Personagem } from './Personagem.js';

/**
 * Subclasse Bárbaro: acumula `_furia` ao receber dano e sobrescreve `calcularDano()`
 * combinando a fúria acumulada com o percentual de vida perdida (Fúria / Alto Risco).
 */
export class Barbaro extends Personagem {
  private readonly _multiplicadorFuria: number;
  private _furiaAcumulada: number;

  constructor(id: string, nome: string) {
    const cfg = CONFIG_ARENA.classes.Barbaro;
    super(id, nome, {
      vidaMaxima: cfg.vidaMaxima,
      ataque: cfg.ataque,
      defesa: cfg.defesa,
      aceleracao: cfg.aceleracao,
      escudo: cfg.escudo,
      ouro: CONFIG_ARENA.economia.ouroInicial,
    });
    this._multiplicadorFuria = cfg.multiplicadorFuria;
    this._furiaAcumulada = 0;
  }

  public get classe(): string {
    return 'Bárbaro';
  }

  public get multiplicadorFuria(): number {
    return this._multiplicadorFuria;
  }

  public get furiaAcumulada(): number {
    return this._furiaAcumulada;
  }

  /**
   * Sobrescrita: ao sofrer dano efetivo, acumula Fúria (`_furiaAcumulada` + `_furia`),
   * elevando o poder de contra-ataque.
   */
  public override receberDano(valor: number, ignorarDefesa = false): number {
    const danoEfetivo = super.receberDano(valor, ignorarDefesa);
    if (danoEfetivo > 0 && this.estaVivo()) {
      const ganho = Math.max(
        CONFIG_ARENA.classes.Barbaro.furiaPorDanoRecebido,
        Math.floor(danoEfetivo / 5),
      );
      this._furiaAcumulada += ganho;
      this.adicionarFuria(ganho);
    }
    return danoEfetivo;
  }

  /**
   * Sobrescrita (Fúria): quanto menor a vida atual e maior a fúria acumulada, maior o dano.
   */
  public override calcularDano(): number {
    const danoBase = super.calcularDano();
    const percentualPerdido = 1 - this.vida / this.vidaMaxima;
    const bonusVidaPerdida = Math.floor(danoBase * percentualPerdido * this._multiplicadorFuria);
    return danoBase + bonusVidaPerdida;
  }

  public override limparStatusCombate(): void {
    super.limparStatusCombate();
    this._furiaAcumulada = 0;
  }
}
