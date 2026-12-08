/**
 * Erro lançado quando uma conversão ou compra custa mais ouro do que o saldo.
 */
export class OuroInsuficienteError extends Error {
  public constructor(
    public readonly custo: number,
    public readonly disponivel: number,
  ) {
    super(
      `Ouro insuficiente: custo ${custo}, disponível ${disponivel}.`,
    );
    this.name = 'OuroInsuficienteError';
  }
}
