/**
 * Erro lançado quando um personagem derrotado tenta agir.
 *
 * Personagens com vida zero não podem atacar, usar habilidades ou cartas.
 */
export class JogadorDerrotadoError extends Error {
  public constructor(nomeDoJogador: string) {
    super(`${nomeDoJogador} está derrotado e não pode agir.`);
    this.name = 'JogadorDerrotadoError';
  }
}
