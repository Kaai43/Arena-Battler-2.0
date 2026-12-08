import { BatalhaInvalidaError, JogadorDerrotadoError } from '../errors/index.js';
import { CONFIG_ARENA, Item, Personagem } from '../models/index.js';
import { ModoBatalha } from './ModoBatalha.js';
import { MotorBatalhaTicks, OpcoesMotorTicks, ResultadoTick } from './MotorBatalhaTicks.js';
import { SistemaOuro } from './SistemaOuro.js';

const CHAVE_RECORDE_SOBREVIVENCIA = 'arena_batalha_recorde_sobrevivencia_v1';
const CHAVE_RANKING_SOBREVIVENCIA = 'arena_batalha_ranking_sobrevivencia_v1';

export interface EntradaRankingSobrevivencia {
  readonly nome: string;
  readonly classe: string;
  readonly vitorias: number;
  readonly dataIso: string;
}

/**
 * Modo Sobrevivência (fila crescente de adversários com recuperação parcial de vida).
 * Executa cada onda via `MotorBatalhaTicks` e mantém Ranking Top 5 no `localStorage`.
 */
export class ModoSobrevivencia extends ModoBatalha {
  private readonly _jogador: Personagem;
  private readonly _filaOponentes: Personagem[];
  private readonly _sistemaOuro: SistemaOuro;
  private readonly _itensJogador: readonly { instanciaId: string; item: Item }[];
  private readonly _opcoesTicks: OpcoesMotorTicks;
  private _rodadaAtual: number;
  private _emAndamento: boolean;

  constructor(
    jogador: Personagem,
    filaOponentes: Personagem[],
    sistemaOuro = new SistemaOuro(5),
    limiteTurnos = 30,
    itensJogador: readonly { instanciaId: string; item: Item }[] = [],
    opcoesTicks: OpcoesMotorTicks = {},
  ) {
    super(
      'Modo Sobrevivência',
      'Enfrente uma sequência de Fantasmas mantendo vida parcial entre rodadas e registre seu nome no Ranking.',
      limiteTurnos,
    );
    this._jogador = jogador;
    this._filaOponentes = [...filaOponentes];
    this._sistemaOuro = sistemaOuro;
    this._itensJogador = [...itensJogador];
    this._opcoesTicks = opcoesTicks;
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

  public override iniciarBatalha(): void {
    if (!this._jogador.estaVivo()) {
      throw new JogadorDerrotadoError(
        'O jogador precisa estar vivo para iniciar a Sobrevivência.',
      );
    }
    if (this._filaOponentes.length === 0) {
      throw new BatalhaInvalidaError(
        'O Modo Sobrevivência precisa de pelo menos um oponente na fila.',
      );
    }

    this.reiniciarEstado();
    this._rodadaAtual = 0;
    this._emAndamento = true;
    this.prepararMotorDaOndaAtual();
    this.registrarLog(
      `Sobrevivência iniciada com ${this._filaOponentes.length} onda(s). Oponente 1: ${this._filaOponentes[0].nome}.`,
    );
  }

  private prepararMotorDaOndaAtual(): void {
    const oponente = this.oponenteAtual;
    if (!oponente) {
      this.definirMotorTicks(null);
      return;
    }
    this.definirMotorTicks(
      new MotorBatalhaTicks(
        this._jogador,
        this._itensJogador,
        oponente,
        [],
        this._opcoesTicks,
      ),
    );
  }

  public override avancarTick(deltaSegundos = 0.1): ResultadoTick | null {
    if (!this._emAndamento || !this.motorTicks) {
      throw new BatalhaInvalidaError('O Modo Sobrevivência ainda não foi iniciado.');
    }

    const res = super.avancarTick(deltaSegundos);
    if (res?.encerrada) {
      if (this._jogador.estaVivo()) {
        const ouroGanho = this._sistemaOuro.concederRecompensaVitoria(
          this._jogador,
          1 + this._rodadaAtual * 0.25,
        );
        this._rodadaAtual += 1;
        ModoSobrevivencia.atualizarRecordeLocal(this._rodadaAtual);
        ModoSobrevivencia.registrarNoRankingLocal({
          nome: this._jogador.nome,
          classe: this._jogador.classe,
          vitorias: this._rodadaAtual,
          dataIso: new Date().toISOString().slice(0, 10),
        });
        this._jogador.recuperarVidaParcial(CONFIG_ARENA.ciclo.recuperacaoParcialSobrevivencia);
        this.registrarLog(
          `Onda vencida! +${ouroGanho}g. Vida após recuperação parcial: ${this._jogador.vida}/${this._jogador.vidaMaxima}.`,
        );

        if (this._rodadaAtual >= this._filaOponentes.length) {
          this.registrarLog('Todas as ondas da Sobrevivência foram vencidas!');
          this._emAndamento = false;
        } else {
          this.prepararMotorDaOndaAtual();
        }
      } else {
        this.registrarLog(`Sobrevivência encerrada na onda ${this._rodadaAtual + 1}.`);
        this._emAndamento = false;
      }
    }

    return res;
  }

  public override executarTurno(): void {
    if (!this._emAndamento) {
      throw new BatalhaInvalidaError('O Modo Sobrevivência ainda não foi iniciado.');
    }
    this.avancarTurno();
    this.avancarTick(1.0);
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

  public static obterRecordeLocal(): number {
    if (typeof localStorage === 'undefined') return 0;
    try {
      const valor = Number(localStorage.getItem(CHAVE_RECORDE_SOBREVIVENCIA) ?? '0');
      return Number.isFinite(valor) ? valor : 0;
    } catch {
      return 0;
    }
  }

  public static atualizarRecordeLocal(rodadasVencidas: number): void {
    if (typeof localStorage === 'undefined') return;
    try {
      const recordeAtual = ModoSobrevivencia.obterRecordeLocal();
      if (rodadasVencidas > recordeAtual) {
        localStorage.setItem(CHAVE_RECORDE_SOBREVIVENCIA, String(rodadasVencidas));
      }
    } catch {
      // Protege modo privado
    }
  }

  /** Retorna o Top 5 do Ranking de Sobrevivência salvo no `localStorage`. */
  public static obterRankingLocal(): EntradaRankingSobrevivencia[] {
    if (typeof localStorage === 'undefined') return [];
    try {
      const bruto = localStorage.getItem(CHAVE_RANKING_SOBREVIVENCIA);
      if (!bruto) return [];
      const dados = JSON.parse(bruto) as EntradaRankingSobrevivencia[];
      return Array.isArray(dados) ? dados : [];
    } catch {
      return [];
    }
  }

  /** Registra uma pontuação no Ranking Top 5 de Sobrevivência (ordenado por vitórias). */
  public static registrarNoRankingLocal(entrada: EntradaRankingSobrevivencia): EntradaRankingSobrevivencia[] {
    const lista = ModoSobrevivencia.obterRankingLocal();
    const existente = lista.find(
      (e) => e.nome === entrada.nome && e.classe === entrada.classe && e.dataIso === entrada.dataIso,
    );
    if (existente) {
      if (entrada.vitorias > existente.vitorias) {
        const atualizada = lista
          .map((e) => (e === existente ? entrada : e))
          .sort((a, b) => b.vitorias - a.vitorias)
          .slice(0, 5);
        ModoSobrevivencia.salvarRankingLocal(atualizada);
        return atualizada;
      }
      return lista;
    }

    const novaLista = [...lista, entrada]
      .sort((a, b) => b.vitorias - a.vitorias)
      .slice(0, 5);
    ModoSobrevivencia.salvarRankingLocal(novaLista);
    return novaLista;
  }

  private static salvarRankingLocal(lista: EntradaRankingSobrevivencia[]): void {
    if (typeof localStorage === 'undefined') return;
    try {
      localStorage.setItem(CHAVE_RANKING_SOBREVIVENCIA, JSON.stringify(lista));
    } catch {
      // Protege modo privado
    }
  }
}
