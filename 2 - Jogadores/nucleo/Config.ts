/**
 * Configuração central de balanceamento.
 *
 * TODOS os números ajustáveis do jogo ficam aqui. As classes de personagem
 * consultam estas constantes e funções, nunca espalham "números mágicos".
 */

import { Atributo, ClasseDePersonagem } from './Tipos';
import type { RequisitoDeDesbloqueio } from './Tipos';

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

  // --- Unlocks ------------------------------------------------------------
  requisitosDeDesbloqueio: {
    [ClasseDePersonagem.GUERREIRO]: [],
    [ClasseDePersonagem.MAGO]: [],
    [ClasseDePersonagem.ARQUEIRO]: [],
    [ClasseDePersonagem.CURANDEIRO]: [],
    [ClasseDePersonagem.CLERIGO]: [
      { classe: ClasseDePersonagem.GUERREIRO, runs: 1 },
      { classe: ClasseDePersonagem.CURANDEIRO, runs: 1 },
    ],
    [ClasseDePersonagem.BARBARO]: [
      { classe: ClasseDePersonagem.GUERREIRO, runs: 1 },
    ],
    [ClasseDePersonagem.PALADINO]: [
      { classe: ClasseDePersonagem.CLERIGO, runs: 1 },
    ],
    [ClasseDePersonagem.INVOCADOR]: [
      { classe: ClasseDePersonagem.MAGO, runs: 1 },
    ],
    [ClasseDePersonagem.NECROMANTE]: [
      { classe: ClasseDePersonagem.MAGO, runs: 1 },
    ],
  } satisfies Readonly<Record<ClasseDePersonagem, readonly RequisitoDeDesbloqueio[]>>,

  // --- Regras transversais de controle ------------------------------------
  controle: {
    /** Turnos de imunidade concedidos após o fim de um controle. */
    imunidadePosControle: 1,
    /** Bônus de dano ao quebrar Congelado com fogo/físico. */
    bonusDanoQuebraGelo: 0.3,
  },

  // --- Guerreiro ----------------------------------------------------------
  guerreiro: {
    golpePreciso: {
      cooldown: 3,
      duracao: 2,
      bonusDeAcerto: 0.2,
      bonusDeDano: 0.3,
    },
    posturaDefensiva: {
      cooldown: 5,
      duracao: 3,
      reducaoDeDano: 0.15,
      fracaoDoAtaqueFisico: 0.6,
    },
    golpeGiratorio: {
      cooldown: 4,
      nivelMinimo: 3,
      multiplicadorDeAtaque: 0.7,
      danoBase: 0,
    },
    quebraArmadura: {
      cooldown: 5,
      nivelMinimo: 5,
      multiplicadorDeAtaque: 1.1,
      danoBase: 0,
      multiplicadorDeDanoRecebido: 1.2,
      duracao: 3,
    },
    segundoFolego: {
      cooldown: 8,
      nivelMinimo: 4,
      fracaoDaVidaMaxima: 0.2,
    },
  },

  // --- Mago ---------------------------------------------------------------
  mago: {
    regeneracaoDeManaPorTurno: 0.03,
    /**
     * Afinidade baseada em nível + uso real dos elementos.
     *
     * A magia avançada de um elemento exige nível mínimo, quantidade mínima de
     * conjurações daquele elemento e participação mínima no total (ou seja, ele
     * precisa estar entre os elementos mais utilizados). As magias híbridas
     * exigem uso distribuído entre todos os elementos.
     */
    afinidade: {
      nivelMinimoMagiaAvancada: 10,
      usosMinimosFoco: 18,
      participacaoMinimaFoco: 0.4,
      nivelMinimoHibrida: 20,
      usosMinimosPorElementoHibrida: 10,
      totalMinimoHibrida: 40,
      nivelMinimoCataclismo: 30,
      usosMinimosPorElementoCataclismo: 20,
      totalMinimoCataclismo: 75,
    },
    /** Limiares do novo sistema de Foco/Maestria por uso real. */
    desbloqueio: {
      usosParaFoco: 10,
      razaoMinimaParaFoco: 2,
      usosPorElementoParaMaestria: 6,
    },
    feiticos: {
      bolaDeFogo: {
        custoDeMana: 8,
        cooldown: 1,
        multiplicadorDeAtaque: 0.8,
        danoBase: 6,
        queimadura: { potencia: 4, duracao: 3 },
      },
      lancaDeGelo: {
        custoDeMana: 7,
        cooldown: 1,
        multiplicadorDeAtaque: 0.7,
        danoBase: 5,
        lentidao: { reducaoDeAgilidade: 0.35, duracao: 2 },
      },
      descargaEletrica: {
        custoDeMana: 9,
        cooldown: 2,
        multiplicadorDeAtaque: 0.85,
        danoBase: 6,
        bonusContraVulneravel: 0.5,
      },
      meteoro: {
        custoDeMana: 22,
        cooldown: 4,
        multiplicadorDeAtaque: 1.6,
        danoBase: 20,
        queimadura: { potencia: 8, duracao: 3 },
      },
      nevasca: {
        custoDeMana: 20,
        cooldown: 4,
        multiplicadorDeAtaque: 1.2,
        danoBase: 12,
        lentidao: { reducaoDeAgilidade: 0.5, duracao: 3 },
        chanceDeAtordoarLento: 0.35,
      },
      tempestadeDeRaios: {
        custoDeMana: 24,
        cooldown: 4,
        multiplicadorDeAtaque: 1.4,
        danoBase: 16,
        bonusContraVulneravel: 0.75,
      },
      ressonanciaElemental: {
        custoDeMana: 30,
        cooldown: 5,
        multiplicadorDeAtaque: 1.2,
        danoBase: 14,
        queimadura: { potencia: 5, duracao: 2 },
        lentidao: { reducaoDeAgilidade: 0.3, duracao: 2 },
        bonusContraVulneravel: 0.4,
      },
      cataclismoArcano: {
        custoDeMana: 45,
        cooldown: 6,
        multiplicadorDeAtaque: 2.2,
        danoBase: 30,
        queimadura: { potencia: 9, duracao: 3 },
        lentidao: { reducaoDeAgilidade: 0.4, duracao: 3 },
        bonusContraVulneravel: 0.6,
      },
    },
    escudoArcano: {
      custoDeManaPercentual: 0.25,
      cooldown: 5,
      nivelMinimo: 4,
      multiplicadorDeInteligencia: 1.5,
      capacidadePorNivel: 5,
      duracao: 3,
    },
    tempestadeArcana: {
      custoDeManaPercentual: 0.4,
      cooldown: 8,
      nivelMinimo: 7,
      multiplicadorDeAtaque: 1.8,
      danoBase: 0,
      bonusCondicional: 0.4,
    },
    meditacao: {
      cooldown: 6,
      nivelMinimo: 5,
      recuperacaoDeManaPercentual: 0.3,
      reducaoDeCooldown: 1,
    },
    muralhaDeChamas: {
      custoDeManaPercentual: 0.2,
      cooldown: 4,
      nivelMinimo: 3,
      multiplicadorDeAtaque: 0.5,
      danoBase: 0,
      queimadura: { potencia: 4, duracao: 3 },
    },
    explosaoIgnea: {
      custoDeManaPercentual: 0.3,
      cooldown: 5,
      nivelMinimo: 5,
      multiplicadorDeAtaque: 2,
      danoBase: 0,
      bonusCondicional: 0.5,
    },
    chuvaDeMeteoros: {
      custoDeManaPercentual: 0.45,
      cooldown: 9,
      nivelMinimo: 8,
      multiplicadorDeAtaque: 2.2,
      danoBase: 0,
      queimadura: { potencia: 6, duracao: 3 },
    },
    novaGelida: {
      custoDeManaPercentual: 0.25,
      cooldown: 5,
      nivelMinimo: 3,
      multiplicadorDeAtaque: 0.8,
      danoBase: 0,
      lentidao: { reducaoDeAgilidade: 0.35, duracao: 2 },
    },
    prisaoDeGelo: {
      custoDeManaPercentual: 0.3,
      cooldown: 6,
      nivelMinimo: 6,
      multiplicadorDeAtaque: 0.9,
      danoBase: 0,
      chanceDeCongelar: 0.4,
      chanceDeCongelarMolhado: 0.8,
    },
    eraGlacial: {
      custoDeManaPercentual: 0.45,
      cooldown: 9,
      nivelMinimo: 9,
      multiplicadorDeAtaque: 1.6,
      danoBase: 0,
    },
    nuvemDeTempestade: {
      custoDeManaPercentual: 0.15,
      cooldown: 5,
      nivelMinimo: 3,
      multiplicadorDeAtaque: 0.4,
      danoBase: 0,
      duracaoMolhado: 3,
    },
    correnteEletrica: {
      custoDeManaPercentual: 0.2,
      cooldown: 3,
      nivelMinimo: 4,
      multiplicadorDeAtaque: 1.2,
      danoBase: 0,
      maximoDeAlvos: 3,
      fatorDeSalto: 0.75,
      bonusCondicional: 0.4,
    },
    choqueAtordoante: {
      custoDeManaPercentual: 0.2,
      cooldown: 5,
      nivelMinimo: 4,
      multiplicadorDeAtaque: 1,
      danoBase: 0,
      chanceDeAtordoar: 0.35,
      chanceDeAtordoarMolhado: 1,
    },
    tempestadeDeRaiosAvancada: {
      custoDeManaPercentual: 0.4,
      cooldown: 8,
      nivelMinimo: 8,
      multiplicadorDeAtaque: 1.1,
      danoBase: 0,
      quantidadeDeRaios: 4,
      bonusDeCritico: 0.25,
    },
    vaporEscaldante: {
      custoDeManaPercentual: 0.35,
      cooldown: 6,
      nivelMinimo: 10,
      multiplicadorDeAtaque: 1.5,
      multiplicadorDeAtaqueCombo: 2,
      danoBase: 0,
      duracaoLentidao: 2,
    },
    prismaElemental: {
      custoDeManaPercentual: 0.4,
      cooldown: 8,
      nivelMinimo: 12,
      multiplicadorDeAtaque: 1,
      danoBase: 0,
      chanceDeAtordoar: 0.35,
      queimaduraPotencia: 3,
      queimaduraDuracao: 2,
      lentidaoDuracao: 2,
    },
    cataclismo: {
      custoDeManaPercentual: 0.6,
      cooldown: 12,
      nivelMinimo: 15,
      multiplicadorDeAtaque: 3,
      danoBase: 0,
      duracaoQueimadura: 3,
      potenciaQueimadura: 4,
      duracaoLentidao: 3,
      duracaoMolhado: 3,
    },
  },

  // --- Invocador (subclasse de Mago) --------------------------------------
  invocador: {
    regeneracaoDeManaPorTurno: 0.04,
    limiteDeInvocacoes: 3,
    bonusDeDanoPorInvocacao: 0.12,
    invocarFamiliar: {
      custoDeMana: 10,
      cooldown: 2,
      multiplicadorDeAtaque: 0.9,
      danoBase: 7,
    },
    enxameEspiritual: {
      custoDeMana: 18,
      cooldown: 4,
      multiplicadorDeAtaque: 1.15,
      danoBase: 10,
    },
  },

  // --- Necromante (subclasse de Mago) -------------------------------------
  necromante: {
    regeneracaoDeManaPorTurno: 0.025,
    fracaoDeDrenoNaVida: 0.35,
    drenarVida: {
      custoDeMana: 11,
      cooldown: 2,
      multiplicadorDeAtaque: 0.95,
      danoBase: 8,
    },
    pesteSombria: {
      custoDeMana: 16,
      cooldown: 4,
      multiplicadorDeAtaque: 1.0,
      danoBase: 9,
      veneno: { potencia: 5, duracao: 3 },
    },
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

  // --- Curandeiro ---------------------------------------------------------
  curandeiro: {
    curaSimples: {
      custoDeMana: 6,
      cooldown: 0,
      multiplicadorDeFoco: 0.9,
      multiplicadorDeCarisma: 0.5,
      curaBase: 8,
      bonusModoSolo: 1.1,
    },
    curaRestauradora: {
      custoDeMana: 14,
      cooldown: 3,
      multiplicadorDeFoco: 1.4,
      multiplicadorDeCarisma: 0.8,
      curaBase: 12,
      duracaoBaseDaRegeneracao: 3,
      fracaoDaCuraComoRegeneracao: 0.25,
      nivelParaDoisAlvos: 10,
    },
    curaEmGrupo: {
      multiplicadorDeCustoDaCuraSimples: 1.5,
      cooldown: 4,
      nivelMinimo: 4,
      multiplicadorDePotencia: 0.5,
    },
    escudoDeLuz: {
      custoDeMana: 10,
      cooldown: 5,
      nivelMinimo: 6,
      multiplicadorDePotencia: 0.8,
      duracao: 3,
    },
    reviver: {
      custoDeMana: 20,
      cooldown: 15,
      nivelMinimo: 8,
      fracaoDaVidaMaxima: 0.3,
      usosMaximosPorCombate: 1,
    },
  },

  // --- Clérigo ------------------------------------------------------------
  clerigo: {
    fePorNivel: 1,
    bencaoDivina: {
      custoDeMana: 12,
      cooldown: 4,
      duracaoBase: 2,
      duracaoPorCincoNiveis: 0.2,
      duracaoPorQuatroDeFe: 0.25,
      bonusDeDano: 0.15,
      reducaoDeDano: 0.1,
      bonusDeDuracaoModoSolo: 1.25,
    },
    maoDeDeus: {
      custoDeMana: 18,
      cooldown: 4,
      multiplicadorDeAtaque: 1.3,
      danoBase: 10,
      bonusContraTagsSagradas: 0.75,
      /**
       * Contra alvos sem vulnerabilidade sagrada o dano é calculado apenas a
       * partir da FORÇA do Clérigo, sem escalar com Fé ou eficiência mágica.
       */
      multiplicadorDeForcaContraResistente: 1.6,
      duracaoDoEmpurrao: 1,
    },
    exorcismo: {
      custoDeMana: 12,
      cooldown: 6,
      nivelMinimo: 3,
      multiplicadorDeAtaqueVulneravel: 2.5,
      multiplicadorDeAtaqueResistente: 0.8,
      danoBase: 0,
    },
    purificar: {
      custoDeMana: 12,
      cooldown: 6,
      nivelMinimo: 5,
      duracaoImunidade: 1,
    },
    julgamentoDivino: {
      custoDeMana: 12,
      cooldown: 5,
      nivelMinimo: 6,
      duracao: 3,
      multiplicadorSagrado: 1.25,
      multiplicadorGeral: 1.1,
    },
  },

  // --- Bárbaro ------------------------------------------------------------
  barbaro: {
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
  [ClasseDePersonagem.GUERREIRO]: Object.freeze({
    [Atributo.FORCA]: E.ALTO,
    [Atributo.AGILIDADE]: E.MEDIO,
    [Atributo.RESISTENCIA]: E.MEDIO,
    [Atributo.VITALIDADE]: E.ALTO,
    [Atributo.INTELIGENCIA]: E.MEDIO,
    [Atributo.CARISMA]: E.MEDIO,
    [Atributo.FE]: E.NENHUM,
  }),
  [ClasseDePersonagem.MAGO]: Object.freeze({
    [Atributo.FORCA]: E.QUASE_NADA,
    [Atributo.AGILIDADE]: E.QUASE_NADA,
    [Atributo.RESISTENCIA]: E.QUASE_NADA,
    [Atributo.VITALIDADE]: E.MUITO_BAIXO,
    [Atributo.INTELIGENCIA]: E.MUITO_ALTO,
    [Atributo.CARISMA]: E.QUASE_NADA,
    [Atributo.FE]: E.NENHUM,
  }),
  [ClasseDePersonagem.ARQUEIRO]: Object.freeze({
    [Atributo.FORCA]: E.MEDIO,
    [Atributo.AGILIDADE]: E.MUITO_ALTO,
    [Atributo.RESISTENCIA]: E.BAIXO,
    [Atributo.VITALIDADE]: E.BAIXO,
    [Atributo.INTELIGENCIA]: E.BAIXO,
    [Atributo.CARISMA]: E.BAIXO,
    [Atributo.FE]: E.NENHUM,
  }),
  [ClasseDePersonagem.CURANDEIRO]: Object.freeze({
    [Atributo.FORCA]: E.BAIXO,
    [Atributo.AGILIDADE]: E.BAIXO,
    [Atributo.RESISTENCIA]: E.BAIXO,
    [Atributo.VITALIDADE]: E.BAIXO,
    [Atributo.INTELIGENCIA]: E.ALTO,
    [Atributo.CARISMA]: E.ALTO,
    [Atributo.FE]: E.NENHUM,
  }),
  [ClasseDePersonagem.CLERIGO]: Object.freeze({
    [Atributo.FORCA]: E.UM_POUCO_ALTO,
    [Atributo.AGILIDADE]: 4,
    [Atributo.RESISTENCIA]: 4,
    [Atributo.VITALIDADE]: E.UM_POUCO_ALTO,
    [Atributo.INTELIGENCIA]: E.NENHUM,
    [Atributo.CARISMA]: 4,
    [Atributo.FE]: E.MEDIO,
  }),
  [ClasseDePersonagem.BARBARO]: Object.freeze({
    [Atributo.FORCA]: E.MUITO_ALTO,
    [Atributo.AGILIDADE]: E.MEDIO,
    [Atributo.RESISTENCIA]: E.NENHUM,
    [Atributo.VITALIDADE]: E.MUITO_ALTO,
    [Atributo.INTELIGENCIA]: E.BAIXO,
    [Atributo.CARISMA]: E.BAIXO,
    [Atributo.FE]: E.NENHUM,
  }),
  [ClasseDePersonagem.PALADINO]: Object.freeze({
    [Atributo.FORCA]: E.ALTO,
    [Atributo.AGILIDADE]: E.QUASE_NADA,
    [Atributo.RESISTENCIA]: E.ALTISSIMO,
    [Atributo.VITALIDADE]: E.MEDIO,
    [Atributo.INTELIGENCIA]: E.MEDIO,
    [Atributo.CARISMA]: E.MEDIO,
    [Atributo.FE]: E.NENHUM,
  }),
  [ClasseDePersonagem.INVOCADOR]: Object.freeze({
    [Atributo.FORCA]: E.QUASE_NADA,
    [Atributo.AGILIDADE]: E.BAIXO,
    [Atributo.RESISTENCIA]: E.QUASE_NADA,
    [Atributo.VITALIDADE]: E.BAIXO,
    [Atributo.INTELIGENCIA]: E.ALTO,
    [Atributo.CARISMA]: E.MEDIO,
    [Atributo.FE]: E.NENHUM,
  }),
  [ClasseDePersonagem.NECROMANTE]: Object.freeze({
    [Atributo.FORCA]: E.QUASE_NADA,
    [Atributo.AGILIDADE]: E.QUASE_NADA,
    [Atributo.RESISTENCIA]: E.BAIXO,
    [Atributo.VITALIDADE]: E.MEDIO,
    [Atributo.INTELIGENCIA]: E.MUITO_ALTO,
    [Atributo.CARISMA]: E.NENHUM,
    [Atributo.FE]: E.QUASE_NADA,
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
