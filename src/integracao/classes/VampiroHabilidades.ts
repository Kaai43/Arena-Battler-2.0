/**
 * Habilidades do Vampiro.
 *
 * O Vampiro troca parte da própria vida por poder e recupera vida ao causar
 * dano. A cura nunca ultrapassa a vida máxima (garantida por `curar`).
 */

import { Personagem } from '../nucleo/Personagem.js';
import type {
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
import {
  HabilidadeDeDanoEmAlvoUnico,
  HabilidadeDeDanoEmArea,
} from '../nucleo/HabilidadesDeDano.js';
import {
  EfeitoModificadorDeDano,
  EsquivaAumentada,
  Sangramento,
} from '../nucleo/EfeitoDeStatus.js';
import type { Combatente } from '../nucleo/Tipos.js';

/** Aplica o dreno de vida sobre o dano efetivo. */
function drenar(
  usuario: Personagem,
  danoFinal: number,
  fracao: number,
): number {
  if (danoFinal <= 0 || fracao <= 0) return 0;
  return usuario.curar(danoFinal * fracao, usuario);
}

/** Mordida Vampírica: ataque único com dreno e bônus contra sangramento. */
class MordidaVampirica extends HabilidadeDeDanoEmAlvoUnico {
  public constructor() {
    const cfg = CONFIG.vampiro.mordidaVampirica;
    super({
      nome: 'Mordida Vampírica',
      descricao:
        'Morde o alvo e recupera parte do dano como vida; alvos sangrando sofrem mais.',
      tipoDeAlvo: TipoDeAlvo.INIMIGO,
      custoDeManaBase: 0,
      cooldownBase: cfg.cooldown,
      multiplicadorDeAtaque: cfg.multiplicadorDeAtaque,
      danoBase: cfg.danoBase,
      tipoDeDano: TipoDeDano.FISICO,
      distancia: Distancia.CORPO_A_CORPO,
      fonteDeAtaque: 'fisico',
      bonusCondicional: {
        predicado: (alvo: Combatente) =>
          alvo.obterEfeito?.(TipoDeEfeito.SANGRAMENTO) !== undefined,
        multiplicadorExtra: cfg.bonusContraSangramento,
      },
      aoAtingir: (usuario, _alvo, resultado) => {
        drenar(usuario, resultado.danoFinal, cfg.dreno);
      },
    });
  }
}

/** Garras Dilacerantes: dano e Sangramento. */
class GarrasDilacerantes extends HabilidadeDeDanoEmAlvoUnico {
  public constructor() {
    const cfg = CONFIG.vampiro.garrasDilacerantes;
    super({
      nome: 'Garras Dilacerantes',
      descricao: 'Rasga o alvo e provoca Sangramento por vários turnos.',
      tipoDeAlvo: TipoDeAlvo.INIMIGO,
      custoDeManaBase: 0,
      cooldownBase: cfg.cooldown,
      multiplicadorDeAtaque: cfg.multiplicadorDeAtaque,
      danoBase: cfg.danoBase,
      tipoDeDano: TipoDeDano.FISICO,
      distancia: Distancia.CORPO_A_CORPO,
      fonteDeAtaque: 'fisico',
      aoAtingir: (usuario, alvo) => {
        alvo.aplicarEfeito(
          new Sangramento(
            cfg.sangramentoPotencia,
            cfg.sangramentoDuracao,
            usuario,
          ),
        );
      },
    });
  }
}

/** Forma de Névoa: esquiva e redução física em troca de dano causado. */
class FormaDeNevoa extends Habilidade {
  public constructor() {
    const cfg = CONFIG.vampiro.formaDeNevoa;
    super({
      nome: 'Forma de Névoa',
      descricao:
        'Dissolve-se em névoa: ganha esquiva e resistência física, mas causa menos dano.',
      tipoDeAlvo: TipoDeAlvo.SI_MESMO,
      custoDeManaBase: 0,
      cooldownBase: cfg.cooldown,
      nivelMinimoDesbloqueio: cfg.nivelMinimo,
    });
  }

  protected executar(
    usuario: Personagem,
    _contexto: ContextoDeHabilidade,
  ): ResultadoDeHabilidade {
    const cfg = CONFIG.vampiro.formaDeNevoa;
    const esquiva = new EsquivaAumentada(
      cfg.bonusDeEsquiva,
      cfg.duracao,
      usuario,
    );
    const reducao = new EfeitoModificadorDeDano({
      tipo: TipoDeEfeito.FORMA_DE_NEVOA,
      nome: 'Forma de Névoa',
      duracao: cfg.duracao,
      multiplicadorDeDanoRecebido: 1 - cfg.reducaoDeDanoFisico,
      filtroDeTipoRecebido: [TipoDeDano.FISICO],
      multiplicadorDeDanoCausado: 1 - cfg.reducaoDeDanoCausado,
      positivo: true,
      origem: usuario,
    });
    usuario.aplicarEfeito(esquiva);
    usuario.aplicarEfeito(reducao);

    return this.sucesso(
      `${usuario.nome} assume a Forma de Névoa: +${Math.round(
        cfg.bonusDeEsquiva * 100,
      )}% de esquiva e ${Math.round(
        cfg.reducaoDeDanoFisico * 100,
      )}% de redução física.`,
      { efeitos: [esquiva, reducao], alvosAfetados: [usuario.nome] },
    );
  }
}

/** Pacto de Sangue: paga vida por mana e um bônus temporário de dano. */
class PactoDeSangue extends Habilidade {
  public constructor() {
    const cfg = CONFIG.vampiro.pactoDeSangue;
    super({
      nome: 'Pacto de Sangue',
      descricao:
        'Sacrifica parte da vida para recuperar mana e ampliar o dano causado.',
      tipoDeAlvo: TipoDeAlvo.SI_MESMO,
      custoDeManaBase: 0,
      cooldownBase: cfg.cooldown,
      nivelMinimoDesbloqueio: cfg.nivelMinimo,
    });
  }

  protected executar(
    usuario: Personagem,
    _contexto: ContextoDeHabilidade,
  ): ResultadoDeHabilidade {
    const cfg = CONFIG.vampiro.pactoDeSangue;
    const custo = Math.max(
      0,
      Math.floor(usuario.pontosDeVida * cfg.fracaoDeVida),
    );
    const vidaRestante = usuario.pontosDeVida - custo;
    if (vidaRestante < cfg.vidaMinima) {
      return this.falha(
        `${usuario.nome} não tem vida suficiente para o Pacto de Sangue.`,
      );
    }

    usuario.sofrerDanoDireto(custo, TipoDeDano.FISICO, usuario);
    const manaRecuperada = usuario.recuperarMana(
      usuario.manaMaxima * cfg.manaRestaurada,
    );
    const pacto = new EfeitoModificadorDeDano({
      tipo: TipoDeEfeito.PACTO_DE_SANGUE,
      nome: 'Pacto de Sangue',
      duracao: cfg.duracao,
      multiplicadorDeDanoCausado: 1 + cfg.bonusDeDano,
      positivo: true,
      origem: usuario,
    });
    usuario.aplicarEfeito(pacto);

    return this.sucesso(
      `${usuario.nome} paga ${custo} PV, recupera ${Math.round(
        manaRecuperada,
      )} de mana e recebe +${Math.round(cfg.bonusDeDano * 100)}% de dano.`,
      { efeitos: [pacto], alvosAfetados: [usuario.nome] },
    );
  }
}

/** Banquete Carmesim: dano em área, sangramento e dreno por alvo. */
class BanqueteCarmesim extends HabilidadeDeDanoEmArea {
  public constructor() {
    const cfg = CONFIG.vampiro.banqueteCarmesim;
    super({
      nome: 'Banquete Carmesim',
      descricao:
        'Atinge todos os inimigos, aplica Sangramento e recupera vida por alvo atingido.',
      tipoDeAlvo: TipoDeAlvo.INIMIGOS_EM_AREA,
      custoDeManaBase: cfg.custoDeMana,
      cooldownBase: cfg.cooldown,
      nivelMinimoDesbloqueio: cfg.nivelMinimo,
      multiplicadorDeAtaque: cfg.multiplicadorDeAtaque,
      danoBase: cfg.danoBase,
      tipoDeDano: TipoDeDano.FISICO,
      distancia: Distancia.CORPO_A_CORPO,
      fonteDeAtaque: 'fisico',
      aoAtingir: (usuario, alvo, resultado) => {
        alvo.aplicarEfeito(
          new Sangramento(
            cfg.sangramentoPotencia,
            cfg.sangramentoDuracao,
            usuario,
          ),
        );
        drenar(usuario, resultado.danoFinal, cfg.dreno);
      },
    });
  }
}

/** Cria as habilidades do Vampiro. */
export function criarHabilidadesDeVampiro(): Habilidade[] {
  return [
    new MordidaVampirica(),
    new GarrasDilacerantes(),
    new FormaDeNevoa(),
    new PactoDeSangue(),
    new BanqueteCarmesim(),
  ];
}
