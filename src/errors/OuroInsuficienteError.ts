export class OuroInsuficienteError extends Error {
  constructor(mensagem = 'Ouro insuficiente para concluir esta ação.') {
    super(mensagem);
    this.name = 'OuroInsuficienteError';
    Object.setPrototypeOf(this, OuroInsuficienteError.prototype);
  }
}
