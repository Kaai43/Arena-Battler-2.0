import { BatalhaInvalidaError, JogadorDerrotadoError } from '../errors/index.js';
import { Personagem } from '../models/index.js';
import { ModoBatalha } from './ModoBatalha.js';

/**
 * Esqueleto do Modo Duelo (1v1 tradicional).
 * As regras detalhadas de combate serão refinadas na próxima etapa.
 */
export class ModoDuelo extends ModoBatalha {
  private readonly _jogadorA: Personagem;
  private readonly _jogadorB: Personagem;
  private _emAndamento: boolean;

  constructor(jogadorA: Personagem, jogadorB: Personagem, limiteTurnos = 30) {
    super(
      'Modo Duelo',
      'Combate 1v1 direto entre dois personagens cadastrados, com restauração de vida ao final.',
      limiteTurnos,
    );
    this._jogadorA = jogadorA;
    this._jogadorB = jogadorB;
    this._emAndamento = false;
  }

  public get jogadorA(): Personagem {
    return this._jogadorA;
  }

  public get jogadorB(): Personagem {
    return this._jogadorB;
  }

  public get emAndamento(): boolean {
    return this._emAndamento;
  }

  /** Valida que os dois duelistas são distintos e estão vivos antes de começar o 1v1. */
  public override iniciarBatalha(): void {
    if (this._jogadorA.id === this._jogadorB.id) {
      throw new BatalhaInvalidaError('Não é possível iniciar um duelo com o mesmo personagem.');
    }
    if (!this._jogadorA.estaVivo() || !this._jogadorB.estaVivo()) {
      throw new JogadorDerrotadoError('Ambos os personagens precisam estar vivos para duelar.');
    }

    this.reiniciarEstado();
    this._emAndamento = true;
    this.registrarLog(`Duelo iniciado: ${this._jogadorA.nome} vs ${this._jogadorB.nome}.`);
  }

  /** Executa um turno de duelo ordenando quem age primeiro pela Aceleração (Haste). */
  public override executarTurno(): void {
    if (!this._emAndamento) {
      throw new BatalhaInvalidaError('O duelo ainda não foi iniciado.');
    }
    if (this.turnoAtual >= this.limiteTurnos || this.verificarVencedor() !== null) {
      this.finalizarDuelo();
      return;
    }

    this.avancarTurno();

    // Ordem inicial baseada em Aceleração (Haste)
    const [primeiro, segundo] =
      this._jogadorA.aceleracao >= this._jogadorB.aceleracao
        ? [this._jogadorA, this._jogadorB]
        : [this._jogadorB, this._jogadorA];

    const dano1 = primeiro.atacar(segundo);
    this.registrarLog(`${primeiro.nome} atacou ${segundo.nome} causando ${dano1} de dano.`);

    if (segundo.estaVivo()) {
      const dano2 = segundo.atacar(primeiro);
      this.registrarLog(`${segundo.nome} contra-atacou ${primeiro.nome} causando ${dano2} de dano.`);
    }

    if (this.verificarVencedor() !== null || this.turnoAtual >= this.limiteTurnos) {
      this.finalizarDuelo();
    }
  }

  /** Verifica se apenas um dos dois duelistas permanece vivo. */
  public override verificarVencedor(): Personagem | null {
    if (!this._jogadorA.estaVivo() && this._jogadorB.estaVivo()) {
      return this._jogadorB;
    }
    if (!this._jogadorB.estaVivo() && this._jogadorA.estaVivo()) {
      return this._jogadorA;
    }
    return null;
  }

  private finalizarDuelo(): void {
    const vencedor = this.verificarVencedor();
    if (vencedor) {
      this.registrarLog(`Vencedor do duelo: ${vencedor.nome}.`);
    } else {
      this.registrarLog('Duelo encerrado por limite de turnos (empate).');
    }

    // Regra do Modo Duelo: vida é restaurada ao final
    this._jogadorA.restaurarVidaTotal();
    this._jogadorB.restaurarVidaTotal();
    this._emAndamento = false;
  }
}
