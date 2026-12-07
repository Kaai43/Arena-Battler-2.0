import { BatalhaInvalidaError, JogadorDerrotadoError } from '../errors/index.js';
import { Personagem } from '../models/index.js';
import { ModoBatalha } from './ModoBatalha.js';
import { SistemaOuro } from './SistemaOuro.js';

const CHAVE_RECORDE_SOBREVIVENCIA = 'arena_batalha_recorde_sobrevivencia_v1';

/**
 * Esqueleto do Modo Sobrevivência (fila crescente de Fantasmas com vida persistente).
 */
export class ModoSobrevivencia extends ModoBatalha {
  private readonly _jogador: Personagem;
  private readonly _filaOponentes: Personagem[];
  private readonly _sistemaOuro: SistemaOuro;
  private _rodadaAtual: number;
  private _emAndamento: boolean;

  constructor(
    jogador: Personagem,
    filaOponentes: Personagem[],
    sistemaOuro = new SistemaOuro(8),
    limiteTurnos = 30,
  ) {
    super(
      'Modo Sobrevivência',
      'Enfrente uma sequência de Fantasmas mantendo a vida entre rodadas para acumular Ouro e recorde.',
      limiteTurnos,
    );
    this._jogador = jogador;
    this._filaOponentes = [...filaOponentes];
    this._sistemaOuro = sistemaOuro;
    this._rodadaAtual = 0;
    this._emAndamento = false;
  }

  public get jogador(): Personagem {
    return this._jogador;
  }

  public get rodadaAtual(): number {
    return this._rodadaAtual;
  }

  public get totalRodadas(): number {
    return this._filaOponentes.length;
  }

  public get oponenteAtual(): Personagem | null {
    return this._filaOponentes[this._rodadaAtual] ?? null;
  }

  /** Valida jogador vivo e fila não vazia antes de iniciar a sequência de rodadas. */
  public override iniciarBatalha(): void {
    if (!this._jogador.estaVivo()) {
      throw new JogadorDerrotadoError('O jogador precisa estar vivo para iniciar a Sobrevivência.');
    }
    if (this._filaOponentes.length === 0) {
      throw new BatalhaInvalidaError(
        'O Modo Sobrevivência precisa de pelo menos um oponente na fila.',
      );
    }

    this.reiniciarEstado();
    this._rodadaAtual = 0;
    this._emAndamento = true;
    this.registrarLog(
      `Sobrevivência iniciada com ${this._filaOponentes.length} rodada(s). Oponente 1: ${this._filaOponentes[0].nome}.`,
    );
  }

  /** Executa um turno contra o Fantasma atual mantendo a vida do jogador entre rodadas. */
  public override executarTurno(): void {
    if (!this._emAndamento) {
      throw new BatalhaInvalidaError('O Modo Sobrevivência ainda não foi iniciado.');
    }

    const oponente = this.oponenteAtual;
    if (!oponente || !this._jogador.estaVivo()) {
      this._emAndamento = false;
      return;
    }

    this.avancarTurno();

    const [primeiro, segundo] =
      this._jogador.aceleracao >= oponente.aceleracao
        ? [this._jogador, oponente]
        : [oponente, this._jogador];

    const dano1 = primeiro.atacar(segundo);
    this.registrarLog(`Rodada ${this._rodadaAtual + 1}: ${primeiro.nome} causou ${dano1} em ${segundo.nome}.`);

    if (segundo.estaVivo()) {
      const dano2 = segundo.atacar(primeiro);
      this.registrarLog(`Rodada ${this._rodadaAtual + 1}: ${segundo.nome} causou ${dano2} em ${primeiro.nome}.`);
    }

    if (!oponente.estaVivo()) {
      const ouroGanho = this._sistemaOuro.concederRecompensaVitoria(
        this._jogador,
        1 + this._rodadaAtual * 0.25,
      );
      this._rodadaAtual += 1;
      ModoSobrevivencia.atualizarRecordeLocal(this._rodadaAtual);
      this.registrarLog(
        `Oponente derrotado! +${ouroGanho} de Ouro. Vida atual mantida: ${this._jogador.vida}/${this._jogador.vidaMaxima}.`,
      );

      if (this._rodadaAtual >= this._filaOponentes.length) {
        this.registrarLog('Todas as rodadas da Sobrevivência foram concluídas!');
        this._emAndamento = false;
      }
    } else if (!this._jogador.estaVivo() || this.turnoAtual >= this.limiteTurnos) {
      this.registrarLog(`Sobrevivência encerrada na rodada ${this._rodadaAtual + 1}.`);
      this._emAndamento = false;
    }
  }

  public override verificarVencedor(): Personagem | null {
    if (this._jogador.estaVivo() && this._rodadaAtual >= this._filaOponentes.length) {
      return this._jogador;
    }
    if (!this._jogador.estaVivo()) {
      return this.oponenteAtual;
    }
    return null;
  }

  /** Lê do `localStorage` o maior número de rodadas vencidas na Sobrevivência. */
  public static obterRecordeLocal(): number {
    if (typeof localStorage === 'undefined') {
      return 0;
    }
    const valor = Number(localStorage.getItem(CHAVE_RECORDE_SOBREVIVENCIA) ?? '0');
    return Number.isFinite(valor) ? valor : 0;
  }

  /** Salva no `localStorage` um novo recorde caso supere o anterior. */
  public static atualizarRecordeLocal(rodadasVencidas: number): void {
    if (typeof localStorage === 'undefined') {
      return;
    }
    const recordeAtual = ModoSobrevivencia.obterRecordeLocal();
    if (rodadasVencidas > recordeAtual) {
      localStorage.setItem(CHAVE_RECORDE_SOBREVIVENCIA, String(rodadasVencidas));
    }
  }
}
