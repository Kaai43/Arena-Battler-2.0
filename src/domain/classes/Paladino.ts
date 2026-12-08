import { Personagem, TipoHabilidadeEspecial } from "../base/Personagem.js";

/**
 * Tanque sagrado com maior defesa do jogo, mitigação passiva e proteção divina temporária.
 *
 * - **Responsabilidade:** Absorver impactos em combate e sustentar a própria defesa com cura moderada.
 * - **Conceito de POO aplicado:** Herança (`extends`), Sobrescrita (`override receberDano`) e Reutilização (`super`).
 * - **Comportamento exclusivo:** Reduz passivamente 20% de todo dano recebido e 50% quando *Escudo Divino* está ativo, além de curar 25 de vida.
 */
// HERANÇA E NOVO PERSONAGEM (Requisitos 2.1 e 2.4): Paladino sobrescreve `receberDano` para mitigação passiva e escudo.
export class Paladino extends Personagem {
  private static readonly _custoEscudoDivino = 20;
  private static readonly _curaEscudoDivino = 25;
  // ENCAPSULAMENTO: estado interno do escudo controlado exclusivamente pelos métodos da classe.
  private _escudoDivinoAtivo = false;

  constructor(nome: string = "Paladino", id: string = "paladino") {
    super({
      id,
      nome,
      vidaMaxima: 170,
      ataque: 18,
      defesa: 22,
      energia: 75,
    });
  }

  override get classe(): string {
    return "Paladino";
  }

  override get descricao(): string {
    return "Guardião sagrado de vida muito alta e a maior defesa do jogo, com mitigação passiva.";
  }

  override get nomeHabilidadeEspecial(): string {
    return "Escudo Divino";
  }

  override get custoHabilidadeEspecial(): number {
    return Paladino._custoEscudoDivino;
  }

  override get descricaoHabilidadeEspecial(): string {
    return "Recupera 25 de vida (até o máximo) e reforça a defesa para reduzir em 50% o próximo ataque.";
  }

  override get tipoHabilidadeEspecial(): TipoHabilidadeEspecial {
    return "DEFENSIVA_CURA";
  }

  get escudoDivinoAtivo(): boolean {
    return this._escudoDivinoAtivo;
  }

  /**
   * SOBRESCRITA + REUTILIZAÇÃO COM `super.receberDano` (Requisito 2.1):
   * Mitiga 20% de todo dano recebido passivamente, ou 50% quando *Escudo Divino* foi ativado.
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
   * Invoca *Escudo Divino*, ativando bônus defensivo para o próximo ataque recebido e curando 25 de vida do alvo.
   */
  override usarHabilidadeEspecial(alvo: Personagem): number {
    this.validarAcao(alvo, true);
    this.consumirEnergia(Paladino._custoEscudoDivino);

    this._escudoDivinoAtivo = true;
    const curaAplicada = alvo.receberCura(Paladino._curaEscudoDivino);
    this._ultimoResultadoAcao = {
      valor: curaAplicada,
      critico: false,
      descricao: `${this.nome} ativou Escudo Divino em ${alvo.nome}, recuperando ${curaAplicada} de vida e reforçando a próxima defesa.`,
    };
    return curaAplicada;
  }
}
