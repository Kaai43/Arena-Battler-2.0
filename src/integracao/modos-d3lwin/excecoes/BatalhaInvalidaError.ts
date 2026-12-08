/**
 * Erro lançado quando uma operação de duelo é inválida.
 *
 * Exemplos: duelo já encerrado, ação fora do turno, jogador ausente.
 */
export class BatalhaInvalidaError extends Error {
  public constructor(mensagem: string) {
    super(mensagem);
    this.name = 'BatalhaInvalidaError';
  }
}
