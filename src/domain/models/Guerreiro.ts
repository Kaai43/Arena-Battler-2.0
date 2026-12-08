import { Personagem } from "./Personagem.js";

/**
 * Guerreiro focado em força bruta e resistência física.
 */
export class Guerreiro extends Personagem {
  private static readonly _custoGolpePesado = 15;

  constructor(nome: string = "Guerreiro", id: string = "guerreiro") {
    super({
      id,
      nome,
      vidaMaxima: 150,
      ataque: 24,
      defesa: 16,
      energia: 40,
    });
  }

  override get classe(): string {
    return "Guerreiro";
  }

  override get descricao(): string {
    return "Combatente de linha de frente com alta resistência e golpes brutais que rompem armaduras.";
  }

  override get nomeHabilidadeEspecial(): string {
    return "Golpe Pesado";
  }

  override get custoHabilidadeEspecial(): number {
    return Guerreiro._custoGolpePesado;
  }

  /**
   * Golpe Pesado: causa dano ampliado ignorando 70% da defesa do alvo.
   */
  override usarHabilidadeEspecial(alvo: Personagem): number {
    this.validarAcao(alvo, false);
    this.consumirEnergia(Guerreiro._custoGolpePesado);

    const dano = Math.max(
      1,
      Math.round(this._ataque * 1.5) - Math.floor(alvo.defesa * 0.3)
    );
    return alvo.receberDano(dano);
  }
}
