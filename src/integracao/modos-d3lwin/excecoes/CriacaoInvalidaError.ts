/**
 * Erro lançado quando os dados de criação de um jogador são inválidos.
 *
 * Exemplos: nome vazio, pontos sobrando/faltando ou habilidades fora do limite.
 */
export class CriacaoInvalidaError extends Error {
  public constructor(mensagem: string) {
    super(mensagem);
    this.name = 'CriacaoInvalidaError';
  }
}
