/**
 * Habilidades novas do Bárbaro.
 *
 * O custo de vida do Golpe Devastador é cobrado antes do golpe e nunca reduz
 * abaixo de 1 PV. A Sede de Sangue é aplicada como efeito e consumida pelo
 * gancho `aoCausarDano` da classe.
 */

import type { Personagem } from '../nucleo/Personagem.js';
import type {
  Combatente,
  ContextoDeHabilidade,
  ResultadoDeHabilidade,
} from '../nucleo/Tipos.js';
import {
  Distancia,
  TipoDeAlvo,
  TipoDeDano,
  TipoDeEfeito,
} from '../nucleo/Tipos.js';
import { CONFIG } from '../nucleo/Config.js';
import { Habilidade } from '../nucleo/Habilidade.js';
import { HabilidadeDeDanoEmAlvoUnico } from '../nucleo/HabilidadesDeDano.js';
import {
  EfeitoModificadorDeDano,
  SedeDeSangue as SedeDeSangueEfeito,
} from '../nucleo/EfeitoDeStatus.js';

/** Golpe Devastador: dano alto pago com 10% da vida atual. */
export class GolpeDevastador extends HabilidadeDeDanoEmAlvoUnico {
  public constructor() {
    const cfg = CONFIG.barbaro.golpeDevastador;
    super({
      nome: 'Golpe Devastador',
      descricao:
        'Golpe brutal que custa 10% da vida atual, mas nunca deixa o Bárbaro abaixo de 1 PV.',
      tipoDeAlvo: TipoDeAlvo.INIMIGO,
      custoDeManaBase: 0,
      cooldownBase: cfg.cooldown,
      nivelMinimoDesbloqueio: cfg.nivelMinimo,
      multiplicadorDeAtaque: cfg.multiplicadorDeAtaque,
      danoBase: cfg.danoBase,
      tipoDeDano: TipoDeDano.FISICO,
      distancia: Distancia.CORPO_A_CORPO,
      fonteDeAtaque: 'fisico',
    });
  }

  protected override executar(
    usuario: Personagem,
    contexto: ContextoDeHabilidade,
    alvos: readonly Combatente[],
  ): ResultadoDeHabilidade {
    const alvo = alvos[0];
    if (alvo === undefined || !alvo.estaVivo()) {
      return this.falha('Nenhum alvo válido para Golpe Devastador.');
    }

    const cfg = CONFIG.barbaro.golpeDevastador;
    const custo = Math.min(
      Math.floor(usuario.pontosDeVida * cfg.fracaoDeVidaAtualComoCusto),
      Math.max(0, usuario.pontosDeVida - cfg.vidaMinimaGarantida),
    );
    if (custo > 0) {
      usuario.sofrerDanoDireto(custo);
    }

    return super.executar(usuario, contexto, alvos);
  }
}

/** Grito Intimidador: reduz o dano causado pelos inimigos. */
export class GritoIntimidador extends Habilidade {
  public constructor() {
    const cfg = CONFIG.barbaro.gritoIntimidador;
    super({
      nome: 'Grito Intimidador',
      descricao:
        'Um grito que enfraquece todos os inimigos vivos: eles causam 20% menos dano por 2 turnos.',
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
    const cfg = CONFIG.barbaro.gritoIntimidador;
    const afetados: string[] = [];
    for (const alvo of alvos) {
      if (!alvo.estaVivo()) continue;
      alvo.aplicarEfeito(
        new EfeitoModificadorDeDano({
          tipo: TipoDeEfeito.INTIMIDADO,
          nome: 'Intimidado',
          duracao: cfg.duracao,
          multiplicadorDeDanoCausado: cfg.multiplicadorDeDanoCausado,
          origem: usuario,
        }),
      );
      afetados.push(alvo.nome);
    }

    if (afetados.length === 0) {
      return this.falha('Nenhum inimigo vivo para intimidar.');
    }
    return this.sucesso(
      `${usuario.nome} ruge: ${afetados.join(', ')} causam 20% menos dano por ${
        cfg.duracao
      } turnos.`,
      { alvosAfetados: afetados },
    );
  }
}

/** Sede de Sangue: cura parte do dano causado enquanto o Berserk durar. */
export class SedeDeSangueHabilidade extends Habilidade {
  public constructor() {
    const cfg = CONFIG.barbaro.sedeDeSangue;
    super({
      nome: 'Sede de Sangue',
      descricao:
        'Por 3 turnos, cura 10% do dano causado. Exige Berserk ativo e termina junto com ele.',
      tipoDeAlvo: TipoDeAlvo.SI_MESMO,
      custoDeManaBase: 0,
      cooldownBase: cfg.cooldown,
      nivelMinimoDesbloqueio: cfg.nivelMinimo,
    });
  }

  protected executar(
    usuario: Personagem,
    _contexto: ContextoDeHabilidade,
    _alvos: readonly Combatente[],
  ): ResultadoDeHabilidade {
    if (!usuario.temEfeito(TipoDeEfeito.BERSERK)) {
      return this.falha('Sede de Sangue exige Berserk ativo.');
    }

    const cfg = CONFIG.barbaro.sedeDeSangue;
    const efeito = new SedeDeSangueEfeito(
      cfg.fracaoDeCura,
      cfg.duracao,
      usuario,
    );
    usuario.aplicarEfeito(efeito);
    return this.sucesso(
      `${usuario.nome} entra em Sede de Sangue: cura ${Math.round(
        cfg.fracaoDeCura * 100,
      )}% do dano causado por ${cfg.duracao} turnos.`,
      { efeitos: [efeito], alvosAfetados: [usuario.nome] },
    );
  }
}

/** Cria as habilidades novas do Bárbaro. */
export function criarHabilidadesDeBarbaro(): Habilidade[] {
  return [
    new GolpeDevastador(),
    new GritoIntimidador(),
    new SedeDeSangueHabilidade(),
  ];
}
