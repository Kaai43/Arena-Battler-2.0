/**
 * Erro lançado quando uma habilidade alquímica exige mais munição do que há.
 */
export class MunicaoInsuficienteError extends Error {
  public constructor(
    public readonly custo: number,
    public readonly disponivel: number,
  ) {
    super(`Munição insuficiente: custo ${custo}, disponível ${disponivel}.`);
    this.name = 'MunicaoInsuficienteError';
    Object.setPrototypeOf(this, MunicaoInsuficienteError.prototype);
  }
}
