import { JogadorDuplicadoError, JogadorNaoEncontradoError } from '../errors/index.js';
import { Personagem } from '../models/index.js';

/**
 * Repositório em memória de personagens cadastrados (usado no Modo Duelo 1v1).
 * Garante unicidade de ID e nome lançando `JogadorDuplicadoError`.
 */
export class RegistroJogadores {
  private readonly _jogadores: Map<string, Personagem>;

  constructor() {
    this._jogadores = new Map<string, Personagem>();
  }

  /** Cadastra um novo personagem; lança `JogadorDuplicadoError` se ID ou nome já existir. */
  public cadastrar(personagem: Personagem): void {
    if (this._jogadores.has(personagem.id)) {
      throw new JogadorDuplicadoError(
        `Já existe um personagem cadastrado com o ID "${personagem.id}".`,
      );
    }

    const nomeNormalizado = personagem.nome.trim().toLowerCase();
    for (const existente of this._jogadores.values()) {
      if (existente.nome.trim().toLowerCase() === nomeNormalizado) {
        throw new JogadorDuplicadoError(
          `Já existe um personagem cadastrado com o nome "${personagem.nome}".`,
        );
      }
    }

    this._jogadores.set(personagem.id, personagem);
  }

  /** Busca um personagem pelo ID; lança `JogadorNaoEncontradoError` caso não exista. */
  public buscarPorId(id: string): Personagem {
    const encontrado = this._jogadores.get(id.trim());
    if (!encontrado) {
      throw new JogadorNaoEncontradoError(`Personagem com ID "${id}" não foi encontrado.`);
    }
    return encontrado;
  }

  /** Lista todos os personagens atualmente cadastrados. */
  public listarTodos(): Personagem[] {
    return [...this._jogadores.values()];
  }

  /** Remove um personagem pelo ID. */
  public remover(id: string): boolean {
    return this._jogadores.delete(id.trim());
  }

  /** Limpa todos os cadastros. */
  public limpar(): void {
    this._jogadores.clear();
  }
}
