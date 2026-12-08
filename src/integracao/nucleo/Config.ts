/**
 * Configuração central de balanceamento.
 *
 * TODOS os números ajustáveis do jogo ficam aqui. As classes de personagem
 * consultam estas constantes e funções, nunca espalham "números mágicos".
 */

import { Atributo, ClasseDePersonagem } from './Tipos.js';
import type { RequisitoDeDesbloqueio } from './Tipos.js';

export const CONFIG = {
  // --- Progressão ---------------------------------------------------------
  nivelMaximo: 50,
  pontosPorNivel: 5,
  crescimentoPorNivel: 0.04,
  recuperacaoAoSubirNivel: 0.25,
  xpBase: 100,
  xpExpoente: 1.5,

  /** Níveis que concedem redução de cooldown e custo de mana. */
  marcosDeNivel: [10, 20, 30, 40] as readonly number[],
  reducaoDeCustoPorMarco: 0.1,
  reducaoDeCooldownPorMarco: 1,

  // --- Fórmulas gerais ----------------------------------------------------
  vidaBase: 40,
  vidaPorVitalidade: 8,
  vidaPorNivel: 6,
  manaBase: 10,
  manaPorFoco: 6,
  manaPorNivel: 2,
  ataqueFisicoPorForca: 2,
  ataqueMagicoPorFoco: 2,
  ataquePorNivel: 1,
  defesaFisicaPorResistencia: 1.5,
  defesaFisicaPorVitalidade: 0.5,
  defesaMagicaPorFoco: 0.5,
  defesaMagicaPorResistencia: 1,
  divisorDeReducaoDeDano: 50,
  esquivaPorAgilidade: 0.01,
  precisaoBase: 0.75,
  precisaoPorAgilidade: 0.02,
  chanceAcertoMinima: 0.05,
  chanceAcertoMaxima: 0.99,
  criticoBase: 0.05,
  criticoPorAgilidade: 0.005,
  multiplicadorCriticoBase: 1.5,
  carismaPorPonto: 0.03,
  danoMinimo: 1,

  // --- Economia -----------------------------------------------------------
  economia: {
    /** Ouro inicial padrão de quem não sobrescreve a classe. */
    ouroInicial: 40,
  },

  // --- Duelo local --------------------------------------------------------
  duelo: {
    /** Nível dos dois personagens; (5 - 1) * 5 = 20 pontos para distribuir. */
    nivelInicial: 5,
    /** Quantidade exata de habilidades que cada jogador leva. */
    habilidadesEquipadas: 3,
    /** Limite de caracteres do nome do personagem. */
    tamanhoMaximoDoNome: 20,
  },

  // --- Unlocks ------------------------------------------------------------
  /** Todas as seis classes ficam disponíveis desde o início. */
  requisitosDeDesbloqueio: {
    [ClasseDePersonagem.BARBARO]: [],
    [ClasseDePersonagem.PALADINO]: [],
    [ClasseDePersonagem.ARQUEIRO]: [],
    [ClasseDePersonagem.ALQUIMISTA]: [],
    [ClasseDePersonagem.INVOCADOR]: [],
    [ClasseDePersonagem.VAMPIRO]: [],
  } satisfies Readonly<
    Record<ClasseDePersonagem, readonly RequisitoDeDesbloqueio[]>
  >,

  // --- Regras transversais de controle ------------------------------------
  controle: {
    /** Turnos de imunidade concedidos após o fim de um controle. */
    imunidadePosControle: 1,
    /** Bônus de dano ao quebrar Congelado com fogo/físico. */
    bonusDanoQuebraGelo: 0.3,
  },

  // --- Arqueiro -----------------------------------------------------------
  arqueiro: {
    tiroCritico: {
      cooldown: 3,
      multiplicadorDeAtaque: 0.9,
      danoBase: 5,
      bonusDeChanceCritica: 0.35,
      multiplicadorCriticoBase: 2.0,
      bonusPorAlvoExtra: 0.2,
      bonusMaximoPorAlvos: 0.6,
      bonusSeMantiverDistancia: 0.3,
    },
    ataqueRapido: {
      chancePorAceleracao: 0.01,
      chanceMaxima: 0.35,
      multiplicadorCritico: 2.0,
      bonusDeChanceCritica: 0.1,
    },
    chuvaDeFlechas: {
      cooldown: 4,
      nivelMinimo: 3,
      multiplicadorDeAtaque: 0.6,
      danoBase: 0,
      duracaoLentidao: 1,
      reducaoDeAgilidade: 0.35,
    },
    miraAfiada: {
      cooldown: 5,
      nivelMinimo: 4,
      duracao: 2,
    },
    recuoAgil: {
      cooldown: 4,
      nivelMinimo: 4,
      bonusDeEsquiva: 0.25,
      duracao: 1,
    },
    armadilha: {
      cooldown: 6,
      nivelMinimo: 6,
      duracaoImobilizado: 1,
      multiplicadorDeDanoRecebido: 1.3,
      duracaoModificador: 2,
    },
  },

  // --- Alquimista ---------------------------------------------------------
  alquimista: {
    municaoInicial: 6,
    frascoAcido: {
      municao: 1,
      cooldown: 2,
      multiplicadorDeAtaque: 0.9,
      danoBase: 4,
      multiplicadorDeDanoRecebido: 1.2,
      duracao: 2,
    },
    bombaDeFumaca: {
      municao: 2,
      cooldown: 4,
      nivelMinimo: 2,
      multiplicadorDeAtaque: 0.6,
      danoBase: 2,
      venenoPotencia: 4,
      venenoDuracao: 3,
    },
    elixirRestaurador: {
      municao: 1,
      cooldown: 4,
      nivelMinimo: 2,
      multiplicadorDeFoco: 0.8,
      multiplicadorDeCarisma: 0.4,
      curaBase: 6,
      bonusModoSolo: 1.1,
      regeneracaoPotencia: 3,
      regeneracaoDuracao: 2,
    },
    catalisadorVolatil: {
      municao: 1,
      cooldown: 5,
      nivelMinimo: 4,
      multiplicadorDeDano: 1,
    },
    pocaoDeVigor: {
      municao: 2,
      cooldown: 7,
      nivelMinimo: 5,
      duracao: 3,
      bonusDeDano: 0.25,
      bonusDeEsquiva: 0.15,
    },
  },

  // --- Invocador ----------------------------------------------------------
  invocador: {
    regeneracaoDeManaPorTurno: 0.04,
    limiteDeCriaturas: 3,
    bonusDeDanoPorCriatura: 0.12,
    invocarEspirito: {
      custoDeMana: 10,
      cooldown: 3,
      multiplicadorDeAtaque: 0.8,
      danoBase: 6,
      duracao: 4,
      vidaBase: 24,
    },
    invocarGuardiao: {
      custoDeMana: 12,
      cooldown: 4,
      duracao: 4,
      vidaBase: 40,
      absorcaoPorTurno: 12,
    },
    eloEspiritual: {
      custoDeMana: 14,
      cooldown: 5,
      nivelMinimo: 4,
      curaPorCriatura: 8,
      bonusDePoder: 0.2,
      duracaoExtra: 1,
      barreiraSolo: 0.25,
    },
    investidaAstral: {
      custoDeMana: 10,
      cooldown: 3,
      nivelMinimo: 2,
      multiplicadorDeAtaque: 0.6,
      danoBase: 4,
      duracaoLentidao: 2,
    },
    convergenciaPlanar: {
      custoDeMana: 24,
      cooldown: 7,
      nivelMinimo: 6,
      multiplicadorDeAtaque: 0.9,
      danoBase: 8,
      bonusPorCriatura: 0.25,
      chanceDeAtordoar: 0.5,
    },
  },

  // --- Bárbaro ------------------------------------------------------------
  barbaro: {
    furia: {
      /** Bônus de dano máximo quando a vida chega a zero (na prática, 1 PV). */
      bonusMaximo: 0.5,
      /** Bônus adicional quando a vida está abaixo do limiar. */
      bonusAbaixoDeMetade: 0.15,
      limiarDeVida: 0.5,
    },
    berserk: {
      cooldown: 8,
      duracao: 4,
      multiplicadorDeForcaPorVitalidade: 0.05,
      fracaoDeVidaPorDanoCausado: 0.15,
      reducaoDoCustoPorNivel: 0.005,
      vidaMinimaGarantida: 1,
    },
    golpeDevastador: {
      cooldown: 7,
      nivelMinimo: 3,
      multiplicadorDeAtaque: 2.5,
      danoBase: 0,
      fracaoDeVidaAtualComoCusto: 0.1,
      vidaMinimaGarantida: 1,
    },
    gritoIntimidador: {
      cooldown: 8,
      nivelMinimo: 5,
      duracao: 2,
      multiplicadorDeDanoCausado: 0.8,
    },
    sedeDeSangue: {
      cooldown: 9,
      nivelMinimo: 7,
      duracao: 3,
      fracaoDeCura: 0.1,
    },
  },

  // --- Paladino -----------------------------------------------------------
  paladino: {
    economia: {
      ouroInicial: 80,
      custoEmOuroPorPontoDeEscudo: 2,
      custoEmOuroPorPontoDeVidaMaxima: 5,
      escudoMaximoDoPaladino: 200,
    },
    protecaoDivina: {
      cooldown: 6,
      duracao: 3,
      reducaoDeDano: 0.6,
      reducaoPorNivel: 0.005,
      reducaoMaxima: 0.8,
      capacidadePorResistencia: 5,
      capacidadePorNivel: 10,
    },
    marteloDaJustica: {
      cooldown: 4,
      nivelMinimo: 3,
      multiplicadorDeAtaque: 0.6,
      multiplicadorDeResistencia: 0.5,
      danoBase: 0,
      chanceDeAtordoar: 0.3,
    },
    provocar: {
      cooldown: 5,
      nivelMinimo: 4,
      duracao: 2,
      reducaoDeDano: 0.1,
    },
    retribuicao: {
      nivelMinimo: 6,
      fracaoRefletida: 0.2,
    },
    imposicaoDeMaos: {
      cooldown: 8,
      nivelMinimo: 5,
      fracaoDaVidaMaximaDoPaladino: 0.2,
    },
  },

  // --- Vampiro ------------------------------------------------------------
  vampiro: {
    regeneracaoDeManaPorTurno: 0.02,
    /** Fração do dano do ataque básico convertida em vida. */
    drenoBasico: 0.25,
    mordidaVampirica: {
      cooldown: 2,
      multiplicadorDeAtaque: 1.0,
      danoBase: 4,
      dreno: 0.35,
      bonusContraSangramento: 0.2,
    },
    garrasDilacerantes: {
      cooldown: 3,
      multiplicadorDeAtaque: 0.8,
      danoBase: 3,
      sangramentoPotencia: 4,
      sangramentoDuracao: 3,
    },
    formaDeNevoa: {
      cooldown: 6,
      nivelMinimo: 4,
      duracao: 2,
      bonusDeEsquiva: 0.25,
      reducaoDeDanoFisico: 0.3,
      reducaoDeDanoCausado: 0.25,
    },
    pactoDeSangue: {
      cooldown: 8,
      nivelMinimo: 5,
      fracaoDeVida: 0.15,
      vidaMinima: 1,
      manaRestaurada: 0.25,
      duracao: 3,
      bonusDeDano: 0.2,
    },
    banqueteCarmesim: {
      custoDeMana: 16,
      cooldown: 6,
      nivelMinimo: 6,
      multiplicadorDeAtaque: 0.7,
      danoBase: 5,
      sangramentoPotencia: 3,
      sangramentoDuracao: 2,
      dreno: 0.3,
    },
  },
} as const;

// ---------------------------------------------------------------------------
// Escala descritiva e status base (nível 1)
// ---------------------------------------------------------------------------

/** Escala descritiva -> valor numérico usada pela tabela de status. */
export const ESCALA_DESCRITIVA = Object.freeze({
  NENHUM: 0,
  QUASE_NADA: 1,
  MUITO_BAIXO: 2,
  BAIXO: 3,
  MEDIO: 5,
  UM_POUCO_ALTO: 6,
  ALTO: 7,
  MUITO_ALTO: 9,
  ALTISSIMO: 11,
});

// Apelido curto apenas para deixar as tabelas de status abaixo mais legíveis.
const E = ESCALA_DESCRITIVA;

/**
 * Valores derivados da tabela da especificação. Atributos que a classe não
 * utiliza ficam com 0 e são rejeitados por distribuirPontos/atributo.
 */
export const STATUS_BASE: Readonly<
  Record<ClasseDePersonagem, Readonly<Record<Atributo, number>>>
> = Object.freeze({
  [ClasseDePersonagem.BARBARO]: Object.freeze({
    [Atributo.FORCA]: E.MUITO_ALTO,
    [Atributo.AGILIDADE]: E.MEDIO,
    [Atributo.RESISTENCIA]: E.NENHUM,
    [Atributo.VITALIDADE]: E.MUITO_ALTO,
    [Atributo.INTELIGENCIA]: E.BAIXO,
    [Atributo.CARISMA]: E.BAIXO,
  }),
  [ClasseDePersonagem.PALADINO]: Object.freeze({
    [Atributo.FORCA]: E.ALTO,
    [Atributo.AGILIDADE]: E.QUASE_NADA,
    [Atributo.RESISTENCIA]: E.ALTISSIMO,
    [Atributo.VITALIDADE]: E.MEDIO,
    [Atributo.INTELIGENCIA]: E.MEDIO,
    [Atributo.CARISMA]: E.MEDIO,
  }),
  [ClasseDePersonagem.ARQUEIRO]: Object.freeze({
    [Atributo.FORCA]: E.MEDIO,
    [Atributo.AGILIDADE]: E.MUITO_ALTO,
    [Atributo.RESISTENCIA]: E.BAIXO,
    [Atributo.VITALIDADE]: E.BAIXO,
    [Atributo.INTELIGENCIA]: E.BAIXO,
    [Atributo.CARISMA]: E.BAIXO,
  }),
  [ClasseDePersonagem.ALQUIMISTA]: Object.freeze({
    [Atributo.FORCA]: E.BAIXO,
    [Atributo.AGILIDADE]: E.MEDIO,
    [Atributo.RESISTENCIA]: E.BAIXO,
    [Atributo.VITALIDADE]: E.BAIXO,
    [Atributo.INTELIGENCIA]: E.ALTO,
    [Atributo.CARISMA]: E.MEDIO,
  }),
  [ClasseDePersonagem.INVOCADOR]: Object.freeze({
    [Atributo.FORCA]: E.QUASE_NADA,
    [Atributo.AGILIDADE]: E.BAIXO,
    [Atributo.RESISTENCIA]: E.QUASE_NADA,
    [Atributo.VITALIDADE]: E.BAIXO,
    [Atributo.INTELIGENCIA]: E.ALTO,
    [Atributo.CARISMA]: E.MEDIO,
  }),
  [ClasseDePersonagem.VAMPIRO]: Object.freeze({
    [Atributo.FORCA]: E.ALTO,
    [Atributo.AGILIDADE]: E.ALTO,
    [Atributo.RESISTENCIA]: E.BAIXO,
    [Atributo.VITALIDADE]: E.MEDIO,
    [Atributo.INTELIGENCIA]: E.MEDIO,
    [Atributo.CARISMA]: E.BAIXO,
  }),
});

// ---------------------------------------------------------------------------
// Funções de fórmula
// ---------------------------------------------------------------------------

/**
 * Mantém um número dentro do intervalo [minimo, maximo].
 * Usado em chances e níveis para evitar valores fora do esperado.
 */
export function limitar(valor: number, minimo: number, maximo: number): number {
  return Math.min(maximo, Math.max(minimo, valor));
}

/** Eficiência de habilidades: 1 no nível 1, crescendo linearmente. */
export function eficienciaHabilidade(nivel: number): number {
  return 1 + (Math.max(1, nivel) - 1) * CONFIG.crescimentoPorNivel;
}

/** Quantidade de marcos de nível já atingidos. */
export function marcosAtingidos(nivel: number): number {
  return CONFIG.marcosDeNivel.filter((marco) => nivel >= marco).length;
}

/**
 * Vida máxima a partir da vitalidade e do nível.
 * A vitalidade é multiplicada por um peso fixo e o nível soma um bônus plano.
 */
export function calcularPontosDeVidaMaximos(
  vitalidade: number,
  nivel: number,
): number {
  return (
    CONFIG.vidaBase +
    vitalidade * CONFIG.vidaPorVitalidade +
    (nivel - 1) * CONFIG.vidaPorNivel
  );
}

/** Mana máxima a partir do atributo de foco e do nível. */
export function calcularManaMaxima(foco: number, nivel: number): number {
  return (
    CONFIG.manaBase +
    foco * CONFIG.manaPorFoco +
    (nivel - 1) * CONFIG.manaPorNivel
  );
}

/** Ataque físico: FORÇA multiplicada por um peso, mais um bônus por nível. */
export function calcularAtaqueFisico(forca: number, nivel: number): number {
  return forca * CONFIG.ataqueFisicoPorForca + nivel * CONFIG.ataquePorNivel;
}

/** Ataque mágico: atributo de foco multiplicado por um peso, mais nível. */
export function calcularAtaqueMagico(foco: number, nivel: number): number {
  return foco * CONFIG.ataqueMagicoPorFoco + nivel * CONFIG.ataquePorNivel;
}

/** Defesa física: contribuição da resistência e da vitalidade. */
export function calcularDefesaFisica(
  resistencia: number,
  vitalidade: number,
): number {
  return (
    resistencia * CONFIG.defesaFisicaPorResistencia +
    vitalidade * CONFIG.defesaFisicaPorVitalidade
  );
}

/** Defesa mágica: contribuição do foco mágico e da resistência. */
export function calcularDefesaMagica(
  foco: number,
  resistencia: number,
): number {
  return (
    foco * CONFIG.defesaMagicaPorFoco +
    resistencia * CONFIG.defesaMagicaPorResistencia
  );
}

/**
 * Converte defesa em fração de redução de dano.
 * A fórmula tem retornos decrescentes: cada ponto de defesa reduz menos que o
 * anterior, evitando imunidade total.
 */
export function calcularReducaoPercentual(defesa: number): number {
  if (defesa <= 0) return 0;
  return defesa / (defesa + CONFIG.divisorDeReducaoDeDano);
}

/** Esquiva como fração, a partir da agilidade. */
export function calcularEsquiva(agilidade: number): number {
  return Math.max(0, agilidade) * CONFIG.esquivaPorAgilidade;
}

/**
 * Chance de acerto do atacante contra a esquiva do alvo.
 * O resultado é sempre limitado entre o mínimo e o máximo configurados.
 */
export function calcularChanceDeAcerto(
  agilidadeAtacante: number,
  esquivaDoAlvo: number,
): number {
  return limitar(
    CONFIG.precisaoBase +
      agilidadeAtacante * CONFIG.precisaoPorAgilidade -
      esquivaDoAlvo,
    CONFIG.chanceAcertoMinima,
    CONFIG.chanceAcertoMaxima,
  );
}

/** Chance de crítico a partir da agilidade (nunca negativa). */
export function calcularChanceDeCritico(agilidade: number): number {
  return (
    CONFIG.criticoBase + Math.max(0, agilidade) * CONFIG.criticoPorAgilidade
  );
}

/** Fator multiplicativo de carisma para curas e duração de buffs. */
export function fatorDeCarisma(carisma: number): number {
  return 1 + Math.max(0, carisma) * CONFIG.carismaPorPonto;
}

/**
 * Ajusta a duração de um efeito pelo carisma.
 * O arredondamento e o piso de 1 turno evitam buffs com duração zero.
 */
export function duracaoAjustadaPorCarisma(
  duracaoBase: number,
  carisma: number,
): number {
  return Math.max(1, Math.round(duracaoBase * fatorDeCarisma(carisma)));
}

/** XP necessário para sair do nível informado, com crescimento exponencial. */
export function xpNecessarioParaProximoNivel(nivel: number): number {
  return Math.round(
    CONFIG.xpBase * Math.pow(Math.max(1, nivel), CONFIG.xpExpoente),
  );
}
