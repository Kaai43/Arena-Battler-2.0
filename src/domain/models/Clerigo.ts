import { Personagem } from "./Personagem.js";

/**
 * Clérigo de suporte focado em restauração de vida.
 */
export class Clerigo extends Personagem {
  private static readonly _custoCuraSagrada = 20;
  private static readonly _valorCuraSagrada = 35;

  constructor(nome: string = "Clérigo", id: string = "clerigo") {
    super({
      id,
      nome,
      vidaMaxima: 120,
      ataque: 14,
      defesa: 12,
      energia: 90,
    });
  }

  override get classe(): string {
    return "Clérigo";
  }

  override get descricao(): string {
    return "Sacerdote de suporte capaz de restaurar a própria vitalidade ou a de um aliado em combate.";
  }

  override get nomeHabilidadeEspecial(): string {
    return "Cura Sagrada";
  }

  override get custoHabilidadeEspecial(): number {
    return Clerigo._custoCuraSagrada;
  }

  /**
   * Cura Sagrada: restaura vida do alvo (própria ou de um aliado), respeitando a vida máxima.
   */
  override usarHabilidadeEspecial(alvo: Personagem): number {
    this.validarAcao(alvo, true);
    this.consumirEnergia(Clerigo._custoCuraSagrada);

    return alvo.receberCura(Clerigo._valorCuraSagrada);
  }
}
