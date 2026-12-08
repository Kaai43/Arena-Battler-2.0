import { Personagem } from "../base/Personagem.js";

/**
 * Combatente corpo a corpo especializado em força bruta e penetração de armadura.
 *
 * - **Responsabilidade:** Atuar como atacante físico resistente de linha de frente.
 * - **Conceito de POO aplicado:** Herança (`extends Personagem`), Reutilização (`super`) e Polimorfismo (`override`).
 * - **Comportamento exclusivo:** O *Golpe Pesado* aplica dano multiplicado por 1.5x ignorando 70% da defesa do alvo.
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
   * Executa o *Golpe Pesado*, causando dano ampliado que ignora 70% da defesa física do alvo.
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
