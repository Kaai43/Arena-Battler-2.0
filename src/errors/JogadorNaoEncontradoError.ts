export class JogadorNaoEncontradoError extends Error {
  constructor(mensagem = 'Jogador não encontrado.') {
    super(mensagem);
    this.name = 'JogadorNaoEncontradoError';
    Object.setPrototypeOf(this, JogadorNaoEncontradoError.prototype);
  }
}
