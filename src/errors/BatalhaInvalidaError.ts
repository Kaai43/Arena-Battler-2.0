export class BatalhaInvalidaError extends Error {
  constructor(mensagem = 'Configuração de batalha inválida.') {
    super(mensagem);
    this.name = 'BatalhaInvalidaError';
    Object.setPrototypeOf(this, BatalhaInvalidaError.prototype);
  }
}
