import { Personagem } from "../base/Personagem.js";

/**
 * Conjurador ofensivo de baixa vitalidade focado em dano mágico e gestão de energia.
 *
 * - **Responsabilidade:** Causar alto dano mágico ignorando armadura física e sustentar sua mana em combate.
 * - **Conceito de POO aplicado:** Herança (`extends`), Reutilização (`super.atacar`) e Sobrescrita (`override`).
 * - **Comportamento exclusivo:** Regenera +5 de energia no ataque básico (até `_energiaMaxima`) e a *Bola de Fogo* ignora 100% da defesa física.
 */
// HERANÇA (Requisito 2.1): Mago estende Personagem e especializa o comportamento de ataque e magia.
export class Mago extends Personagem {
  private static readonly _custoBolaDeFogo = 25;
  private static readonly _regeneracaoFoco = 5;

  constructor(nome: string = "Mago", id: string = "mago") {
    // REUTILIZAÇÃO COM SUPER: inicializa os atributos encapsulados na classe base.
    super({
      id,
      nome,
      vidaMaxima: 90,
      ataque: 32,
      defesa: 6,
      energia: 110,
    });
  }

  override get classe(): string {
    return "Mago";
  }

  override get descricao(): string {
    return "Conjurador arcano de vida baixa, ataque mágico muito alto e grande reserva de energia.";
  }

  override get nomeHabilidadeEspecial(): string {
    return "Bola de Fogo";
  }

  override get custoHabilidadeEspecial(): number {
    return Mago._custoBolaDeFogo;
  }

  override get descricaoHabilidadeEspecial(): string {
    return "Lança esfera flamejante (1.6x) que ignora 100% da defesa física do alvo.";
  }

  /**
   * SOBRESCRITA + REUTILIZAÇÃO VIA `super.atacar` (Requisito 2.1):
   * Executa o ataque básico herdado e adiciona comportamento exclusivo do Mago (+5 de energia até o máximo).
   */
  override atacar(alvo: Personagem): number {
    const danoCausado = super.atacar(alvo);
    const energiaRecuperada = this.regenerarEnergia(Mago._regeneracaoFoco);
    this._ultimoResultadoAcao = {
      valor: danoCausado,
      critico: false,
      descricao:
        energiaRecuperada > 0
          ? `${this.nome} atacou ${alvo.nome} (${danoCausado} de dano) e regenerou +${energiaRecuperada} de energia.`
          : `${this.nome} atacou ${alvo.nome}, causando ${danoCausado} de dano.`,
    };
    return danoCausado;
  }

  /**
   * Lança *Bola de Fogo* causando 1.6x do ataque como dano mágico que ignora 100% da defesa física.
   */
  override usarHabilidadeEspecial(alvo: Personagem): number {
    this.validarAcao(alvo, false);
    this.consumirEnergia(Mago._custoBolaDeFogo);

    const danoMagico = Math.round(this._ataque * 1.6);
    const danoAplicado = alvo.receberDano(danoMagico);
    this._ultimoResultadoAcao = {
      valor: danoAplicado,
      critico: false,
      descricao: `${this.nome} conjurou Bola de Fogo em ${alvo.nome}, ignorando toda a defesa física e causando ${danoAplicado} de dano mágico.`,
    };
    return danoAplicado;
  }
}
