import { Personagem } from "./Personagem.js";

/**
 * Mago arcano com baixa vitalidade e alto poder mágico baseado em energia.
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
   * Canaliza foco arcano ao realizar um ataque básico, recuperando energia.
   */
  override atacar(alvo: Personagem): number {
    const danoCausado = super.atacar(alvo);
    this._energia += Mago._regeneracaoFoco;
    return danoCausado;
  }

  /**
   * Bola de Fogo: dano mágico elevado que ignora completamente a defesa física do alvo.
   */
  override usarHabilidadeEspecial(alvo: Personagem): number {
    this.validarAcao(alvo, false);
    this.consumirEnergia(Mago._custoBolaDeFogo);

    const danoMagico = Math.round(this._ataque * 1.6);
    return alvo.receberDano(danoMagico);
  }
}
