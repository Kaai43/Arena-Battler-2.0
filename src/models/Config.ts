/**
 * Configurações centrais de balanceamento da Arena de Batalha 2.0.
 * Evita números mágicos espalhados entre modelos, motor de combate e encontros.
 */
export const CONFIG_ARENA = Object.freeze({
  economia: Object.freeze({
    ouroInicial: 5,
    rendaDiariaBase: 5,
    custoRerollPadrao: 2,
    custoRerollSkills: 3,
    custoUpgradeSkill: 4,
    descontoLiquidacao: 0.6,
    recompensaPorRaridade: Object.freeze({
      Bronze: 3,
      Prata: 4,
      Ouro: 5,
      Diamante: 7,
    }),
  }),

  tabuleiro: Object.freeze({
    capacidadeEspacos: 10,
    limiteMochila: 12,
  }),

  ciclo: Object.freeze({
    horasPorDia: 6,
    horaPvE: 3,
    horaPvP: 6,
    prestigioInicial: 10,
    vidaGeralMaxima: 10,
    metaVitoriasRun: 10,
    recuperacaoParcialSobrevivencia: 0.25,
  }),

  combate: Object.freeze({
    tempoLimiteSegundos: 45,
    tempoInicioTempestadeSegundos: 28,
    danoInicialTempestade: 4,
    incrementoDanoTempestade: 4,
    intervaloQueimaduraSegundos: 0.5,
    intervaloVenenoSegundos: 1.0,
    recargaMinimaItemSegundos: 1.0,
  }),

  classes: Object.freeze({
    Barbaro: Object.freeze({
      vidaMaxima: 120,
      ataque: 18,
      defesa: 5,
      aceleracao: 10,
      escudo: 0,
      multiplicadorFuria: 0.5,
      furiaPorDanoRecebido: 2,
    }),
    Paladino: Object.freeze({
      vidaMaxima: 130,
      ataque: 13,
      defesa: 9,
      aceleracao: 8,
      escudo: 10,
      reducaoDanoPercentual: 0.15,
      escudoPorOuro: 2,
      vidaMaximaPorOuro: 3,
    }),
    Arqueiro: Object.freeze({
      vidaMaxima: 95,
      ataque: 16,
      defesa: 4,
      aceleracao: 25,
      escudo: 0,
      chanceCriticoBase: 0.25,
      fatorDanoRajada: 0.55,
    }),
    Alquimista: Object.freeze({
      vidaMaxima: 100,
      ataque: 12,
      defesa: 5,
      aceleracao: 16,
      escudo: 4,
      municaoMaxima: 4,
      venenoPorPocao: 4,
      queimaduraPorPocao: 4,
    }),
    Invocador: Object.freeze({
      vidaMaxima: 95,
      ataque: 11,
      defesa: 4,
      aceleracao: 14,
      escudo: 5,
      bonusDanoPorCriatura: 4,
      limiteCriaturas: 5,
    }),
    Vampiro: Object.freeze({
      vidaMaxima: 105,
      ataque: 15,
      defesa: 5,
      aceleracao: 15,
      escudo: 0,
      taxaRouboVida: 0.35,
      overhealMaximoEscudo: 25,
    }),
  }),
});
