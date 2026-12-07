export class JogadorDerrotadoError extends Error {
  constructor(mensagem = 'Um personagem derrotado não pode executar ou sofrer esta ação.') {
    super(mensagem);
    this.name = 'JogadorDerrotadoError';
    Object.setPrototypeOf(this, JogadorDerrotadoError.prototype);
  }
}
