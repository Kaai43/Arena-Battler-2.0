/**
 * Bárbaro: dano altíssimo, resistência nula e cooldowns longos.
 *
 * Berserk multiplica a FORÇA em função da VITALIDADE e cobra vida proporcional
 * ao dano causado no turno. O custo nunca mata o Bárbaro.
 */

import type { ContextoDeHabilidade } from '../nucleo/Tipos.js';
import type { ResultadoDeHabilidade } from '../nucleo/Tipos.js';
import { Habilidade } from '../nucleo/Habilidade.js';
import { Personagem } from '../nucleo/Personagem.js';
import {
  CONFIG,
  STATUS_BASE,
  duracaoAjustadaPorCarisma,
} from '../nucleo/Config.js';
import {
  Atributo,
  ClasseDePersonagem,
  TipoDeAlvo,
  TipoDeEfeito,
} from '../nucleo/Tipos.js';
import { Berserk, SedeDeSangue } from '../nucleo/EfeitoDeStatus.js';
import type { Combatente } from '../nucleo/Tipos.js';
import { criarHabilidadesDeBarbaro } from './BarbaroHabilidades.js';

/** Ativa o Berserk: buff de FORÇA com custo de vida no fim do turno. */
class BerserkHabilidade extends Habilidade {
  /** Configura a habilidade como alvo próprio e sem mana. */
  public constructor() {
    super({
      nome: 'Berserk',
      descricao:
        'Multiplica a FORÇA pela VITALIDADE, mas consome vida proporcional ao dano causado.',
      tipoDeAlvo: TipoDeAlvo.SI_MESMO,
      custoDeManaBase: 0,
      cooldownBase: CONFIG.barbaro.berserk.cooldown,
    });
  }

  /**
   * O multiplicador cresce com a VITALIDADE e com a eficiência do nível: quanto
   * mais tanque o Bárbaro for, mais FORÇA ganha ao entrar em fúria.
   */
  protected executar(
    usuario: Personagem,
    _contexto: ContextoDeHabilidade,
    _alvos: readonly Combatente[],
  ): ResultadoDeHabilidade {
    const config = CONFIG.barbaro.berserk;
    const vitalidade = usuario.atributo(Atributo.VITALIDADE);
    const multiplicador =
      1 +
      vitalidade *
        config.multiplicadorDeForcaPorVitalidade *
        usuario.eficienciaDasHabilidades;

    const duracao = duracaoAjustadaPorCarisma(
      config.duracao,
      usuario.atributo(Atributo.CARISMA),
    );
    const efeito = new Berserk(multiplicador, duracao, usuario);
    usuario.aplicarEfeito(efeito);

    return this.sucesso(
      `${usuario.nome} entra em Berserk por ${duracao} turnos (FORÇA x${multiplicador.toFixed(
        2,
      )}).`,
      { efeitos: [efeito], alvosAfetados: [usuario.nome] },
    );
  }
}

/** Bárbaro: classe sem mana, especializada em dano bruto e risco calculado. */
export class Barbaro extends Personagem {
  /** Acumula o dano do turno para calcular o custo do Berserk. */
  private danoCausadoNoTurno = 0;

  public constructor(nome: string, nivelInicial = 1) {
    super(nome, nivelInicial);
  }

  public get classe(): ClasseDePersonagem {
    return ClasseDePersonagem.BARBARO;
  }

  public get usaMana(): boolean {
    return false;
  }

  protected definirAtributosBase(): Readonly<Record<Atributo, number>> {
    return STATUS_BASE[ClasseDePersonagem.BARBARO];
  }

  protected criarHabilidades(): Habilidade[] {
    return [new BerserkHabilidade(), ...criarHabilidadesDeBarbaro()];
  }

  /**
   * Fúria: quanto menos vida, mais dano. Abaixo do limiar configurado há um
   * bônus adicional, reforçando o perfil de alto risco do Bárbaro.
   */
  protected override modificadoresDeDano(): number {
    const cfg = CONFIG.barbaro.furia;
    const vidaMaxima = Math.max(1, this.pontosDeVidaMaximos);
    const fracaoDeVida = this.pontosDeVida / vidaMaxima;
    const perdida = Math.min(1, Math.max(0, 1 - fracaoDeVida));
    let multiplicador = 1 + perdida * cfg.bonusMaximo;
    if (fracaoDeVida < cfg.limiarDeVida) {
      multiplicador += cfg.bonusAbaixoDeMetade;
    }
    return multiplicador;
  }

  /** Soma o dano efetivo causado e aplica a cura da Sede de Sangue. */
  protected override aoCausarDano(quantidade: number): void {
    this.danoCausadoNoTurno += quantidade;
    const sede = this.obterEfeito(TipoDeEfeito.SEDE_DE_SANGUE);
    if (sede instanceof SedeDeSangue) {
      this.curar(quantidade * sede.fracaoDeCura);
    }
  }

  protected override aoIniciarTurno(_contexto: ContextoDeHabilidade): void {
    this.danoCausadoNoTurno = 0;
    // A Sede de Sangue depende do Berserk: sem ele, o efeito termina.
    if (!this.temEfeito(TipoDeEfeito.BERSERK)) {
      this.removerEfeito(TipoDeEfeito.SEDE_DE_SANGUE);
    }
  }

  /**
   * Cobra o custo do Berserk no fim do turno.
   *
   * A vida nunca chega a zero por esse custo: o dano é limitado para deixar ao
   * menos `vidaMinimaGarantida` PV. Se o custo calculado excederia esse piso, o
   * efeito é encerrado na hora, representando o Bárbaro saindo da fúria.
   */
  protected override aoFinalizarTurno(_contexto: ContextoDeHabilidade): void {
    if (
      this.temEfeito(TipoDeEfeito.BERSERK) &&
      this.danoCausadoNoTurno > 0 &&
      this.estaVivo()
    ) {
      const config = CONFIG.barbaro.berserk;
      const fracao = Math.max(
        0.01,
        config.fracaoDeVidaPorDanoCausado -
          (this.nivel - 1) * config.reducaoDoCustoPorNivel,
      );
      const custo = Math.floor(this.danoCausadoNoTurno * fracao);
      const custoMaximoSeguro = Math.max(
        0,
        this.pontosDeVida - config.vidaMinimaGarantida,
      );
      const custoEfetivo = Math.min(custo, custoMaximoSeguro);

      if (custoEfetivo > 0) {
        this.sofrerDanoDireto(custoEfetivo);
      }

      // Se o custo chegaria ao limite, o Berserk termina imediatamente.
      if (custo > custoMaximoSeguro) {
        this.removerEfeito(TipoDeEfeito.BERSERK);
        this.removerEfeito(TipoDeEfeito.SEDE_DE_SANGUE);
      }
    }
    this.danoCausadoNoTurno = 0;
  }
}
