/**
 * Abstração de aleatoriedade.
 *
 * Toda rolagem de acerto, esquiva e crítico passa por esta interface. Isso
 * permite substituir o gerador por um stub determinístico em testes e na demo.
 */
export interface GeradorAleatorio {
  /** Retorna um número entre 0 (inclusive) e 1 (exclusivo). */
  proximo(): number;
}

/** Implementação padrão baseada em Math.random. */
export class GeradorAleatorioPadrao implements GeradorAleatorio {
  public proximo(): number {
    return Math.random();
  }
}

/**
 * Gerador determinístico útil para testes e demonstrações repetíveis.
 *
 * Os valores são consumidos em ciclo. Por padrão usa uma sequência variada
 * que evita sempre o mesmo resultado em todas as rolagens.
 */
export class GeradorAleatorioFixo implements GeradorAleatorio {
  private indice = 0;
  private readonly valores: readonly number[];

  public constructor(valores: readonly number[] = [0.05, 0.2, 0.4, 0.6, 0.8, 0.1]) {
    if (valores.length === 0) {
      throw new Error('GeradorAleatorioFixo exige ao menos um valor.');
    }
    this.valores = [...valores].map((valor) => Math.min(0.999999, Math.max(0, valor)));
  }

  public proximo(): number {
    const valor = this.valores[this.indice % this.valores.length];
    this.indice += 1;
    // O índice é sempre válido; o non-null assertion é evitado com fallback.
    return valor ?? 0;
  }
}
