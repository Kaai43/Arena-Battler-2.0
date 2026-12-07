export class JogadorDuplicadoError extends Error {
  constructor(mensagem = 'Já existe um jogador cadastrado com este identificador.') {
    super(mensagem);
    this.name = 'JogadorDuplicadoError';
    Object.setPrototypeOf(this, JogadorDuplicadoError.prototype);
  }
}
