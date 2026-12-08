/**
 * Arqueiro: dano à distância, precisão e picos de crítico.
 *
 * Tiro Crítico atinge vários alvos (tiro perfurante). O multiplicador cresce
 * com alvos extras e com a manutenção de distância.
 */

import type { ContextoDeHabilidade } from '../nucleo/Tipos.js';
import type {
  Ataque,
  Combatente,
  ResultadoDeDano,
  ResultadoDeHabilidade,
} from '../nucleo/Tipos.js';
import { Habilidade } from '../nucleo/Habilidade.js';
import { Personagem } from '../nucleo/Personagem.js';
import { CONFIG, STATUS_BASE } from '../nucleo/Config.js';
import {
  Atributo,
  ClasseDePersonagem,
  Distancia,
  TipoDeAlvo,
  TipoDeDano,
  TipoDeEfeito,
} from '../nucleo/Tipos.js';
import { criarHabilidadesDeArqueiro } from './ArqueiroHabilidades.js';

class TiroCritico extends Habilidade {
  /** Configura o disparo em área sem custo de mana. */
  public constructor() {
    super({
      nome: 'Tiro Crítico',
      descricao:
        'Disparo perfurante com grande bônus de crítico. O multiplicador cresce por alvo extra e se o Arqueiro manteve distância.',
      tipoDeAlvo: TipoDeAlvo.INIMIGOS_EM_AREA,
      custoDeManaBase: 0,
      cooldownBase: CONFIG.arqueiro.tiroCritico.cooldown,
    });
  }

  /**
   * Dispara em todos os alvos vivos.
   *
   * O multiplicador de crítico cresce com alvos extras (até um teto) e recebe
   * um bônus se o Arqueiro conseguiu manter distância no turno anterior.
   */
  protected executar(
    usuario: Personagem,
    contexto: ContextoDeHabilidade,
    alvos: readonly Combatente[],
  ): ResultadoDeHabilidade {
    const config = CONFIG.arqueiro.tiroCritico;
    const eficiencia = this.eficiencia(usuario.nivel);

    const alvosExtras = Math.max(0, alvos.length - 1);
    const bonusPorAlvos = Math.min(
      config.bonusMaximoPorAlvos,
      alvosExtras * config.bonusPorAlvoExtra,
    );
    const bonusDistancia = usuario.estaMantendoDistancia
      ? config.bonusSeMantiverDistancia
      : 0;

    const chanceCritica = usuario.temEfeito(TipoDeEfeito.MIRA_AFIADA)
      ? 1
      : Math.min(
          1,
          usuario.chanceDeCriticoBase +
            config.bonusDeChanceCritica * eficiencia,
        );
    const multiplicadorCritico =
      config.multiplicadorCriticoBase + bonusPorAlvos + bonusDistancia;

    const danoBase =
      (usuario.ataqueFisico * config.multiplicadorDeAtaque +
        config.danoBase) *
      eficiencia;

    let danoTotal = 0;
    const atingidos: string[] = [];
    for (const alvo of alvos) {
      if (!alvo.estaVivo()) continue;
      const resultado = this.causarDano(
        usuario,
        alvo,
        contexto,
        danoBase,
        TipoDeDano.FISICO,
        {
          distancia: Distancia.DISTANCIA,
          chanceDeCritico: chanceCritica,
          multiplicadorCritico,
        },
      );
      danoTotal += resultado.danoFinal;
      atingidos.push(alvo.nome);
    }

    const detalhesDistancia = bonusDistancia > 0 ? ' (distância mantida)' : '';
    if (usuario.temEfeito(TipoDeEfeito.MIRA_AFIADA)) {
      usuario.removerEfeito(TipoDeEfeito.MIRA_AFIADA);
    }
    return this.sucesso(
      `${usuario.nome} dispara um Tiro Crítico${detalhesDistancia} em ${atingidos.join(
        ', ',
      )}: ${Math.round(danoTotal)} de dano. Crítico x${multiplicadorCritico.toFixed(
        2,
      )}.`,
      { danoCausado: danoTotal, alvosAfetados: atingidos },
    );
  }
}

/** Arqueiro: ataca à distância e ganha bônus enquanto mantém distância. */
export class Arqueiro extends Personagem {
  /** Marca se o Arqueiro levou algum ataque corpo a corpo neste turno. */
  private atingidoCorpoACorpoNoTurno = false;

  public constructor(nome: string, nivelInicial = 1) {
    super(nome, nivelInicial);
  }

  public get classe(): ClasseDePersonagem {
    return ClasseDePersonagem.ARQUEIRO;
  }

  public get usaMana(): boolean {
    return false;
  }

  protected definirAtributosBase(): Readonly<Record<Atributo, number>> {
    return STATUS_BASE[ClasseDePersonagem.ARQUEIRO];
  }

  protected criarHabilidades(): Habilidade[] {
    return [new TiroCritico(), ...criarHabilidadesDeArqueiro()];
  }

  /** O ataque básico do Arqueiro é feito à distância. */
  protected override distanciaDoAtaqueBasico(): Distancia {
    return Distancia.DISTANCIA;
  }

  /** Precisão elevada: o ataque básico soma um bônus fixo de crítico. */
  protected override chanceDeCriticoDoAtaqueBasico(): number {
    return Math.min(
      1,
      this.chanceDeCriticoBase + CONFIG.arqueiro.ataqueRapido.bonusDeChanceCritica,
    );
  }

  /** O crítico do Arqueiro usa o multiplicador alto do Tiro Crítico. */
  protected override multiplicadorCriticoDoAtaqueBasico(): number {
    return CONFIG.arqueiro.ataqueRapido.multiplicadorCritico;
  }

  /**
   * A aceleração pode conceder um disparo extra no mesmo turno.
   * A chance cresce com a agilidade até o teto configurado.
   */
  public override atacarBasico(
    alvo: Combatente,
    contexto: ContextoDeHabilidade,
  ): ResultadoDeDano {
    const primeiro = super.atacarBasico(alvo, contexto);
    const cfg = CONFIG.arqueiro.ataqueRapido;
    const chance = Math.min(
      cfg.chanceMaxima,
      this.aceleracao * cfg.chancePorAceleracao,
    );
    if (
      this.podeAgir &&
      alvo.estaVivo() &&
      contexto.proximoAleatorio() < chance
    ) {
      super.atacarBasico(alvo, contexto);
    }
    return primeiro;
  }

  /** Ser atingido corpo a corpo quebra a distância até o fim do turno. */
  protected override aoReceberAtaque(
    ataque: Ataque,
    _resultado: ResultadoDeDano,
    _contexto?: ContextoDeHabilidade,
  ): void {
    if (ataque.distancia === Distancia.CORPO_A_CORPO) {
      this.atingidoCorpoACorpoNoTurno = true;
      this.definirDistanciaMantida(false);
    }
  }

  protected override aoIniciarTurno(_contexto: ContextoDeHabilidade): void {
    // A distância do turno anterior é consolidada em aoFinalizarTurno.
  }

  /**
   * Se o Arqueiro não foi alcançado corpo a corpo no turno, ele recupera a
   * distância para o próximo turno.
   */
  protected override aoFinalizarTurno(_contexto: ContextoDeHabilidade): void {
    if (!this.atingidoCorpoACorpoNoTurno) {
      this.definirDistanciaMantida(true);
    }
    this.atingidoCorpoACorpoNoTurno = false;
  }
}
