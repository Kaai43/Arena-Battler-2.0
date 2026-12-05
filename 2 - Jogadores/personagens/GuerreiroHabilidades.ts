/**
 * Habilidades novas do Guerreiro.
 *
 * Mantidas fora de Guerreiro.ts para que a classe continue legível. Todas
 * reutilizam as bases de dano e os efeitos genéricos do núcleo.
 */

import type { Personagem } from '../nucleo/Personagem';
import type {
  Combatente,
  ContextoDeHabilidade,
  ResultadoDeHabilidade,
} from '../nucleo/Tipos';
import {
  Atributo,
  Distancia,
  TipoDeAlvo,
  TipoDeDano,
  TipoDeEfeito,
} from '../nucleo/Tipos';
import { CONFIG, duracaoAjustadaPorCarisma } from '../nucleo/Config';
import { Habilidade } from '../nucleo/Habilidade';
import {
  HabilidadeDeDanoEmArea,
  HabilidadeDeDanoEmAlvoUnico,
} from '../nucleo/HabilidadesDeDano';
import { EfeitoModificadorDeDano } from '../nucleo/EfeitoDeStatus';
import { curarPercentualDaVidaMaxima } from '../nucleo/Helpers';

/** Golpe Giratório: dano físico em todos os inimigos vivos. */
export class GolpeGiratorio extends HabilidadeDeDanoEmArea {
  public constructor() {
    const cfg = CONFIG.guerreiro.golpeGiratorio;
    super({
      nome: 'Golpe Giratório',
      descricao: 'Gira a arma e atinge todos os inimigos ao redor.',
      tipoDeAlvo: TipoDeAlvo.INIMIGOS_EM_AREA,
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
}

/** Quebra-Armadura: dano e vulnerabilidade física por alguns turnos. */
export class QuebraArmadura extends HabilidadeDeDanoEmAlvoUnico {
  public constructor() {
    const cfg = CONFIG.guerreiro.quebraArmadura;
    super({
      nome: 'Quebra-Armadura',
      descricao:
        'Golpe que enfraquece a guarda do alvo: ele passa a receber mais dano.',
      tipoDeAlvo: TipoDeAlvo.INIMIGO,
      custoDeManaBase: 0,
      cooldownBase: cfg.cooldown,
      nivelMinimoDesbloqueio: cfg.nivelMinimo,
      multiplicadorDeAtaque: cfg.multiplicadorDeAtaque,
      danoBase: cfg.danoBase,
      tipoDeDano: TipoDeDano.FISICO,
      distancia: Distancia.CORPO_A_CORPO,
      fonteDeAtaque: 'fisico',
      aoAtingir: (usuario, alvo) => {
        const duracao = duracaoAjustadaPorCarisma(
          cfg.duracao,
          usuario.atributo(Atributo.CARISMA),
        );
        alvo.aplicarEfeito(
          new EfeitoModificadorDeDano({
            tipo: TipoDeEfeito.ARMADURA_QUEBRADA,
            nome: 'Armadura Quebrada',
            duracao,
            multiplicadorDeDanoRecebido: cfg.multiplicadorDeDanoRecebido,
            origem: usuario,
          }),
        );
      },
    });
  }
}

/** Segundo Fôlego: recupera vida e remove apenas Sangramento. */
export class SegundoFolego extends Habilidade {
  public constructor() {
    const cfg = CONFIG.guerreiro.segundoFolego;
    super({
      nome: 'Segundo Fôlego',
      descricao:
        'Recupera 20% da vida máxima e estanca Sangramento. Não remove Veneno.',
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
    const cfg = CONFIG.guerreiro.segundoFolego;
    const vidaCheia = usuario.pontosDeVida >= usuario.pontosDeVidaMaximos;
    const temSangramento = usuario.temEfeito(TipoDeEfeito.SANGRAMENTO);
    if (vidaCheia && !temSangramento) {
      return this.falha(
        'Segundo Fôlego não teria efeito: vida cheia e sem Sangramento.',
      );
    }

    const removido = usuario.removerEfeito(TipoDeEfeito.SANGRAMENTO);
    const curado = curarPercentualDaVidaMaxima(
      usuario,
      cfg.fracaoDaVidaMaxima,
      usuario,
    );

    return this.sucesso(
      `${usuario.nome} usa Segundo Fôlego: +${Math.round(curado)} PV${
        removido ? ' e Sangramento removido' : ''
      }.`,
      { curaRealizada: curado, alvosAfetados: [usuario.nome] },
    );
  }
}

/** Cria as habilidades novas do Guerreiro. */
export function criarHabilidadesDeGuerreiro(): Habilidade[] {
  return [new GolpeGiratorio(), new QuebraArmadura(), new SegundoFolego()];
}
