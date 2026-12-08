/**
 * Exceção lançada quando um código Base64 ou JSON de Fantasma importado
 * na Arena de Fantasmas está malformado ou não possui os campos obrigatórios.
 */
export class FantasmaInvalidoError extends Error {
  constructor(mensagem = 'Código de Fantasma inválido ou corrompido.') {
    super(mensagem);
    this.name = 'FantasmaInvalidoError';
    Object.setPrototypeOf(this, FantasmaInvalidoError.prototype);
  }
}
