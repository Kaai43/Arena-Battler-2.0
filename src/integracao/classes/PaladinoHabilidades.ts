/**
 * Habilidades novas do Paladino.
 *
 * Provocar aplica `Provocado` nos inimigos e uma redução de dano no próprio
 * Paladino. A escolha de alvo forçada é exposta pelo helper
 * `alvoDeProvocacao` do núcleo, já que o módulo de combate/IA ainda não existe.
 */

import { Personagem } from '../nucleo/Personagem.js';
import type {
  Combatente,
  ContextoDeHabilidade,
  ResultadoDeHabilidade,
} from '../nucleo/Tipos.js';
import {
  Atributo,
  Distancia,
  TipoDeAlvo,
  TipoDeDano,
  TipoDeEfeito,
} from '../nucleo/Tipos.js';
import { CONFIG } from '../nucleo/Config.js';
import {
  Habilidade,
  HabilidadeComAliados,
} from '../nucleo/Habilidade.js';
import {
  Atordoado,
  EfeitoModificadorDeDano,
  Provocado,
} from '../nucleo/EfeitoDeStatus.js';
import { curarPercentualDaVidaMaxima } from '../nucleo/Helpers.js';

/** Martelo da Justiça: dano físico escalando com FORÇA e RESISTÊNCIA. */
export class MarteloDaJustica extends Habilidade {
  public constructor() {
    const cfg = CONFIG.paladino.marteloDaJustica;
    super({
      nome: 'Martelo da Justiça',
      descricao:
        'Golpe pesado que escala com Resistência e pode atordoar por 1 turno.',
      tipoDeAlvo: TipoDeAlvo.INIMIGO,
      custoDeManaBase: 0,
      cooldownBase: cfg.cooldown,
      nivelMinimoDesbloqueio: cfg.nivelMinimo,
    });
  }

  protected executar(
    usuario: Personagem,
    contexto: ContextoDeHabilidade,
    alvos: readonly Combatente[],
  ): ResultadoDeHabilidade {
    const alvo = alvos[0];
    if (alvo === undefined || !alvo.estaVivo()) {
      return this.falha('Nenhum alvo válido para Martelo da Justiça.');
    }

    const cfg = CONFIG.paladino.marteloDaJustica;
    const dano =
      (usuario.ataqueFisico * cfg.multiplicadorDeAtaque +
        usuario.atributo(Atributo.RESISTENCIA) *
          cfg.multiplicadorDeResistencia +
        cfg.danoBase) *
      this.eficiencia(usuario.nivel);

    const resultado = this.causarDano(
      usuario,
      alvo,
      contexto,
      dano,
      TipoDeDano.FISICO,
      {
        distancia: Distancia.CORPO_A_CORPO,
        chanceDeCritico: usuario.chanceDeCriticoBase,
      },
    );

    let atordoado = false;
    if (
      alvo.estaVivo() &&
      contexto.proximoAleatorio() < cfg.chanceDeAtordoar
    ) {
      atordoado = alvo.aplicarEfeito(new Atordoado(1, usuario));
    }

    return this.sucesso(
      `${usuario.nome} usa Martelo da Justiça em ${alvo.nome}: ${Math.round(
        resultado.danoFinal,
      )} de dano${atordoado ? ' e Atordoado' : ''}.`,
      { danoCausado: resultado.danoFinal, alvosAfetados: [alvo.nome] },
    );
  }
}

/** Provocar: força os inimigos a mirar no Paladino e reduz seu dano recebido. */
export class Provocar extends Habilidade {
  public constructor() {
    const cfg = CONFIG.paladino.provocar;
    super({
      nome: 'Provocar',
      descricao:
        'Por 2 turnos, os inimigos miram no Paladino, que recebe 10% menos dano.',
      tipoDeAlvo: TipoDeAlvo.INIMIGOS_EM_AREA,
      custoDeManaBase: 0,
      cooldownBase: cfg.cooldown,
      nivelMinimoDesbloqueio: cfg.nivelMinimo,
    });
  }

  protected executar(
    usuario: Personagem,
    _contexto: ContextoDeHabilidade,
    alvos: readonly Combatente[],
  ): ResultadoDeHabilidade {
    const cfg = CONFIG.paladino.provocar;
    const afetados: string[] = [];
    for (const alvo of alvos) {
      if (!alvo.estaVivo()) continue;
      alvo.aplicarEfeito(new Provocado(usuario, cfg.duracao, usuario));
      afetados.push(alvo.nome);
    }

    if (afetados.length === 0) {
      return this.falha('Nenhum inimigo vivo para provocar.');
    }

    const defesa = new EfeitoModificadorDeDano({
      tipo: TipoDeEfeito.PROVOCADO,
      nome: 'Provocação',
      duracao: cfg.duracao,
      multiplicadorDeDanoRecebido: 1 - cfg.reducaoDeDano,
      positivo: true,
      origem: usuario,
    });
    usuario.aplicarEfeito(defesa);

    return this.sucesso(
      `${usuario.nome} provoca ${afetados.join(
        ', ',
      )} por ${cfg.duracao} turnos e ganha ${Math.round(
        cfg.reducaoDeDano * 100,
      )}% de redução de dano.`,
      { efeitos: [defesa], alvosAfetados: afetados },
    );
  }
}

/** Imposição de Mãos: cura um aliado com base na vida máxima do Paladino. */
export class ImposicaoDeMaos extends HabilidadeComAliados {
  public constructor() {
    const cfg = CONFIG.paladino.imposicaoDeMaos;
    super({
      nome: 'Imposição de Mãos',
      descricao:
        'Cura um aliado com base na vida máxima do Paladino. Em SOLO, cura a si mesmo.',
      tipoDeAlvo: TipoDeAlvo.ALIADO,
      custoDeManaBase: 0,
      cooldownBase: cfg.cooldown,
      nivelMinimoDesbloqueio: cfg.nivelMinimo,
    });
  }

  protected executarEmSolo(
    usuario: Personagem,
    _contexto: ContextoDeHabilidade,
    _alvos: readonly Combatente[],
  ): ResultadoDeHabilidade {
    return this.curar(usuario, usuario);
  }

  protected executarEmParty(
    usuario: Personagem,
    _contexto: ContextoDeHabilidade,
    alvos: readonly Combatente[],
  ): ResultadoDeHabilidade {
    const alvo = alvos.find(
      (candidato): candidato is Personagem =>
        candidato instanceof Personagem && candidato.estaVivo(),
    );
    if (alvo === undefined) {
      return this.falha('Nenhum aliado válido para Imposição de Mãos.');
    }
    return this.curar(usuario, alvo);
  }

  private curar(
    usuario: Personagem,
    alvo: Personagem,
  ): ResultadoDeHabilidade {
    const cfg = CONFIG.paladino.imposicaoDeMaos;
    const curado = curarPercentualDaVidaMaxima(
      alvo,
      cfg.fracaoDaVidaMaximaDoPaladino,
      usuario,
      usuario.pontosDeVidaMaximos,
    );
    return this.sucesso(
      `${usuario.nome} impõe as mãos em ${alvo.nome}: +${Math.round(
        curado,
      )} PV.`,
      { curaRealizada: curado, alvosAfetados: [alvo.nome] },
    );
  }
}

/** Cria as habilidades novas do Paladino. */
export function criarHabilidadesDePaladino(): Habilidade[] {
  return [new MarteloDaJustica(), new Provocar(), new ImposicaoDeMaos()];
}
