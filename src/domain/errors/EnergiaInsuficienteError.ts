/**
 * Exceção lançada quando um personagem não possui energia suficiente para usar uma habilidade.
 */
export class EnergiaInsuficienteError extends Error {
  constructor(mensagem: string) {
    super(mensagem);
    this.name = "EnergiaInsuficienteError";
    Object.setPrototypeOf(this, EnergiaInsuficienteError.prototype);
  }
}
