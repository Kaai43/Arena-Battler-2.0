import { BatalhaInvalidaError } from "../errors/index.js";

/**
 * Classe abstrata base para todos os modos de jogo da Arena de Batalha 2.0.
 *
 * - **Responsabilidade:** Padronizar ciclo de vida, contagem de turnos e contrato de execução dos modos de batalha.
 * - **Conceito de POO aplicado:** Encapsulamento (`_nome`, `_turnoAtual`, `_finalizado`) e Abstração (`executarTurno`).
 * - **Comportamento exclusivo:** Garante que nenhum modo execute turnos após sua finalização ou com nome vazio.
 */
// ABSTRAÇÃO E POLIMORFISMO NOS MODOS DE BATALHA (Requisitos 2.1 e 2.5):
// Classe abstrata base herdada por ModoDuelo, ModoDueloPvP, ModoDungeon e ModoAutomatico.
// ZERO referência a DOM/HTML/CSS (separação estrita entre regras de negócio e interface).
export abstract class ModoBatalha {
  // ENCAPSULAMENTO: atributos privados/protegidos com prefixo `_`.
  private readonly _nome: string;
  private readonly _descricao: string;
  protected _turnoAtual = 0;
  protected _finalizado = false;

  constructor(nome: string, descricao: string) {
    if (!nome.trim()) {
      throw new BatalhaInvalidaError("O nome do modo de batalha não pode ser vazio.");
    }
    this._nome = nome.trim();
    this._descricao = descricao.trim();
  }

  get nome(): string {
    return this._nome;
  }

  get descricao(): string {
    return this._descricao;
  }

  get turnoAtual(): number {
    return this._turnoAtual;
  }

  get finalizado(): boolean {
    return this._finalizado;
  }

  /**
   * Garante que o modo ainda não foi encerrado antes de avançar um turno.
   */
  protected validarModoEmAndamento(): void {
    if (this._finalizado) {
      throw new BatalhaInvalidaError(
        `O modo "${this._nome}" já foi finalizado e não aceita novos turnos.`
      );
    }
  }

  /**
   * Executa um turno do modo de batalha e retorna um resumo textual do resultado.
   */
  abstract executarTurno(): string;
}
