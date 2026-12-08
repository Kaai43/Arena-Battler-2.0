import { CONFIG_ARENA } from './Config.js';
import { Personagem } from './Personagem.js';

/**
 * Subclasse Paladino: reduz dano recebido (Égide Dourada) e possui habilidades
 * exclusivas que convertem `_ouro` em `_escudo` ou `_vidaMaxima`.
 */
export class Paladino extends Personagem {
  private readonly _reducaoDanoPercentual: number;

  constructor(id: string, nome: string) {
    const cfg = CONFIG_ARENA.classes.Paladino;
    super(id, nome, {
      vidaMaxima: cfg.vidaMaxima,
      ataque: cfg.ataque,
      defesa: cfg.defesa,
      aceleracao: cfg.aceleracao,
      escudo: cfg.escudo,
      ouro: CONFIG_ARENA.economia.ouroInicial,
    });
    this._reducaoDanoPercentual = cfg.reducaoDanoPercentual;
  }

  public get classe(): string {
    return 'Paladino';
  }

  public get reducaoDanoPercentual(): number {
    return this._reducaoDanoPercentual;
  }

  /** Sobrescrita: reduz parte do dano recebido antes de aplicar defesa e escudo. */
  public override receberDano(valor: number, ignorarDefesa = false): number {
    const valorReduzido = Math.max(1, Math.floor(valor * (1 - this._reducaoDanoPercentual)));
    return super.receberDano(valorReduzido, ignorarDefesa);
  }

  /** Converte ouro em escudo temporário (lança `OuroInsuficienteError` se faltar saldo). */
  public converterOuroEmEscudo(custoOuro: number): number {
    this.gastarOuro(custoOuro);
    const escudoGanho = custoOuro * CONFIG_ARENA.classes.Paladino.escudoPorOuro;
    return this.adicionarEscudo(escudoGanho);
  }

  /** Converte ouro em vida máxima permanente (lança `OuroInsuficienteError` se faltar saldo). */
  public converterOuroEmVidaMaxima(custoOuro: number): number {
    this.gastarOuro(custoOuro);
    const vidaGanha = custoOuro * CONFIG_ARENA.classes.Paladino.vidaMaximaPorOuro;
    this.aumentarVidaMaxima(vidaGanha);
    return vidaGanha;
  }
}
