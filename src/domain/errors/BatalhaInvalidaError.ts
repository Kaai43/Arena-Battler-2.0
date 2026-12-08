/**
 * Exceção lançada para parâmetros, alvos ou ações de batalha inválidos.
 */
export class BatalhaInvalidaError extends Error {
  constructor(mensagem: string) {
    super(mensagem);
    this.name = "BatalhaInvalidaError";
    Object.setPrototypeOf(this, BatalhaInvalidaError.prototype);
  }
}
