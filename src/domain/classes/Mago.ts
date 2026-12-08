import { Personagem } from "../base/Personagem.js";

/**
 * Conjurador ofensivo de baixa vitalidade focado em dano mágico e gestão de energia.
 *
 * - **Responsabilidade:** Causar alto dano mágico e sustentar seu próprio fluxo de mana em combate.
 * - **Conceito de POO aplicado:** Herança (`extends`), Reutilização (`super.atacar`) e Sobrescrita (`override`).
 * - **Comportamento exclusivo:** Regenera +5 de energia no ataque básico e a *Bola de Fogo* ignora 100% da defesa física.
 */
export class Mago extends Personagem {
  private static readonly _custoBolaDeFogo = 25;
  private static readonly _regeneracaoFoco = 5;

  constructor(nome: string = "Mago", id: string = "mago") {
    super({
      id,
      nome,
      vidaMaxima: 90,
      ataque: 30,
      defesa: 6,
      energia: 100,
    });
  }

  override get classe(): string {
    return "Mago";
  }

  override get descricao(): string {
    return "Conjurador frágil de alto impacto mágico; ataques básicos canalizam energia arcana extra.";
  }

  override get nomeHabilidadeEspecial(): string {
    return "Bola de Fogo";
  }

  override get custoHabilidadeEspecial(): number {
    return Mago._custoBolaDeFogo;
  }

  /**
   * Reutiliza o ataque básico via `super` e canaliza +5 de energia arcana ao final do golpe.
   */
  override atacar(alvo: Personagem): number {
    const danoCausado = super.atacar(alvo);
    this._energia += Mago._regeneracaoFoco;
    return danoCausado;
  }

  /**
   * Lança *Bola de Fogo* causando 1.6x do ataque como dano mágico que ignora defesa física.
   */
  override usarHabilidadeEspecial(alvo: Personagem): number {
    this.validarAcao(alvo, false);
    this.consumirEnergia(Mago._custoBolaDeFogo);

    const danoMagico = Math.round(this._ataque * 1.6);
    return alvo.receberDano(danoMagico);
  }
}
