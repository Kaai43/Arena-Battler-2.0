import { Personagem } from "./Personagem.js";

/**
 * Paladino tanque sagrado com redução passiva de dano e proteção divina.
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

  get escudoDivinoAtivo(): boolean {
    return this._escudoDivinoAtivo;
  }

  /**
   * Reduz passivamente 20% do dano recebido, ou 50% quando o Escudo Divino está ativo.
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
   * Escudo Divino: ativa proteção que reduz o próximo dano pela metade e restaura vida do alvo.
   */
  override usarHabilidadeEspecial(alvo: Personagem): number {
    this.validarAcao(alvo, true);
    this.consumirEnergia(Paladino._custoEscudoDivino);

    this._escudoDivinoAtivo = true;
    return alvo.receberCura(Paladino._curaEscudoDivino);
  }
}
