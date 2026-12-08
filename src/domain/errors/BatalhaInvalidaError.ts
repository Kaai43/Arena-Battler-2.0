/**
 * Exceção de domínio lançada para parâmetros, alvos ou configurações inválidas de combate.
 *
 * - **Responsabilidade:** Bloquear ações incoerentes (como autoataque ou atributos negativos).
 * - **Conceito de POO aplicado:** Tratamento de Exceção via herança de `Error`.
 * - **Comportamento exclusivo:** Garante integridade das regras estruturais da arena antes de alterar estado.
 */
export class BatalhaInvalidaError extends Error {
  constructor(mensagem: string) {
    super(mensagem);
    this.name = "BatalhaInvalidaError";
    Object.setPrototypeOf(this, BatalhaInvalidaError.prototype);
  }
}
