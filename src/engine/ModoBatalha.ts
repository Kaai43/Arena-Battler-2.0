import { Personagem } from '../models/index.js';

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

  protected avancarTurno(): void {
    this._turnoAtual += 1;
  }

  protected reiniciarEstado(): void {
    this._logBatalha = [];
    this._turnoAtual = 0;
  }

  public registrarLog(mensagem: string): void {
    this._logBatalha.push(`[Turno ${this._turnoAtual}] ${mensagem}`);
  }

  public abstract iniciarBatalha(): void;

  public abstract executarTurno(): void;

  public abstract verificarVencedor(): Personagem | null;
}
