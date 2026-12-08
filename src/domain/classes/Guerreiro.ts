import { Personagem } from "../base/Personagem.js";

/**
 * Combatente corpo a corpo especializado em força bruta e penetração parcial de armadura.
 *
 * - **Responsabilidade:** Atuar como atacante físico resistente de linha de frente.
 * - **Conceito de POO aplicado:** Herança (`extends Personagem`), Reutilização (`super`) e Polimorfismo (`override`).
 * - **Comportamento exclusivo:** O *Golpe Pesado* aplica dano multiplicado por 1.45x ignorando 40% da defesa do alvo.
 */
// HERANÇA (Requisito 2.1): Guerreiro estende a classe abstrata base Personagem.
export class Guerreiro extends Personagem {
  // ENCAPSULAMENTO: constante privada com prefixo `_` definindo o custo da habilidade própria.
  private static readonly _custoGolpePesado = 15;

  constructor(nome: string = "Guerreiro", id: string = "guerreiro") {
    // REUTILIZAÇÃO COM SUPER (Requisito 2.1): delega validações e inicialização dos atributos base à superclasse.
    super({
      id,
      nome,
      vidaMaxima: 150,
      ataque: 26,
      defesa: 16,
      energia: 45,
    });
  }

  override get classe(): string {
    return "Guerreiro";
  }

  override get descricao(): string {
    return "Combatente de linha de frente com alta vida, ataque alto e defesa média-alta.";
  }

  override get nomeHabilidadeEspecial(): string {
    return "Golpe Pesado";
  }

  override get custoHabilidadeEspecial(): number {
    return Guerreiro._custoGolpePesado;
  }

  override get descricaoHabilidadeEspecial(): string {
    return "Causa dano aumentado (1.45x) ignorando 40% da defesa física do alvo.";
  }

  /**
   * POLIMORFISMO E SOBRESCRITA (`override` — Requisitos 2.1 e 2.4):
   * Executa o *Golpe Pesado*, causando 1.45x do ataque e ignorando 40% da defesa física do alvo.
   */
  override usarHabilidadeEspecial(alvo: Personagem): number {
    // Reutiliza métodos protegidos herdados de Personagem para validar alvo e debitar mana (lança exceções se inválido).
    this.validarAcao(alvo, false);
    this.consumirEnergia(Guerreiro._custoGolpePesado);

    const dano = Math.max(
      1,
      Math.round(this._ataque * 1.45) - Math.floor(alvo.defesa * 0.6)
    );
    const danoAplicado = alvo.receberDano(dano);
    this._ultimoResultadoAcao = {
      valor: danoAplicado,
      critico: false,
      descricao: `${this.nome} desferiu Golpe Pesado em ${alvo.nome}, ignorando 40% da defesa e causando ${danoAplicado} de dano.`,
    };
    return danoAplicado;
  }
}
