/**
 * Bárbaro: dano altíssimo, resistência nula e cooldowns longos.
 *
 * Berserk multiplica a FORÇA em função da VITALIDADE e cobra vida proporcional
 * ao dano causado no turno. O custo nunca mata o Bárbaro.
 */

import type { ContextoDeHabilidade } from '../nucleo/Tipos';
import type { ResultadoDeHabilidade } from '../nucleo/Tipos';
import { Habilidade } from '../nucleo/Habilidade';
import { Personagem } from '../nucleo/Personagem';
import {
  CONFIG,
  STATUS_BASE,
  duracaoAjustadaPorCarisma,
} from '../nucleo/Config';
import {
  Atributo,
  ClasseDePersonagem,
  TipoDeAlvo,
  TipoDeEfeito,
} from '../nucleo/Tipos';
import { Berserk } from '../nucleo/EfeitoDeStatus';
import type { Combatente } from '../nucleo/Tipos';

class BerserkHabilidade extends Habilidade {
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

export class Barbaro extends Personagem {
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
    return [new BerserkHabilidade()];
  }

  protected override aoCausarDano(quantidade: number): void {
    this.danoCausadoNoTurno += quantidade;
  }

  protected override aoIniciarTurno(_contexto: ContextoDeHabilidade): void {
    this.danoCausadoNoTurno = 0;
  }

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
      }
    }
    this.danoCausadoNoTurno = 0;
  }
}
