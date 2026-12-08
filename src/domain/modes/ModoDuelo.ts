import { Personagem } from "../base/Personagem.js";
import { BatalhaInvalidaError, JogadorDerrotadoError } from "../errors/index.js";
import { ModoBatalha } from "./ModoBatalha.js";

/**
 * Esqueleto do modo de combate Duelo 1v1 entre dois personagens controlados.
 *
 * - **Responsabilidade:** Estruturar a base de confronto direto 1 contra 1 entre dois combatentes.
 * - **Conceito de POO aplicado:** Herança (`extends ModoBatalha`), Reutilização (`super`) e Sobrescrita (`override`).
 * - **Comportamento exclusivo:** Valida combatentes distintos e vivos para confrontos manuais futuros.
 */
export class ModoDuelo extends ModoBatalha {
  private readonly _desafiante: Personagem;
  private readonly _desafiado: Personagem;

  constructor(desafiante: Personagem, desafiado: Personagem) {
    super(
      "Modo Duelo 1v1",
      "Confronto direto em turnos entre dois combatentes na arena."
    );

    if (desafiante === desafiado) {
      throw new BatalhaInvalidaError("Um personagem não pode duelar contra si mesmo.");
    }
    if (!desafiante.estaVivo() || !desafiado.estaVivo()) {
      throw new JogadorDerrotadoError(
        "Ambos os combatentes devem estar vivos para iniciar o Duelo 1v1."
      );
    }

    this._desafiante = desafiante;
    this._desafiado = desafiado;
  }

  get desafiante(): Personagem {
    return this._desafiante;
  }

  get desafiado(): Personagem {
    return this._desafiado;
  }

  /**
   * Avança o contador de turno no esqueleto do duelo até a implementação completa da UI interativa.
   */
  override executarTurno(): string {
    this.validarModoEmAndamento();
    this._turnoAtual += 1;
    return `Turno ${this._turnoAtual} preparado no ${this.nome}: ${this._desafiante.nome} vs ${this._desafiado.nome}.`;
  }
}
