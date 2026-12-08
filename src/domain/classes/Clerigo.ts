import { Personagem, TipoHabilidadeEspecial } from "../base/Personagem.js";

/**
 * Sacerdote de suporte focado em restauração de vitalidade própria ou aliada.
 *
 * - **Responsabilidade:** Manter combatentes vivos por meio de cura direta em turno.
 * - **Conceito de POO aplicado:** Herança (`extends Personagem`) e Polimorfismo (`override`).
 * - **Comportamento exclusivo:** A *Cura Sagrada* permite autoalvo ou aliado vivo, restaurando 40 de vida respeitando `_vidaMaxima`.
 */
// HERANÇA E NOVO PERSONAGEM (Requisitos 2.1 e 2.4): Clérigo atua como suporte de cura própria ou em aliados vivos.
export class Clerigo extends Personagem {
  private static readonly _custoCuraSagrada = 20;
  private static readonly _valorCuraSagrada = 40;

  constructor(nome: string = "Clérigo", id: string = "clerigo") {
    // REUTILIZAÇÃO COM SUPER: delega inicialização dos atributos base à classe Personagem.
    super({
      id,
      nome,
      vidaMaxima: 120,
      ataque: 14,
      defesa: 13,
      energia: 100,
    });
  }

  override get classe(): string {
    return "Clérigo";
  }

  override get descricao(): string {
    return "Sacerdote de suporte com vida e defesa médias, ataque baixo e alta reserva de energia.";
  }

  override get nomeHabilidadeEspecial(): string {
    return "Cura Sagrada";
  }

  override get custoHabilidadeEspecial(): number {
    return Clerigo._custoCuraSagrada;
  }

  override get descricaoHabilidadeEspecial(): string {
    return "Restaura 40 de vida própria ou de um aliado vivo, nunca ultrapassando a vida máxima.";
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

    const curaAplicada = alvo.receberCura(Clerigo._valorCuraSagrada);
    this._ultimoResultadoAcao = {
      valor: curaAplicada,
      critico: false,
      descricao: `${this.nome} conjurou Cura Sagrada em ${alvo.nome}, restaurando ${curaAplicada} de vida.`,
    };
    return curaAplicada;
  }
}
