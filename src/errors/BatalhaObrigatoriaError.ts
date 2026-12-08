/**
 * Exceção lançada quando o jogador tenta avançar a Hora ou o Dia
 * enquanto existe um combate obrigatório (PvE ou PvP) pendente.
 */
export class BatalhaObrigatoriaError extends Error {
  constructor(
    mensagem = 'Você precisa enfrentar o oponente atual antes de avançar o dia!',
  ) {
    super(mensagem);
    this.name = 'BatalhaObrigatoriaError';
    Object.setPrototypeOf(this, BatalhaObrigatoriaError.prototype);
  }
}
