import { CONFIG_ARENA } from './Config.js';
import { Personagem } from './Personagem.js';

/**
 * Subclasse Arqueiro: alta Aceleração (Haste) com sistema de Foco que garante
 * rajada de disparo múltiplo a cada 2 ataques ou por rolagem crítica.
 */
export class Arqueiro extends Personagem {
  private readonly _chanceCritico: number;
  private _contadorDisparos: number;

  constructor(id: string, nome: string) {
    const cfg = CONFIG_ARENA.classes.Arqueiro;
    super(id, nome, {
      vidaMaxima: cfg.vidaMaxima,
      ataque: cfg.ataque,
      defesa: cfg.defesa,
      aceleracao: cfg.aceleracao,
      escudo: cfg.escudo,
      ouro: CONFIG_ARENA.economia.ouroInicial,
    });
    this._chanceCritico = cfg.chanceCriticoBase;
    this._contadorDisparos = 0;
  }

  public get classe(): string {
    return 'Arqueiro';
  }

  public get chanceCritico(): number {
    return this._chanceCritico;
  }

  public get contadorDisparos(): number {
    return this._contadorDisparos;
  }

  /**
   * Sobrescrita: reutiliza `super.atacar(alvo)` e dispara uma rajada adicional
   * garantida a cada 2 ataques (Foco) ou quando a chance crítica escalada por Haste acerta.
   */
  public override atacar(alvo: Personagem): number {
    const danoPrincipal = super.atacar(alvo);
    this._contadorDisparos += 1;

    const chanceEfetiva = Math.min(0.75, this._chanceCritico + this.aceleracao * 0.005);
    const ativaRajada = this._contadorDisparos % 2 === 0 || Math.random() < chanceEfetiva;

    if (alvo.estaVivo() && ativaRajada) {
      const danoRajada = Math.max(
        1,
        Math.floor(this.calcularDano() * CONFIG_ARENA.classes.Arqueiro.fatorDanoRajada),
      );
      return danoPrincipal + alvo.receberDano(danoRajada, false);
    }

    return danoPrincipal;
  }

  public override limparStatusCombate(): void {
    super.limparStatusCombate();
    this._contadorDisparos = 0;
  }
}
