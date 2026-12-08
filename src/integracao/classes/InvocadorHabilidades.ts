/**
 * Habilidades do Invocador.
 *
 * O poder escala com a quantidade de criaturas ativas. As invocações têm vida,
 * duração e comportamento próprios (ataque por ciclo ou absorção de dano).
 */

import { Personagem } from '../nucleo/Personagem.js';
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
import { Habilidade, HabilidadeComAliados } from '../nucleo/Habilidade.js';
import { HabilidadeDeDanoEmArea } from '../nucleo/HabilidadesDeDano.js';
import {
  Atordoado,
  EfeitoDeBarreira,
  Lentidao,
} from '../nucleo/EfeitoDeStatus.js';
import { EspiritoElemental, GuardiaoRunico } from './Criaturas.js';
import { Invocador } from './Invocador.js';

/** Invocar Espírito Elemental: cria uma criatura ofensiva. */
class InvocarEspiritoElemental extends Habilidade {
  public constructor() {
    const cfg = CONFIG.invocador.invocarEspirito;
    super({
      nome: 'Invocar Espírito Elemental',
      descricao:
        'Conjura um espírito que ataca o primeiro inimigo vivo a cada ciclo.',
      tipoDeAlvo: TipoDeAlvo.SI_MESMO,
      custoDeManaBase: cfg.custoDeMana,
      cooldownBase: cfg.cooldown,
    });
  }

  protected executar(
    usuario: Personagem,
    _contexto: ContextoDeHabilidade,
    _alvos: readonly Combatente[],
  ): ResultadoDeHabilidade {
    if (!(usuario instanceof Invocador)) {
      return this.falha('Apenas o Invocador pode conjurar espíritos.');
    }
    const ativo = usuario;
    const cfg = CONFIG.invocador.invocarEspirito;
    const poder =
      usuario.ataqueMagico * cfg.multiplicadorDeAtaque + cfg.danoBase;
    const criatura = new EspiritoElemental(
      cfg.vidaBase + poder,
      cfg.duracao,
      poder,
    );
    if (!ativo.adicionarCriatura(criatura)) {
      return this.falha('Limite de criaturas ativas atingido.');
    }
    return this.sucesso(
      `${usuario.nome} invoca um Espírito Elemental (poder ${Math.round(
        poder,
      )}, ${cfg.duracao} turnos).`,
      { alvosAfetados: [usuario.nome] },
    );
  }
}

/** Invocar Guardião Rúnico: cria uma criatura defensiva. */
class InvocarGuardiaoRunico extends Habilidade {
  public constructor() {
    const cfg = CONFIG.invocador.invocarGuardiao;
    super({
      nome: 'Invocar Guardião Rúnico',
      descricao:
        'Conjura um guardião que absorve parte do dano recebido pelo Invocador.',
      tipoDeAlvo: TipoDeAlvo.SI_MESMO,
      custoDeManaBase: cfg.custoDeMana,
      cooldownBase: cfg.cooldown,
    });
  }

  protected executar(
    usuario: Personagem,
    _contexto: ContextoDeHabilidade,
    _alvos: readonly Combatente[],
  ): ResultadoDeHabilidade {
    if (!(usuario instanceof Invocador)) {
      return this.falha('Apenas o Invocador pode conjurar guardiões.');
    }
    const ativo = usuario;
    const cfg = CONFIG.invocador.invocarGuardiao;
    const criatura = new GuardiaoRunico(
      cfg.vidaBase,
      cfg.duracao,
      cfg.absorcaoPorTurno,
    );
    if (!ativo.adicionarCriatura(criatura)) {
      return this.falha('Limite de criaturas ativas atingido.');
    }
    return this.sucesso(
      `${usuario.nome} invoca um Guardião Rúnico (${cfg.vidaBase} PV, ${cfg.duracao} turnos).`,
      { alvosAfetados: [usuario.nome] },
    );
  }
}

/** Elo Espiritual: fortalece criaturas e cura/protege o grupo. */
class EloEspiritual extends HabilidadeComAliados {
  public constructor() {
    const cfg = CONFIG.invocador.eloEspiritual;
    super({
      nome: 'Elo Espiritual',
      descricao:
        'Fortalece as criaturas ativas e cura aliados; em SOLO, aplica proteção.',
      tipoDeAlvo: TipoDeAlvo.ALIADOS_EM_GRUPO,
      custoDeManaBase: cfg.custoDeMana,
      cooldownBase: cfg.cooldown,
      nivelMinimoDesbloqueio: cfg.nivelMinimo,
    });
  }

  protected executarEmSolo(
    usuario: Personagem,
    _contexto: ContextoDeHabilidade,
    _alvos: readonly Combatente[],
  ): ResultadoDeHabilidade {
    if (!(usuario instanceof Invocador)) {
      return this.falha('Apenas o Invocador usa Elo Espiritual.');
    }
    const ativo = usuario;
    this.fortalecerCriaturas(ativo);

    const cfg = CONFIG.invocador.eloEspiritual;
    const barreira = new EfeitoDeBarreira(
      TipoDeEfeito.BARREIRA_RUNICA,
      'Elo Espiritual',
      usuario.pontosDeVidaMaximos * cfg.barreiraSolo,
      cfg.duracaoExtra,
      usuario,
    );
    usuario.aplicarEfeito(barreira);

    return this.sucesso(
      `${usuario.nome} fortalece suas criaturas e recebe uma barreira de ${Math.round(
        usuario.pontosDeVidaMaximos * cfg.barreiraSolo,
      )}.`,
      { efeitos: [barreira], alvosAfetados: [usuario.nome] },
    );
  }

  protected executarEmParty(
    usuario: Personagem,
    _contexto: ContextoDeHabilidade,
    alvos: readonly Combatente[],
  ): ResultadoDeHabilidade {
    if (!(usuario instanceof Invocador)) {
      return this.falha('Apenas o Invocador usa Elo Espiritual.');
    }
    const ativo = usuario;
    this.fortalecerCriaturas(ativo);

    const cfg = CONFIG.invocador.eloEspiritual;
    const cura = cfg.curaPorCriatura * ativo.criaturas.length;
    let total = 0;
    const afetados: string[] = [];
    for (const alvo of alvos) {
      if (!(alvo instanceof Personagem) || !alvo.estaVivo()) continue;
      total += alvo.curar(cura, usuario);
      afetados.push(alvo.nome);
    }
    for (const criatura of ativo.criaturas) {
      criatura.curar(cura);
    }

    return this.sucesso(
      `${usuario.nome} fortalece as criaturas e cura ${afetados.join(
        ', ',
      )} em ${Math.round(total)} PV.`,
      { curaRealizada: total, alvosAfetados: afetados },
    );
  }

  private fortalecerCriaturas(ativo: Invocador): void {
    const cfg = CONFIG.invocador.eloEspiritual;
    for (const criatura of ativo.criaturas) {
      criatura.fortalecer(cfg.bonusDePoder, cfg.duracaoExtra);
    }
  }
}

/** Comandar: Investida Astral: a criatura ofensiva ataca imediatamente. */
class ComandarInvestidaAstral extends Habilidade {
  public constructor() {
    const cfg = CONFIG.invocador.investidaAstral;
    super({
      nome: 'Comandar: Investida Astral',
      descricao:
        'Ordena que o Espírito Elemental ataque agora e aplique Lentidão.',
      tipoDeAlvo: TipoDeAlvo.INIMIGO,
      custoDeManaBase: cfg.custoDeMana,
      cooldownBase: cfg.cooldown,
      nivelMinimoDesbloqueio: cfg.nivelMinimo,
    });
  }

  protected executar(
    usuario: Personagem,
    contexto: ContextoDeHabilidade,
    alvos: readonly Combatente[],
  ): ResultadoDeHabilidade {
    if (!(usuario instanceof Invocador)) {
      return this.falha('Apenas o Invocador comanda criaturas.');
    }
    const ativo = usuario;
    const espirito = ativo.criaturas.find(
      (criatura): criatura is EspiritoElemental =>
        criatura instanceof EspiritoElemental && criatura.ativa,
    );
    const alvo = alvos[0];
    if (espirito === undefined) {
      return this.falha('Nenhum Espírito Elemental ativo para comandar.');
    }
    if (alvo === undefined || !alvo.estaVivo()) {
      return this.falha('Nenhum alvo válido para a Investida Astral.');
    }

    const cfg = CONFIG.invocador.investidaAstral;
    const dano =
      (usuario.ataqueMagico * cfg.multiplicadorDeAtaque +
        espirito.poder +
        cfg.danoBase) *
      this.eficiencia(usuario.nivel);
    const resultado = this.causarDano(
      usuario,
      alvo,
      contexto,
      dano,
      TipoDeDano.MAGICO,
      { distancia: Distancia.DISTANCIA },
    );

    if (alvo.estaVivo()) {
      alvo.aplicarEfeito(
        new Lentidao(0.35, cfg.duracaoLentidao, usuario),
      );
    }

    return this.sucesso(
      `${usuario.nome} comanda ${espirito.nome} contra ${alvo.nome}: ${Math.round(
        resultado.danoFinal,
      )} de dano e Lentidão.`,
      { danoCausado: resultado.danoFinal, alvosAfetados: [alvo.nome] },
    );
  }
}

/** Convergência Planar: ataque em área que pode consumir uma criatura. */
class ConvergenciaPlanar extends HabilidadeDeDanoEmArea {
  public constructor() {
    const cfg = CONFIG.invocador.convergenciaPlanar;
    super({
      nome: 'Convergência Planar',
      descricao:
        'Libera energia planar em área; consumir uma criatura amplia o dano e atordoa.',
      tipoDeAlvo: TipoDeAlvo.INIMIGOS_EM_AREA,
      custoDeManaBase: cfg.custoDeMana,
      cooldownBase: cfg.cooldown,
      nivelMinimoDesbloqueio: cfg.nivelMinimo,
      multiplicadorDeAtaque: cfg.multiplicadorDeAtaque,
      danoBase: cfg.danoBase,
      tipoDeDano: TipoDeDano.MAGICO,
      distancia: Distancia.DISTANCIA,
      fonteDeAtaque: 'magico',
    });
  }

  protected override executar(
    usuario: Personagem,
    contexto: ContextoDeHabilidade,
    alvos: readonly Combatente[],
  ): ResultadoDeHabilidade {
    if (!(usuario instanceof Invocador)) {
      return this.falha('Apenas o Invocador usa Convergência Planar.');
    }
    const ativo = usuario;
    const cfg = CONFIG.invocador.convergenciaPlanar;
    const criaturas = ativo.criaturas.length;
    const consumida = ativo.consumirCriatura();
    const bonus = consumida
      ? 1 + cfg.bonusPorCriatura
      : 1 + criaturas * cfg.bonusPorCriatura;

    let danoTotal = 0;
    const afetados: string[] = [];
    for (const alvo of alvos) {
      if (!alvo.estaVivo()) continue;
      const dano =
        (usuario.ataqueMagico * cfg.multiplicadorDeAtaque + cfg.danoBase) *
        this.eficiencia(usuario.nivel) *
        bonus;
      const resultado = this.causarDano(
        usuario,
        alvo,
        contexto,
        dano,
        TipoDeDano.MAGICO,
        { distancia: Distancia.DISTANCIA },
      );
      danoTotal += resultado.danoFinal;
      afetados.push(alvo.nome);
      if (
        alvo.estaVivo() &&
        contexto.proximoAleatorio() < cfg.chanceDeAtordoar
      ) {
        alvo.aplicarEfeito(new Atordoado(1, usuario));
      }
    }

    if (afetados.length === 0) {
      return this.falha('Nenhum alvo vivo para Convergência Planar.');
    }
    return this.sucesso(
      `${usuario.nome} converge os planos${consumida ? ' consumindo uma criatura' : ''}: ${Math.round(
        danoTotal,
      )} de dano em ${afetados.join(', ')}.`,
      { danoCausado: danoTotal, alvosAfetados: afetados },
    );
  }
}

/** Cria as habilidades do Invocador. */
export function criarHabilidadesDeInvocador(): Habilidade[] {
  return [
    new InvocarEspiritoElemental(),
    new InvocarGuardiaoRunico(),
    new EloEspiritual(),
    new ComandarInvestidaAstral(),
    new ConvergenciaPlanar(),
  ];
}
