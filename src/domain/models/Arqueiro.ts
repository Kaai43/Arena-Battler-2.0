import { BatalhaInvalidaError } from "../errors/index.js";
import { Personagem } from "./Personagem.js";

/**
 * Arqueiro ágil especializado em disparos de precisão com chance de dano crítico.
 */
export class Arqueiro extends Personagem {
  private static readonly _custoTiroCerteiro = 20;
  private readonly _chanceCritico: number;
  private readonly _geradorAleatorio: () => number;

  constructor(
    nome: string = "Arqueiro",
    id: string = "arqueiro",
    chanceCritico: number = 0.4,
    geradorAleatorio: () => number = Math.random
  ) {
    super({
      id,
      nome,
      vidaMaxima: 110,
      ataque: 26,
      defesa: 10,
      energia: 60,
    });

    if (!Number.isFinite(chanceCritico) || chanceCritico < 0 || chanceCritico > 1) {
      throw new BatalhaInvalidaError("A chance de crítico do Arqueiro deve estar entre 0 e 1.");
    }

    this._chanceCritico = chanceCritico;
    this._geradorAleatorio = geradorAleatorio;
  }

  override get classe(): string {
    return "Arqueiro";
  }

  override get descricao(): string {
    return "Atirador ágil e preciso com chance de acertar pontos vitais para dano crítico dobrado.";
  }

  override get nomeHabilidadeEspecial(): string {
    return "Tiro Certeiro";
  }

  override get custoHabilidadeEspecial(): number {
    return Arqueiro._custoTiroCerteiro;
  }

  get chanceCritico(): number {
    return this._chanceCritico;
  }

  /**
   * Tiro Certeiro: aplica multiplicador crítico (2x) conforme chance de crítico, ou 1.25x no disparo normal.
   */
  override usarHabilidadeEspecial(alvo: Personagem): number {
    this.validarAcao(alvo, false);
    this.consumirEnergia(Arqueiro._custoTiroCerteiro);

    const danoBase = Math.max(1, this._ataque - Math.floor(alvo.defesa * 0.4));
    const acertouCritico = this._geradorAleatorio() < this._chanceCritico;
    const multiplicador = acertouCritico ? 2 : 1.25;
    const danoFinal = Math.max(1, Math.round(danoBase * multiplicador));

    return alvo.receberDano(danoFinal);
  }
}
