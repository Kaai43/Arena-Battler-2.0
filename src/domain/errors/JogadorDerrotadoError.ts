/**
 * Exceção lançada quando um personagem já derrotado tenta agir ou receber uma ação inválida.
 */
export class JogadorDerrotadoError extends Error {
  constructor(mensagem: string) {
    super(mensagem);
    this.name = "JogadorDerrotadoError";
    Object.setPrototypeOf(this, JogadorDerrotadoError.prototype);
  }
}
