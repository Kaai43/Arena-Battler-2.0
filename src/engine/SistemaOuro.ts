import { Carta, Personagem } from '../models/index.js';

/**
 * Controla operações econômicas da arena: compra de cartas/itens na loja
 * (validando `OuroInsuficienteError`) e recompensas de ouro por vitória.
 */
export class SistemaOuro {
  private readonly _recompensaBaseVitoria: number;

  constructor(recompensaBaseVitoria = 10) {
    this._recompensaBaseVitoria = Math.max(1, Math.floor(recompensaBaseVitoria));
  }

  public get recompensaBaseVitoria(): number {
    return this._recompensaBaseVitoria;
  }

  /**
   * Esqueleto de compra de carta na loja.
   * Lança OuroInsuficienteError caso o saldo do personagem seja insuficiente.
   */
  public comprarCarta(personagem: Personagem, carta: Carta): void {
    personagem.gastarOuro(carta.custoOuro);
    personagem.adicionarCarta(carta);
  }

  /**
   * Esqueleto de recompensa de ouro por vitória em batalha ou rodada.
   */
  public concederRecompensaVitoria(personagem: Personagem, multiplicador = 1): number {
    const valor = Math.max(1, Math.floor(this._recompensaBaseVitoria * multiplicador));
    personagem.ganharOuro(valor);
    return valor;
  }
}
