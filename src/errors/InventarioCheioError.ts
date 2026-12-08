/**
 * Exceção lançada ao tentar adicionar um item quando nem o tabuleiro
 * nem a mochila possuem espaço disponível.
 */
export class InventarioCheioError extends Error {
  constructor(mensagem = 'Não há espaço suficiente no tabuleiro ou na mochila para este item.') {
    super(mensagem);
    this.name = 'InventarioCheioError';
    Object.setPrototypeOf(this, InventarioCheioError.prototype);
  }
}
