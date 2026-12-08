/**
 * Habilidades do Alquimista.
 *
 * Toda habilidade alquímica consome munição (reagentes) e lança
 * `MunicaoInsuficienteError` quando não há cargas suficientes.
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
import { Habilidade, HabilidadeComAliados } from '../nucleo/Habilidade.js';
import {
  HabilidadeDeDanoEmArea,
  HabilidadeDeDanoEmAlvoUnico,
} from '../nucleo/HabilidadesDeDano.js';
import {
  DanoPorTurno,
  EfeitoModificadorDeDano,
  EsquivaAumentada,
  ImunidadeADebuffs,
  Regeneracao,
  Veneno,
} from '../nucleo/EfeitoDeStatus.js';

/** Frasco Ácido: dano à distância e Armadura Quebrada. */
class FrascoAcido extends HabilidadeDeDanoEmAlvoUnico {
  public constructor() {
    const cfg = CONFIG.alquimista.frascoAcido;
    super({
      nome: 'Frasco Ácido',
      descricao:
        'Arremessa ácido que corrói a guarda do alvo por alguns turnos.',
      tipoDeAlvo: TipoDeAlvo.INIMIGO,
      custoDeManaBase: 0,
      cooldownBase: cfg.cooldown,
      multiplicadorDeAtaque: cfg.multiplicadorDeAtaque,
      danoBase: cfg.danoBase,
      tipoDeDano: TipoDeDano.VENENO,
      distancia: Distancia.DISTANCIA,
      fonteDeAtaque: 'magico',
      aoAtingir: (usuario, alvo) => {
        alvo.aplicarEfeito(
          new EfeitoModificadorDeDano({
            tipo: TipoDeEfeito.ARMADURA_QUEBRADA,
            nome: 'Armadura Corroída',
            duracao: cfg.duracao,
            multiplicadorDeDanoRecebido: cfg.multiplicadorDeDanoRecebido,
            origem: usuario,
          }),
        );
      },
    });
  }

  protected override executar(
    usuario: Personagem,
    contexto: ContextoDeHabilidade,
    alvos: readonly Combatente[],
  ): ResultadoDeHabilidade {
    usuario.gastarMunicao(CONFIG.alquimista.frascoAcido.municao);
    return super.executar(usuario, contexto, alvos);
  }
}

/** Bomba de Fumaça Tóxica: dano em área e Veneno nos sobreviventes. */
class BombaDeFumacaToxica extends HabilidadeDeDanoEmArea {
  public constructor() {
    const cfg = CONFIG.alquimista.bombaDeFumaca;
    super({
      nome: 'Bomba de Fumaça Tóxica',
      descricao:
        'Explode uma bomba tóxica em todos os inimigos, envenenando quem sobreviver.',
      tipoDeAlvo: TipoDeAlvo.INIMIGOS_EM_AREA,
      custoDeManaBase: 0,
      cooldownBase: cfg.cooldown,
      nivelMinimoDesbloqueio: cfg.nivelMinimo,
      multiplicadorDeAtaque: cfg.multiplicadorDeAtaque,
      danoBase: cfg.danoBase,
      tipoDeDano: TipoDeDano.VENENO,
      distancia: Distancia.DISTANCIA,
      fonteDeAtaque: 'magico',
      aoAtingir: (usuario, alvo) => {
        alvo.aplicarEfeito(
          new Veneno(
            cfg.venenoPotencia,
            cfg.venenoDuracao,
            usuario,
          ),
        );
      },
    });
  }

  protected override executar(
    usuario: Personagem,
    contexto: ContextoDeHabilidade,
    alvos: readonly Combatente[],
  ): ResultadoDeHabilidade {
    usuario.gastarMunicao(CONFIG.alquimista.bombaDeFumaca.municao);
    return super.executar(usuario, contexto, alvos);
  }
}

/** Elixir Restaurador: cura, regeneração e remoção de veneno. */
class ElixirRestaurador extends HabilidadeComAliados {
  public constructor() {
    const cfg = CONFIG.alquimista.elixirRestaurador;
    super({
      nome: 'Elixir Restaurador',
      descricao:
        'Cura o alvo (ou a si mesmo em SOLO), aplica Regeneração e remove Veneno.',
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
    return this.aplicar(
      usuario,
      usuario,
      CONFIG.alquimista.elixirRestaurador.bonusModoSolo,
    );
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
      return this.falha('Nenhum aliado válido para Elixir Restaurador.');
    }
    return this.aplicar(usuario, alvo, 1);
  }

  private aplicar(
    usuario: Personagem,
    alvo: Personagem,
    multiplicadorDeModo: number,
  ): ResultadoDeHabilidade {
    const cfg = CONFIG.alquimista.elixirRestaurador;
    usuario.gastarMunicao(cfg.municao);

    const potencia =
      (usuario.ataqueMagico * cfg.multiplicadorDeFoco +
        usuario.atributo(Atributo.CARISMA) * cfg.multiplicadorDeCarisma +
        cfg.curaBase) *
      usuario.eficienciaDasHabilidades *
      multiplicadorDeModo;

    alvo.removerEfeito(TipoDeEfeito.VENENO);
    const curado = alvo.curar(potencia, usuario);
    const regeneracao = new Regeneracao(
      cfg.regeneracaoPotencia,
      cfg.regeneracaoDuracao,
      usuario,
    );
    alvo.aplicarEfeito(regeneracao);

    return this.sucesso(
      `${usuario.nome} aplica Elixir Restaurador em ${alvo.nome}: +${Math.round(
        curado,
      )} PV e Regeneração.`,
      { curaRealizada: curado, efeitos: [regeneracao], alvosAfetados: [alvo.nome] },
    );
  }
}

/** Catalisador Volátil: converte DoTs restantes em dano imediato. */
class CatalisadorVolatil extends Habilidade {
  public constructor() {
    const cfg = CONFIG.alquimista.catalisadorVolatil;
    super({
      nome: 'Catalisador Volátil',
      descricao:
        'Consome Veneno e Queimadura ativos e aplica imediatamente o dano restante acumulado.',
      tipoDeAlvo: TipoDeAlvo.INIMIGO,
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
    const alvo = alvos[0];
    if (alvo === undefined || !alvo.estaVivo()) {
      return this.falha('Nenhum alvo válido para Catalisador Volátil.');
    }

    const cfg = CONFIG.alquimista.catalisadorVolatil;
    usuario.gastarMunicao(cfg.municao);

    let danoAcumulado = 0;
    for (const tipo of [TipoDeEfeito.VENENO, TipoDeEfeito.QUEIMADURA]) {
      const efeito = alvo.obterEfeito?.(tipo);
      if (efeito instanceof DanoPorTurno && efeito.ativo) {
        danoAcumulado += efeito.danoRestanteAcumulado;
        alvo.removerEfeito(tipo);
      }
    }

    if (danoAcumulado <= 0) {
      return this.falha(
        `${alvo.nome} não possui Veneno ou Queimadura para catalisar.`,
      );
    }

    const dano = Math.floor(danoAcumulado * cfg.multiplicadorDeDano);
    alvo.sofrerDanoDireto(dano, TipoDeDano.VENENO, usuario);
    usuario.registrarDanoCausado(dano);

    return this.sucesso(
      `${usuario.nome} catalisa os efeitos de ${alvo.nome}: ${dano} de dano imediato.`,
      { danoCausado: dano, alvosAfetados: [alvo.nome] },
    );
  }
}

/** Transmutação: Poção de Vigor: dano, esquiva e imunidade a debuffs. */
class PocaoDeVigor extends Habilidade {
  public constructor() {
    const cfg = CONFIG.alquimista.pocaoDeVigor;
    super({
      nome: 'Transmutação: Poção de Vigor',
      descricao:
        'Concede bônus de dano, esquiva e imunidade temporária a efeitos negativos.',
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
    const cfg = CONFIG.alquimista.pocaoDeVigor;
    usuario.gastarMunicao(cfg.municao);

    const vigor = new EfeitoModificadorDeDano({
      tipo: TipoDeEfeito.VIGOR,
      nome: 'Poção de Vigor',
      duracao: cfg.duracao,
      multiplicadorDeDanoCausado: 1 + cfg.bonusDeDano,
      positivo: true,
      origem: usuario,
    });
    const esquiva = new EsquivaAumentada(
      cfg.bonusDeEsquiva,
      cfg.duracao,
      usuario,
    );
    const imunidade = new ImunidadeADebuffs(cfg.duracao, usuario);

    usuario.aplicarEfeito(vigor);
    usuario.aplicarEfeito(esquiva);
    usuario.aplicarEfeito(imunidade);

    return this.sucesso(
      `${usuario.nome} bebe a Poção de Vigor: +${Math.round(
        cfg.bonusDeDano * 100,
      )}% de dano, +${Math.round(
        cfg.bonusDeEsquiva * 100,
      )}% de esquiva e imunidade a debuffs por ${cfg.duracao} turnos.`,
      { efeitos: [vigor, esquiva, imunidade], alvosAfetados: [usuario.nome] },
    );
  }
}

/** Cria as habilidades do Alquimista. */
export function criarHabilidadesDeAlquimista(): Habilidade[] {
  return [
    new FrascoAcido(),
    new BombaDeFumacaToxica(),
    new ElixirRestaurador(),
    new CatalisadorVolatil(),
    new PocaoDeVigor(),
  ];
}
