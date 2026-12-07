export class OuroInsuficienteError extends Error {
  public readonly custo?: number;
  public readonly disponivel?: number;

  public constructor(mensagem?: string);
  public constructor(custo: number, disponivel: number);
  public constructor(mensagemOuCusto: string | number = 'Ouro insuficiente para concluir esta ação.', disponivel?: number) {
    if (typeof mensagemOuCusto === 'number') {
      const saldo = disponivel ?? 0;
      super(`Ouro insuficiente: custo ${mensagemOuCusto}, disponível ${saldo}.`);
      this.custo = mensagemOuCusto;
      this.disponivel = saldo;
    } else {
      super(mensagemOuCusto);
    }
    this.name = 'OuroInsuficienteError';
    Object.setPrototypeOf(this, OuroInsuficienteError.prototype);
  }
}
