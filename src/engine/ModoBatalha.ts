import { Personagem } from '../models/index.js';

/**
 * Classe base abstrata para todos os modos de batalha (polimorfismo).
 * Mantém o contador de turnos, limite de segurança e histórico de logs.
 */
export abstract class ModoBatalha {
  private readonly _nome: string;
  private readonly _descricao: string;
  private _logBatalha: string[];
  private _turnoAtual: number;
  private readonly _limiteTurnos: number;

  protected constructor(nome: string, descricao: string, limiteTurnos = 30) {
    this._nome = nome;
    this._descricao = descricao;
    this._logBatalha = [];
    this._turnoAtual = 0;
    this._limiteTurnos = Math.max(1, Math.floor(limiteTurnos));
  }

  public get nome(): string {
    return this._nome;
  }

  public get descricao(): string {
    return this._descricao;
  }

  public get logBatalha(): readonly string[] {
    return [...this._logBatalha];
  }

  public get turnoAtual(): number {
    return this._turnoAtual;
  }

  public get limiteTurnos(): number {
    return this._limiteTurnos;
  }

  /** Incrementa o contador de turno atual da batalha. */
  protected avancarTurno(): void {
    this._turnoAtual += 1;
  }

  /** Zera logs e contador de turnos antes de iniciar uma nova luta. */
  protected reiniciarEstado(): void {
    this._logBatalha = [];
    this._turnoAtual = 0;
  }

  /** Registra uma linha no histórico da batalha prefixada com o número do turno. */
  public registrarLog(mensagem: string): void {
    this._logBatalha.push(`[Turno ${this._turnoAtual}] ${mensagem}`);
  }

  /** Valida participantes e prepara o estado inicial da batalha. */
  public abstract iniciarBatalha(): void;

  /** Executa um turno completo conforme as regras do modo concreto. */
  public abstract executarTurno(): void;

  /** Retorna o vencedor atual ou `null` caso a luta ainda esteja em andamento/empate. */
  public abstract verificarVencedor(): Personagem | null;
}
