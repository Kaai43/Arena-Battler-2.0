/**
 * Exceção de domínio lançada quando um personagem já derrotado tenta agir ou ser alvo de ação.
 *
 * - **Responsabilidade:** Impedir interações inválidas envolvendo combatentes com vida zerada.
 * - **Conceito de POO aplicado:** Tratamento de Exceção via especialização de `Error` (`extends`).
 * - **Comportamento exclusivo:** Sinaliza especificamente estados de derrota para captura na UI ou motor de batalha.
 */
export class JogadorDerrotadoError extends Error {
  constructor(mensagem: string) {
    super(mensagem);
    this.name = "JogadorDerrotadoError";
    Object.setPrototypeOf(this, JogadorDerrotadoError.prototype);
  }
}
