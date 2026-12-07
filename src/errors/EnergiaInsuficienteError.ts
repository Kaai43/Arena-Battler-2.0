export class EnergiaInsuficienteError extends Error {
  constructor(mensagem = 'Energia insuficiente para executar esta habilidade.') {
    super(mensagem);
    this.name = 'EnergiaInsuficienteError';
    Object.setPrototypeOf(this, EnergiaInsuficienteError.prototype);
  }
}
