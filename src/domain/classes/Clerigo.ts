import { Personagem, TipoHabilidadeEspecial } from "../base/Personagem.js";

/**
 * Sacerdote de suporte focado em restauração de vitalidade própria ou aliada.
 *
 * - **Responsabilidade:** Manter combatentes vivos por meio de cura direta em turno.
 * - **Conceito de POO aplicado:** Herança (`extends Personagem`) e Polimorfismo (`override`).
 * - **Comportamento exclusivo:** A *Cura Sagrada* permite autoalvo ou aliado vivo, restaurando 35 de vida respeitando `_vidaMaxima`.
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

  override get tipoHabilidadeEspecial(): TipoHabilidadeEspecial {
    return "DEFENSIVA_CURA";
  }

  /**
   * Conjura *Cura Sagrada* no alvo (próprio ou aliado), limitada a `_vidaMaxima`.
   */
  override usarHabilidadeEspecial(alvo: Personagem): number {
    this.validarAcao(alvo, true);
    this.consumirEnergia(Clerigo._custoCuraSagrada);

    return alvo.receberCura(Clerigo._valorCuraSagrada);
  }
}
