import { Personagem } from "../base/Personagem.js";
import { BatalhaInvalidaError } from "../errors/index.js";

/**
 * Atirador ágil especializado em precisão e disparos com chance de dano crítico.
 *
 * - **Responsabilidade:** Realizar ataques à distância com potencial de dano crítico multiplicado.
 * - **Conceito de POO aplicado:** Encapsulamento (`_chanceCritico`, `_geradorAleatorio`), Herança e Polimorfismo (`override`).
 * - **Comportamento exclusivo:** O *Tiro Certeiro* sorteia crítico (2x de dano) conforme `_chanceCritico` ou 1.25x em acerto comum.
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
   * Dispara *Tiro Certeiro*, aplicando multiplicador 2x em acerto crítico ou 1.25x no disparo padrão.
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
