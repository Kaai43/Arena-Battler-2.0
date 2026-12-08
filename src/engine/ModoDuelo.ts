import { BatalhaInvalidaError, JogadorDerrotadoError } from '../errors/index.js';
import { Item, Personagem } from '../models/index.js';
import { ModoBatalha } from './ModoBatalha.js';
import { MotorBatalhaTicks, OpcoesMotorTicks, ResultadoTick } from './MotorBatalhaTicks.js';

/**
 * Modo Duelo (1v1 tradicional — obrigatório pelo edital).
 * Valida lutadores distintos e vivos, executa o confronto via `MotorBatalhaTicks`
 * (ou por turnos) e restaura a vida de ambos ao encerrar o duelo.
 */
export class ModoDuelo extends ModoBatalha {
  private readonly _jogadorA: Personagem;
  private readonly _jogadorB: Personagem;
  private readonly _itensA: readonly { instanciaId: string; item: Item }[];
  private readonly _itensB: readonly { instanciaId: string; item: Item }[];
  private readonly _opcoesTicks: OpcoesMotorTicks;
  private _emAndamento: boolean;
  private _vencedorFinal: Personagem | null;

  constructor(
    jogadorA: Personagem,
    jogadorB: Personagem,
    limiteTurnos = 30,
    itensA: readonly { instanciaId: string; item: Item }[] = [],
    itensB: readonly { instanciaId: string; item: Item }[] = [],
    opcoesTicks: OpcoesMotorTicks = {},
  ) {
    super(
      'Modo Duelo',
      'Combate 1v1 direto entre dois personagens cadastrados, com restauração de vida ao final.',
      limiteTurnos,
    );
    this._jogadorA = jogadorA;
    this._jogadorB = jogadorB;
    this._itensA = [...itensA];
    this._itensB = [...itensB];
    this._opcoesTicks = opcoesTicks;
    this._emAndamento = false;
    this._vencedorFinal = null;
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

  /** Valida que os dois duelistas são distintos e estão vivos e prepara o `MotorBatalhaTicks`. */
  public override iniciarBatalha(): void {
    if (this._jogadorA.id === this._jogadorB.id) {
      throw new BatalhaInvalidaError('Não é possível iniciar um duelo com o mesmo personagem.');
    }
    if (!this._jogadorA.estaVivo() || !this._jogadorB.estaVivo()) {
      throw new JogadorDerrotadoError('Ambos os personagens precisam estar vivos para duelar.');
    }

    this.reiniciarEstado();
    this._vencedorFinal = null;
    this._emAndamento = true;
    this.definirMotorTicks(
      new MotorBatalhaTicks(
        this._jogadorA,
        this._itensA,
        this._jogadorB,
        this._itensB,
        this._opcoesTicks,
      ),
    );
    this.registrarLog(`Duelo iniciado: ${this._jogadorA.nome} vs ${this._jogadorB.nome}.`);
  }

  /** Avança um tick no motor real do duelo e finaliza restaurando vida quando encerrar. */
  public override avancarTick(deltaSegundos = 0.1): ResultadoTick | null {
    if (!this._emAndamento || !this.motorTicks) {
      throw new BatalhaInvalidaError('O duelo ainda não foi iniciado.');
    }
    const res = super.avancarTick(deltaSegundos);
    if (res?.encerrada) {
      this._vencedorFinal = res.vencedor;
      this.finalizarDuelo();
    }
    return res;
  }

  /** Executa um turno completo (avança 1s no motor de combate). */
  public override executarTurno(): void {
    if (!this._emAndamento) {
      throw new BatalhaInvalidaError('O duelo ainda não foi iniciado.');
    }
    if (this.turnoAtual >= this.limiteTurnos || this.verificarVencedor() !== null) {
      this.finalizarDuelo();
      return;
    }

    this.avancarTurno();
    const res = this.avancarTick(1.0);
    if (!res?.encerrada && this.turnoAtual >= this.limiteTurnos) {
      this._vencedorFinal = this.motorTicks?.verificarVencedor() ?? null;
      this.finalizarDuelo();
    }
  }

  /** Retorna o vencedor do duelo ou `null` enquanto em andamento/empate. */
  public override verificarVencedor(): Personagem | null {
    if (this._vencedorFinal) return this._vencedorFinal;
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

    this._jogadorA.restaurarVidaTotal();
    this._jogadorB.restaurarVidaTotal();
    this._emAndamento = false;
  }
}
