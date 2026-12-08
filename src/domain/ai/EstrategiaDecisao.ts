import { Personagem } from "../base/Personagem.js";
import { BatalhaInvalidaError, JogadorDerrotadoError } from "../errors/index.js";

export type TipoAcaoAutomatica =
  | "ATAQUE_BASICO"
  | "HABILIDADE_ESPECIAL"
  | "ACAO_DEFENSIVA_CURA";

export interface OpcaoPonderada {
  acao: TipoAcaoAutomatica;
  peso: number;
  motivo: string;
}

export interface DecisaoAutomatica {
  acao: TipoAcaoAutomatica;
  pesoEscolhido: number;
  pesoTotal: number;
  motivo: string;
  opcoesAvaliadas: OpcaoPonderada[];
}

/**
 * Motor de decisão tática com sorteio aleatório ponderado para combates automáticos.
 *
 * - **Responsabilidade:** Avaliar o estado do atacante e do alvo, atribuir pesos às ações válidas e sortear uma jogada.
 * - **Conceito de POO aplicado:** Encapsulamento (`_geradorAleatorio`) e Polimorfismo (consulta `tipoHabilidadeEspecial` sem `instanceof`).
 * - **Comportamento exclusivo:** Nunca sorteia habilidades que exijam energia quando o atacante não possui energia suficiente.
 */
export class EstrategiaDecisao {
  private readonly _geradorAleatorio: () => number;

  constructor(geradorAleatorio: () => number = Math.random) {
    this._geradorAleatorio = geradorAleatorio;
  }

  /**
   * Calcula os pesos táticos das ações disponíveis considerando vida, energia e perfil da classe.
   */
  avaliarOpcoes(atacante: Personagem, alvo: Personagem): OpcaoPonderada[] {
    if (!atacante.estaVivo()) {
      throw new JogadorDerrotadoError(
        `${atacante.nome} já foi derrotado e não pode escolher ação.`
      );
    }
    if (!alvo.estaVivo()) {
      throw new JogadorDerrotadoError(
        `${alvo.nome} já foi derrotado e não pode ser alvo de decisão.`
      );
    }
    if (atacante === alvo) {
      throw new BatalhaInvalidaError(
        "Atacante e alvo devem ser combatentes distintos na avaliação automática."
      );
    }

    const possuiEnergiaEspecial =
      atacante.energia >= atacante.custoHabilidadeEspecial;
    if (!possuiEnergiaEspecial) {
      return [
        {
          acao: "ATAQUE_BASICO",
          peso: 100,
          motivo: "Energia insuficiente para habilidade especial; ataque básico obrigatório.",
        },
      ];
    }

    const proporcaoVida = atacante.vida / atacante.vidaMaxima;

    if (atacante.tipoHabilidadeEspecial === "DEFENSIVA_CURA") {
      if (proporcaoVida < 0.4) {
        return [
          {
            acao: "ACAO_DEFENSIVA_CURA",
            peso: 70,
            motivo: "Vida crítica (< 40%): prioridade alta para cura/defesa.",
          },
          {
            acao: "ATAQUE_BASICO",
            peso: 30,
            motivo: "Pressão ofensiva secundária mesmo com vida baixa.",
          },
        ];
      }

      if (proporcaoVida < 0.75) {
        return [
          {
            acao: "ACAO_DEFENSIVA_CURA",
            peso: 45,
            motivo: "Vida moderada (< 75%): equilíbrio entre sustentação e ataque.",
          },
          {
            acao: "ATAQUE_BASICO",
            peso: 55,
            motivo: "Manter ritmo de dano enquanto a vida está controlada.",
          },
        ];
      }

      return [
        {
          acao: "ACAO_DEFENSIVA_CURA",
          peso: 20,
          motivo: "Vida alta (>= 75%): uso preventivo reduzido de suporte.",
        },
        {
          acao: "ATAQUE_BASICO",
          peso: 80,
          motivo: "Vida alta: priorizar avanço ofensivo.",
        },
      ];
    }

    if (
      proporcaoVida >= 0.4 &&
      atacante.energia >= atacante.custoHabilidadeEspecial * 2
    ) {
      return [
        {
          acao: "HABILIDADE_ESPECIAL",
          peso: 75,
          motivo: "Energia abundante e vida estável: prioridade para golpe especial.",
        },
        {
          acao: "ATAQUE_BASICO",
          peso: 25,
          motivo: "Alternativa básica para conservar parte da energia.",
        },
      ];
    }

    return [
      {
        acao: "HABILIDADE_ESPECIAL",
        peso: 55,
        motivo: "Energia disponível para habilidade ofensiva.",
      },
      {
        acao: "ATAQUE_BASICO",
        peso: 45,
        motivo: "Ataque básico para economizar energia restante.",
      },
    ];
  }

  /**
   * Realiza um sorteio aleatório ponderado entre as opções táticas válidas para o turno.
   */
  escolherAcao(atacante: Personagem, alvo: Personagem): DecisaoAutomatica {
    const opcoes = this.avaliarOpcoes(atacante, alvo);
    const pesoTotal = opcoes.reduce((soma, opcao) => soma + opcao.peso, 0);
    const valorBruto = this._geradorAleatorio();
    const sorteioNormalizado = Number.isFinite(valorBruto)
      ? Math.min(0.999999999, Math.max(0, valorBruto))
      : 0;
    const limiar = sorteioNormalizado * pesoTotal;

    let acumulado = 0;
    for (const opcao of opcoes) {
      acumulado += opcao.peso;
      if (limiar < acumulado) {
        return {
          acao: opcao.acao,
          pesoEscolhido: opcao.peso,
          pesoTotal,
          motivo: opcao.motivo,
          opcoesAvaliadas: opcoes,
        };
      }
    }

    const ultima = opcoes[opcoes.length - 1];
    return {
      acao: ultima.acao,
      pesoEscolhido: ultima.peso,
      pesoTotal,
      motivo: ultima.motivo,
      opcoesAvaliadas: opcoes,
    };
  }
}
