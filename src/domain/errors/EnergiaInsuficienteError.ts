/**
 * Exceção de domínio lançada quando um personagem não tem energia suficiente para a habilidade escolhida.
 *
 * - **Responsabilidade:** Proteger o consumo de recurso energético ao executar habilidades especiais.
 * - **Conceito de POO aplicado:** Tratamento de Exceção via herança de `Error`.
 * - **Comportamento exclusivo:** Permite distinguir falta de recurso de outros erros de regra de batalha.
 */
export class EnergiaInsuficienteError extends Error {
  constructor(mensagem: string) {
    super(mensagem);
    this.name = "EnergiaInsuficienteError";
    Object.setPrototypeOf(this, EnergiaInsuficienteError.prototype);
  }
}
