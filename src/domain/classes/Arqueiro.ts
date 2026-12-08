import { Personagem } from "../base/Personagem.js";
import { BatalhaInvalidaError } from "../errors/index.js";

/**
 * Atirador ágil especializado em precisão e disparos com chance de dano crítico.
 *
 * - **Responsabilidade:** Realizar ataques à distância com potencial de dano crítico multiplicado.
 * - **Conceito de POO aplicado:** Encapsulamento (`_chanceCritico`, `_geradorAleatorio`), Herança e Polimorfismo (`override`).
 * - **Comportamento exclusivo:** O *Tiro Certeiro* sorteia crítico (1.8x de dano) conforme `_chanceCritico` e informa na descrição se foi crítico.
 */
// HERANÇA E NOVO PERSONAGEM (Requisitos 2.1 e 2.4): Arqueiro introduz mecânica exclusiva de acerto crítico.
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
    // REUTILIZAÇÃO COM SUPER: delega criação e validação dos atributos comuns à superclasse.
    super({
      id,
      nome,
      vidaMaxima: 115,
      ataque: 25,
      defesa: 10,
      energia: 65,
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
    return "Atirador ágil de vida média, ataque alto e defesa média-baixa com foco em precisão.";
  }

  override get nomeHabilidadeEspecial(): string {
    return "Tiro Certeiro";
  }

  override get custoHabilidadeEspecial(): number {
    return Arqueiro._custoTiroCerteiro;
  }

  override get descricaoHabilidadeEspecial(): string {
    return "Disparo de precisão com 40% de chance de acerto crítico (1.8x de dano) ou 1.2x normal.";
  }

  get chanceCritico(): number {
    return this._chanceCritico;
  }

  /**
   * Dispara *Tiro Certeiro*, multiplicando o dano em 1.8x no acerto crítico (ou 1.2x no disparo normal) e registrando na descrição.
   */
  override usarHabilidadeEspecial(alvo: Personagem): number {
    this.validarAcao(alvo, false);
    this.consumirEnergia(Arqueiro._custoTiroCerteiro);

    const danoBase = Math.max(1, this._ataque - Math.floor(alvo.defesa * 0.4));
    const acertouCritico = this._geradorAleatorio() < this._chanceCritico;
    const multiplicador = acertouCritico ? 1.8 : 1.2;
    const danoFinal = Math.max(1, Math.round(danoBase * multiplicador));

    const danoAplicado = alvo.receberDano(danoFinal);
    this._ultimoResultadoAcao = {
      valor: danoAplicado,
      critico: acertouCritico,
      descricao: acertouCritico
        ? `${this.nome} acertou Tiro Certeiro CRÍTICO (1.8x) em ${alvo.nome}, causando ${danoAplicado} de dano!`
        : `${this.nome} disparou Tiro Certeiro (sem crítico) em ${alvo.nome}, causando ${danoAplicado} de dano.`,
    };
    return danoAplicado;
  }
}
