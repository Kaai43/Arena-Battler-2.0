import { Personagem, TipoHabilidadeEspecial } from "../base/Personagem.js";

/**
 * Tanque sagrado com mitigação passiva de dano e proteção divina temporária.
 *
 * - **Responsabilidade:** Absorver impactos em combate e sustentar a própria defesa com cura moderada.
 * - **Conceito de POO aplicado:** Herança (`extends`), Sobrescrita (`override receberDano`) e Reutilização (`super`).
 * - **Comportamento exclusivo:** Reduz passivamente 20% de todo dano recebido e 50% quando *Escudo Divino* está ativo.
 */
export class Paladino extends Personagem {
  private static readonly _custoEscudoDivino = 20;
  private static readonly _curaEscudoDivino = 20;
  private _escudoDivinoAtivo = false;

  constructor(nome: string = "Paladino", id: string = "paladino") {
    super({
      id,
      nome,
      vidaMaxima: 160,
      ataque: 18,
      defesa: 20,
      energia: 70,
    });
  }

  override get classe(): string {
    return "Paladino";
  }

  override get descricao(): string {
    return "Guardião sagrado que reduz passivamente todo dano recebido e invoca proteção divina.";
  }

  override get nomeHabilidadeEspecial(): string {
    return "Escudo Divino";
  }

  override get custoHabilidadeEspecial(): number {
    return Paladino._custoEscudoDivino;
  }

  override get tipoHabilidadeEspecial(): TipoHabilidadeEspecial {
    return "DEFENSIVA_CURA";
  }

  get escudoDivinoAtivo(): boolean {
    return this._escudoDivinoAtivo;
  }

  /**
   * Sobrescreve `receberDano` para mitigar 20% passivamente ou 50% com *Escudo Divino* ativo.
   */
  override receberDano(dano: number): number {
    if (!Number.isFinite(dano) || dano < 0) {
      return super.receberDano(dano);
    }

    const fatorReducao = this._escudoDivinoAtivo ? 0.5 : 0.8;
    this._escudoDivinoAtivo = false;
    const danoMitigado = Math.round(dano * fatorReducao);

    return super.receberDano(danoMitigado);
  }

  /**
   * Invoca *Escudo Divino*, ativando redução de 50% no próximo dano e curando 20 de vida do alvo.
   */
  override usarHabilidadeEspecial(alvo: Personagem): number {
    this.validarAcao(alvo, true);
    this.consumirEnergia(Paladino._custoEscudoDivino);

    this._escudoDivinoAtivo = true;
    return alvo.receberCura(Paladino._curaEscudoDivino);
  }
}
