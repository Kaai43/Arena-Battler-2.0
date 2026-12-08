/**
 * Jogador de duelo: composição de um personagem com suas habilidades equipadas.
 *
 * Toda a validação de criação fica aqui; a interface apenas exibe a mensagem
 * de `CriacaoInvalidaError`.
 */

import { CONFIG } from '../personagens/nucleo/Config';
import type { Habilidade } from '../personagens/nucleo/Habilidade';
import type { Personagem } from '../personagens/nucleo/Personagem';
import type {
  Atributo,
  ClasseDePersonagem,
} from '../personagens/nucleo/Tipos';
import { REGISTRO_DE_CLASSES } from '../personagens/classes/personagens';
import { CriacaoInvalidaError } from './excecoes/CriacaoInvalidaError';

/** Dados informados pela interface para criar um jogador. */
export interface DadosDeCriacao {
  readonly nome: string;
  readonly classe: ClasseDePersonagem;
  /** Pontos adicionados em cada atributo (não o valor final). */
  readonly pontos: Readonly<Record<Atributo, number>>;
  /** Nomes das habilidades equipadas. */
  readonly habilidades: readonly string[];
}

/** Um dos dois participantes do duelo local. */
export class JogadorDeDuelo {
  private constructor(
    private readonly numeroInterno: 1 | 2,
    private readonly personagemInterno: Personagem,
    private readonly habilidadesInternas: readonly Habilidade[],
  ) {}

  /**
   * Valida e normaliza o nome do personagem.
   * Lança `CriacaoInvalidaError` quando vazio ou acima do limite.
   */
  public static validarNome(nome: string): string {
    const normalizado = nome.trim();
    if (normalizado.length === 0) {
      throw new CriacaoInvalidaError('O nome do personagem é obrigatório.');
    }
    if (normalizado.length > CONFIG.duelo.tamanhoMaximoDoNome) {
      throw new CriacaoInvalidaError(
        `O nome deve ter no máximo ${CONFIG.duelo.tamanhoMaximoDoNome} caracteres.`,
      );
    }
    return normalizado;
  }

  /**
   * Valida os dados e cria o personagem no nível configurado para o duelo.
   * Lança `CriacaoInvalidaError` em qualquer inconsistência.
   */
  public static criar(numero: 1 | 2, dados: DadosDeCriacao): JogadorDeDuelo {
    const nome = JogadorDeDuelo.validarNome(dados.nome);

    const metadados = REGISTRO_DE_CLASSES[dados.classe];
    if (metadados === undefined) {
      throw new CriacaoInvalidaError(
        `Classe desconhecida: ${String(dados.classe)}.`,
      );
    }

    const personagem = metadados.criar(nome, CONFIG.duelo.nivelInicial);
    JogadorDeDuelo.distribuirPontos(personagem, dados.pontos);

    const habilidades = JogadorDeDuelo.resolverHabilidades(
      personagem,
      dados.habilidades,
    );
    return new JogadorDeDuelo(numero, personagem, habilidades);
  }

  /** Número do jogador (1 ou 2). */
  public get numero(): 1 | 2 {
    return this.numeroInterno;
  }

  /** Personagem criado. */
  public get personagem(): Personagem {
    return this.personagemInterno;
  }

  /** Cópia imutável das habilidades equipadas. */
  public get habilidadesEquipadas(): readonly Habilidade[] {
    return this.habilidadesInternas;
  }

  /** Valida e aplica a distribuição de pontos. */
  private static distribuirPontos(
    personagem: Personagem,
    pontos: Readonly<Record<Atributo, number>>,
  ): void {
    const valores = Object.entries(pontos) as readonly [
      Atributo,
      number,
    ][];
    let soma = 0;

    for (const [atributo, quantidade] of valores) {
      if (!Number.isInteger(quantidade) || quantidade < 0) {
        throw new CriacaoInvalidaError(
          `A quantidade de pontos em ${atributo} deve ser um inteiro não negativo.`,
        );
      }
      soma += quantidade;
    }

    if (soma !== personagem.pontosDisponiveis) {
      throw new CriacaoInvalidaError(
        `Distribua exatamente ${personagem.pontosDisponiveis} pontos (recebido: ${soma}).`,
      );
    }

    for (const [atributo, quantidade] of valores) {
      if (quantidade > 0) {
        personagem.distribuirPontos(atributo, quantidade);
      }
    }
  }

  /** Garante exatamente N habilidades conhecidas e desbloqueadas. */
  private static resolverHabilidades(
    personagem: Personagem,
    nomes: readonly string[],
  ): readonly Habilidade[] {
    const limite = CONFIG.duelo.habilidadesEquipadas;
    if (nomes.length !== limite) {
      throw new CriacaoInvalidaError(
        `Escolha exatamente ${limite} habilidades (recebido: ${nomes.length}).`,
      );
    }

    const unicos = new Set(nomes);
    if (unicos.size !== nomes.length) {
      throw new CriacaoInvalidaError(
        'Não é permitido equipar a mesma habilidade duas vezes.',
      );
    }

    const equipadas: Habilidade[] = [];
    for (const nome of nomes) {
      const habilidade = personagem.habilidades.find(
        (candidata) => candidata.nome === nome,
      );
      if (habilidade === undefined) {
        throw new CriacaoInvalidaError(
          `A habilidade "${nome}" não pertence à classe ${personagem.classe}.`,
        );
      }
      if (!habilidade.desbloqueada(personagem)) {
        throw new CriacaoInvalidaError(
          `A habilidade "${nome}" ainda não está desbloqueada no nível ${personagem.nivel}.`,
        );
      }
      equipadas.push(habilidade);
    }

    return Object.freeze(equipadas);
  }
}
