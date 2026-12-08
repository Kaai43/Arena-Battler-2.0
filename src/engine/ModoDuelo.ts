import { BatalhaInvalidaError, JogadorDerrotadoError } from '../errors/index.js';
import { Item, Personagem } from '../models/index.js';
import { ModoBatalha } from './ModoBatalha.js';
import { MotorBatalhaTicks, OpcoesMotorTicks, ResultadoTick } from './MotorBatalhaTicks.js';

export type FaseDuelo = 'DRAFT' | 'INTERVALO_ROUND' | 'COMBATE' | 'ENCERRADO';
export type TurnoDraft = 1 | 2;

export interface CartaDraftMesa {
  readonly indiceMesa: number;
  readonly item: Item;
  escolhidaPor: TurnoDraft | null;
}

/**
 * Modo Duelo Tático (Draft Alternado de 8 cartas -> 4 para cada + Melhor de 3 Rounds).
 * - Fase 1: Escolha de lutadores distintos e vivos.
 * - Fase 2: Draft alternado na mesa (`J1 -> J2 -> J1 -> J2...`) até 4 cartas por jogador.
 * - Fase 3: Combate Melhor de 3 (vence quem fizer 2 pontos primeiro), com intervalo
 *   tático entre rounds para reordenar as 4 cartas (esquerda/direita) e restaurar Vida/Escudo.
 */
export class ModoDuelo extends ModoBatalha {
  private readonly _jogadorA: Personagem;
  private readonly _jogadorB: Personagem;
  private _mesaDraft: CartaDraftMesa[];
  private _cartasJogadorA: Item[];
  private _cartasJogadorB: Item[];
  private _turnoDraft: TurnoDraft;
  private _faseAtual: FaseDuelo;
  private _roundMelhorDe3: number;
  private _placarA: number;
  private _placarB: number;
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
      'Modo Duelo (Draft + Melhor de 3)',
      'Draft alternado de 8 cartas (4 para cada lutador) seguido de confronto Melhor de 3 com ajuste tático entre rounds.',
      limiteTurnos,
    );
    this._jogadorA = jogadorA;
    this._jogadorB = jogadorB;
    this._mesaDraft = [];
    this._cartasJogadorA = itensA.map((e) => e.item.clonar());
    this._cartasJogadorB = itensB.map((e) => e.item.clonar());
    this._turnoDraft = 1;
    this._faseAtual = 'INTERVALO_ROUND';
    this._roundMelhorDe3 = 1;
    this._placarA = 0;
    this._placarB = 0;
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

  public get faseAtual(): FaseDuelo {
    return this._faseAtual;
  }

  public get turnoDraft(): TurnoDraft {
    return this._turnoDraft;
  }

  public get mesaDraft(): readonly CartaDraftMesa[] {
    return this._mesaDraft;
  }

  public get cartasJogadorA(): readonly Item[] {
    return [...this._cartasJogadorA];
  }

  public get cartasJogadorB(): readonly Item[] {
    return [...this._cartasJogadorB];
  }

  public get roundMelhorDe3(): number {
    return this._roundMelhorDe3;
  }

  public get placarA(): number {
    return this._placarA;
  }

  public get placarB(): number {
    return this._placarB;
  }

  /**
   * Inicia a fase de Draft alternado com exatamente 8 cartas abertas na mesa.
   */
  public iniciarDraft(oitoCartas: readonly Item[]): void {
    this.validarLutadores();
    if (oitoCartas.length !== 8) {
      throw new BatalhaInvalidaError(
        `O Draft do Modo Duelo exige exatamente 8 cartas na mesa (recebido: ${oitoCartas.length}).`,
      );
    }

    this.reiniciarEstado();
    this._mesaDraft = oitoCartas.map((item, idx) => ({
      indiceMesa: idx,
      item: item.clonar(),
      escolhidaPor: null,
    }));
    this._cartasJogadorA = [];
    this._cartasJogadorB = [];
    this._turnoDraft = 1;
    this._faseAtual = 'DRAFT';
    this._roundMelhorDe3 = 1;
    this._placarA = 0;
    this._placarB = 0;
    this._vencedorFinal = null;
    this._emAndamento = false;
    this.registrarLog(
      `Draft iniciado com 8 cartas: vez do Jogador 1 (${this._jogadorA.nome}).`,
    );
  }

  /**
   * Escolhe 1 carta da mesa para o jogador da vez (`J1 -> J2 -> J1...`).
   * Lança `BatalhaInvalidaError` se fora do turno, fora da fase de Draft ou carta já escolhida.
   */
  public escolherCartaDraft(indiceMesa: number, jogadorSolicitante?: TurnoDraft): CartaDraftMesa {
    if (this._faseAtual !== 'DRAFT') {
      throw new BatalhaInvalidaError('A fase de Draft já foi concluída.');
    }
    if (jogadorSolicitante !== undefined && jogadorSolicitante !== this._turnoDraft) {
      throw new BatalhaInvalidaError(
        `Fora de turno! Agora é a vez do Jogador ${this._turnoDraft} escolher.`,
      );
    }

    const slot = this._mesaDraft[indiceMesa];
    if (!slot) {
      throw new BatalhaInvalidaError('Carta selecionada não existe na mesa de Draft.');
    }
    if (slot.escolhidaPor !== null) {
      throw new BatalhaInvalidaError(
        `A carta "${slot.item.nome}" já foi escolhida pelo Jogador ${slot.escolhidaPor}.`,
      );
    }

    slot.escolhidaPor = this._turnoDraft;
    if (this._turnoDraft === 1) {
      this._cartasJogadorA.push(slot.item);
      this.registrarLog(`Jogador 1 (${this._jogadorA.nome}) escolheu "${slot.item.nome}".`);
      this._turnoDraft = 2;
    } else {
      this._cartasJogadorB.push(slot.item);
      this.registrarLog(`Jogador 2 (${this._jogadorB.nome}) escolheu "${slot.item.nome}".`);
      this._turnoDraft = 1;
    }

    if (this._cartasJogadorA.length === 4 && this._cartasJogadorB.length === 4) {
      this._faseAtual = 'INTERVALO_ROUND';
      this.registrarLog('Draft concluído (4 cartas cada)! Pronto para o Round 1.');
    }

    return slot;
  }

  /**
   * Permite reordenar uma carta (esquerda/direita) no intervalo entre rounds do Melhor de 3.
   */
  public reordenarCarta(jogador: TurnoDraft, indiceOrigem: number, indiceDestino: number): boolean {
    if (this._faseAtual !== 'INTERVALO_ROUND') {
      return false;
    }
    const lista = jogador === 1 ? this._cartasJogadorA : this._cartasJogadorB;
    if (
      indiceOrigem < 0 ||
      indiceOrigem >= lista.length ||
      indiceDestino < 0 ||
      indiceDestino >= lista.length ||
      indiceOrigem === indiceDestino
    ) {
      return false;
    }
    const [movida] = lista.splice(indiceOrigem, 1);
    lista.splice(indiceDestino, 0, movida);
    return true;
  }

  /** Inicia o round atual (Round 1, 2 ou 3) restaurando Vida/Escudo e montando o `MotorBatalhaTicks`. */
  public override iniciarBatalha(): void {
    this.validarLutadores();
    if (this._faseAtual === 'DRAFT') {
      throw new BatalhaInvalidaError(
        'Conclua o Draft de 8 cartas (4 para cada jogador) antes de iniciar o Round 1.',
      );
    }
    if (this._faseAtual === 'ENCERRADO') {
      throw new BatalhaInvalidaError('Este Duelo Melhor de 3 já foi encerrado.');
    }

    this._jogadorA.restaurarVidaTotal();
    this._jogadorB.restaurarVidaTotal();
    this._faseAtual = 'COMBATE';
    this._emAndamento = true;

    const entradasA = this._cartasJogadorA.map((item, idx) => ({
      instanciaId: `duelo-a-${idx}`,
      item,
    }));
    const entradasB = this._cartasJogadorB.map((item, idx) => ({
      instanciaId: `duelo-b-${idx}`,
      item,
    }));

    this.definirMotorTicks(
      new MotorBatalhaTicks(
        this._jogadorA,
        entradasA,
        this._jogadorB,
        entradasB,
        this._opcoesTicks,
      ),
    );
    this.registrarLog(
      `Round ${this._roundMelhorDe3} iniciado (${this._placarA} x ${this._placarB}): ${this._jogadorA.nome} vs ${this._jogadorB.nome}.`,
    );
  }

  /** Avança um tick no motor real do round atual e atualiza o placar Melhor de 3 ao encerrar o round. */
  public override avancarTick(deltaSegundos = 0.1): ResultadoTick | null {
    if (!this._emAndamento || !this.motorTicks) {
      throw new BatalhaInvalidaError('O round atual do duelo ainda não foi iniciado.');
    }
    const res = super.avancarTick(deltaSegundos);
    if (res?.encerrada) {
      this.finalizarRoundAtual(res.vencedor);
    }
    return res;
  }

  /** Executa um turno (1s de ticks) — usado em simulações síncronas e testes. */
  public override executarTurno(): void {
    if (!this._emAndamento) {
      throw new BatalhaInvalidaError('O duelo ainda não foi iniciado.');
    }
    if (this.turnoAtual >= this.limiteTurnos) {
      this.finalizarRoundAtual(this.motorTicks?.verificarVencedor() ?? null);
      return;
    }

    this.avancarTurno();
    const res = this.avancarTick(1.0);
    if (!res?.encerrada && this.turnoAtual >= this.limiteTurnos) {
      this.finalizarRoundAtual(this.motorTicks?.verificarVencedor() ?? null);
    }
  }

  /** Retorna o campeão da série Melhor de 3 (quem atingiu 2 vitórias) ou `null` se em aberto. */
  public override verificarVencedor(): Personagem | null {
    return this._vencedorFinal;
  }

  private validarLutadores(): void {
    if (this._jogadorA.id === this._jogadorB.id) {
      throw new BatalhaInvalidaError('Não é possível iniciar um duelo com o mesmo personagem.');
    }
    if (!this._jogadorA.estaVivo() || !this._jogadorB.estaVivo()) {
      throw new JogadorDerrotadoError('Ambos os personagens precisam estar vivos para duelar.');
    }
  }

  private finalizarRoundAtual(vencedorRound: Personagem | null): void {
    if (vencedorRound?.id === this._jogadorA.id) {
      this._placarA += 1;
      this.registrarLog(
        `Round ${this._roundMelhorDe3} vencido por ${this._jogadorA.nome}! Placar: ${this._placarA} x ${this._placarB}.`,
      );
    } else if (vencedorRound?.id === this._jogadorB.id) {
      this._placarB += 1;
      this.registrarLog(
        `Round ${this._roundMelhorDe3} vencido por ${this._jogadorB.nome}! Placar: ${this._placarA} x ${this._placarB}.`,
      );
    } else {
      this.registrarLog(`Round ${this._roundMelhorDe3} terminou empatado.`);
    }

    // Restaura Vida e Escudo ao final de cada round
    this._jogadorA.restaurarVidaTotal();
    this._jogadorB.restaurarVidaTotal();
    this._emAndamento = false;

    if (this._placarA >= 2) {
      this._vencedorFinal = this._jogadorA;
      this._faseAtual = 'ENCERRADO';
      this.registrarLog(`🏆 ${this._jogadorA.nome} venceu o Duelo Melhor de 3 (${this._placarA} x ${this._placarB})!`);
    } else if (this._placarB >= 2) {
      this._vencedorFinal = this._jogadorB;
      this._faseAtual = 'ENCERRADO';
      this.registrarLog(`🏆 ${this._jogadorB.nome} venceu o Duelo Melhor de 3 (${this._placarA} x ${this._placarB})!`);
    } else {
      this._roundMelhorDe3 += 1;
      this._faseAtual = 'INTERVALO_ROUND';
      this.registrarLog(
        `Intervalo tático antes do Round ${this._roundMelhorDe3}: reordene suas 4 cartas se desejar.`,
      );
    }
  }
}
