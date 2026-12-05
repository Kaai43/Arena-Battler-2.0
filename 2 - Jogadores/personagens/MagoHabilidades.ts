/**
 * Magias novas do Mago.
 *
 * Ficam em arquivo separado para não inflar Mago.ts. Nenhuma delas importa a
 * classe Mago em tempo de execução: o desbloqueio é passado como predicado e o
 * registro de elemento usa o gancho público de Personagem. Assim Invocador e
 * Necromante continuam sem herdar estas magias.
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
  Elemento,
  TipoDeAlvo,
  TipoDeDano,
  TipoDeEfeito,
} from '../nucleo/Tipos';
import { CONFIG, duracaoAjustadaPorCarisma } from '../nucleo/Config';
import { Habilidade } from '../nucleo/Habilidade';
import type { OpcoesHabilidade } from '../nucleo/Habilidade';
import {
  HabilidadeDeDanoEmArea,
  HabilidadeDeDanoEmAlvoUnico,
} from '../nucleo/HabilidadesDeDano';
import type { OpcoesDanoEmArea } from '../nucleo/HabilidadesDeDano';
import {
  Atordoado,
  Congelado,
  EfeitoDeBarreira,
  Lentidao,
  Molhado,
  Queimadura,
} from '../nucleo/EfeitoDeStatus';

/** Predicados de desbloqueio calculados pelo Mago. */
export interface RequisitosDeMago {
  readonly focoFogo: (usuario: Personagem) => boolean;
  readonly focoGelo: (usuario: Personagem) => boolean;
  readonly focoRaio: (usuario: Personagem) => boolean;
  readonly maestria: (usuario: Personagem) => boolean;
}

/** Base de magia elemental: conta uso e opcionalmente exige foco/maestria. */
abstract class MagiaElemental extends Habilidade {
  protected readonly elemento: Elemento;
  private readonly requisito?: (usuario: Personagem) => boolean;

  protected constructor(
    opcoes: OpcoesHabilidade,
    elemento: Elemento,
    requisito?: (usuario: Personagem) => boolean,
  ) {
    super(opcoes);
    this.elemento = elemento;
    this.requisito = requisito;
  }

  public override desbloqueada(usuario: Personagem): boolean {
    return super.desbloqueada(usuario) && (this.requisito?.(usuario) ?? true);
  }

  protected override aoUsarComSucesso(usuario: Personagem): void {
    usuario.registrarUsoDeElemento(this.elemento);
  }
}

/** Magia elemental em área. */
class MagiaElementalEmArea extends HabilidadeDeDanoEmArea {
  private readonly elemento: Elemento;
  private readonly requisito?: (usuario: Personagem) => boolean;

  public constructor(
    opcoes: OpcoesDanoEmArea,
    elemento: Elemento,
    requisito?: (usuario: Personagem) => boolean,
  ) {
    super(opcoes);
    this.elemento = elemento;
    this.requisito = requisito;
  }

  public override desbloqueada(usuario: Personagem): boolean {
    return super.desbloqueada(usuario) && (this.requisito?.(usuario) ?? true);
  }

  protected override aoUsarComSucesso(usuario: Personagem): void {
    usuario.registrarUsoDeElemento(this.elemento);
  }
}

/** Magia elemental de alvo único. */
class MagiaElementalAlvoUnico extends HabilidadeDeDanoEmAlvoUnico {
  private readonly elemento: Elemento;
  private readonly requisito?: (usuario: Personagem) => boolean;

  public constructor(
    opcoes: OpcoesDanoEmArea,
    elemento: Elemento,
    requisito?: (usuario: Personagem) => boolean,
  ) {
    super(opcoes);
    this.elemento = elemento;
    this.requisito = requisito;
  }

  public override desbloqueada(usuario: Personagem): boolean {
    return super.desbloqueada(usuario) && (this.requisito?.(usuario) ?? true);
  }

  protected override aoUsarComSucesso(usuario: Personagem): void {
    usuario.registrarUsoDeElemento(this.elemento);
  }
}

/** Escudo Arcano: barreira pessoal proporcional à INT e ao nível. */
class EscudoArcano extends Habilidade {
  public constructor() {
    const cfg = CONFIG.mago.escudoArcano;
    super({
      nome: 'Escudo Arcano',
      descricao:
        'Cria uma barreira que absorve dano por 3 turnos. Reativar substitui a barreira atual.',
      tipoDeAlvo: TipoDeAlvo.SI_MESMO,
      custoDeManaBase: 0,
      custoDeManaPercentual: cfg.custoDeManaPercentual,
      cooldownBase: cfg.cooldown,
      nivelMinimoDesbloqueio: cfg.nivelMinimo,
    });
  }

  protected executar(
    usuario: Personagem,
    _contexto: ContextoDeHabilidade,
    _alvos: readonly Combatente[],
  ): ResultadoDeHabilidade {
    const cfg = CONFIG.mago.escudoArcano;
    const eficiencia = this.eficiencia(usuario.nivel);
    const capacidade =
      (usuario.atributo(Atributo.INTELIGENCIA) *
        cfg.multiplicadorDeInteligencia +
        usuario.nivel * cfg.capacidadePorNivel) *
      eficiencia;
    const duracao = duracaoAjustadaPorCarisma(
      cfg.duracao,
      usuario.atributo(Atributo.CARISMA),
    );

    usuario.removerEfeito(TipoDeEfeito.BARREIRA_ARCANA);
    const barreira = new EfeitoDeBarreira(
      TipoDeEfeito.BARREIRA_ARCANA,
      'Escudo Arcano',
      capacidade,
      duracao,
      usuario,
    );
    usuario.aplicarEfeito(barreira);

    return this.sucesso(
      `${usuario.nome} ergue um Escudo Arcano com ${Math.round(
        capacidade,
      )} de absorção por ${duracao} turnos.`,
      { efeitos: [barreira], alvosAfetados: [usuario.nome] },
    );
  }
}

/** Tempestade Arcana: finalizador que premia qualquer condição elemental. */
class TempestadeArcana extends HabilidadeDeDanoEmArea {
  public constructor() {
    const cfg = CONFIG.mago.tempestadeArcana;
    super({
      nome: 'Tempestade Arcana',
      descricao:
        'Dano mágico em área; alvos queimando, molhados ou atordoados recebem +40%.',
      tipoDeAlvo: TipoDeAlvo.INIMIGOS_EM_AREA,
      custoDeManaBase: 0,
      custoDeManaPercentual: cfg.custoDeManaPercentual,
      cooldownBase: cfg.cooldown,
      nivelMinimoDesbloqueio: cfg.nivelMinimo,
      multiplicadorDeAtaque: cfg.multiplicadorDeAtaque,
      danoBase: cfg.danoBase,
      tipoDeDano: TipoDeDano.MAGICO,
      distancia: Distancia.DISTANCIA,
      fonteDeAtaque: 'magico',
      bonusCondicional: {
        predicado: (alvo) =>
          alvo.temEfeito?.(TipoDeEfeito.QUEIMADURA) === true ||
          alvo.temEfeito?.(TipoDeEfeito.MOLHADO) === true ||
          alvo.temEfeito?.(TipoDeEfeito.ATORDOADO) === true,
        multiplicadorExtra: cfg.bonusCondicional,
      },
    });
  }
}

/** Meditação: recupera mana e acelera a recarga das outras magias. */
class Meditacao extends Habilidade {
  public constructor() {
    const cfg = CONFIG.mago.meditacao;
    super({
      nome: 'Meditação',
      descricao:
        'Recupera 30% da mana máxima e reduz em 1 turno a recarga das outras magias.',
      tipoDeAlvo: TipoDeAlvo.SI_MESMO,
      custoDeManaBase: 0,
      cooldownBase: cfg.cooldown,
      nivelMinimoDesbloqueio: cfg.nivelMinimo,
    });
  }

  protected executar(
    usuario: Personagem,
    contexto: ContextoDeHabilidade,
    _alvos: readonly Combatente[],
  ): ResultadoDeHabilidade {
    const cfg = CONFIG.mago.meditacao;
    const outrasEmRecarga = usuario.habilidades.some(
      (habilidade) => habilidade !== this && habilidade.recargaRestante > 0,
    );
    if (usuario.mana >= usuario.manaMaxima && !outrasEmRecarga) {
      return this.falha(
        'Meditação não teria efeito: mana cheia e nenhuma magia em recarga.',
      );
    }

    const recuperado = usuario.recuperarMana(
      Math.round(usuario.manaMaxima * cfg.recuperacaoDeManaPercentual),
    );
    for (const habilidade of usuario.habilidades) {
      if (habilidade !== this) {
        habilidade.reduzirCooldown(cfg.reducaoDeCooldown);
      }
    }
    contexto.consumirAcao?.();

    return this.sucesso(
      `${usuario.nome} medita: +${recuperado} de mana e -${cfg.reducaoDeCooldown} turno de recarga nas outras magias.`,
      { alvosAfetados: [usuario.nome] },
    );
  }
}

/** Muralha de Chamas: área de fogo com Queimadura. */
class MuralhaDeChamas extends MagiaElementalEmArea {
  public constructor() {
    const cfg = CONFIG.mago.muralhaDeChamas;
    super(
      {
        nome: 'Muralha de Chamas',
        descricao: 'Dano de fogo em área e Queimadura por 3 turnos.',
        tipoDeAlvo: TipoDeAlvo.INIMIGOS_EM_AREA,
        custoDeManaBase: 0,
        custoDeManaPercentual: cfg.custoDeManaPercentual,
        cooldownBase: cfg.cooldown,
        nivelMinimoDesbloqueio: cfg.nivelMinimo,
        multiplicadorDeAtaque: cfg.multiplicadorDeAtaque,
        danoBase: cfg.danoBase,
        tipoDeDano: TipoDeDano.FOGO,
        distancia: Distancia.DISTANCIA,
        fonteDeAtaque: 'magico',
        aoAtingir: (usuario, alvo) => {
          alvo.aplicarEfeito(
            new Queimadura(
              Math.round(cfg.queimadura.potencia * usuario.eficienciaDasHabilidades),
              cfg.queimadura.duracao,
              usuario,
            ),
          );
        },
      },
      Elemento.FOGO,
    );
  }
}

/** Explosão Ígnea: alvo único que consome Queimadura. */
class ExplosaoIgnea extends Habilidade {
  public constructor() {
    const cfg = CONFIG.mago.explosaoIgnea;
    super({
      nome: 'Explosão Ígnea',
      descricao:
        'Dano de fogo concentrado; se o alvo estiver queimando, ganha +50% e a Queimadura é consumida.',
      tipoDeAlvo: TipoDeAlvo.INIMIGO,
      custoDeManaBase: 0,
      custoDeManaPercentual: cfg.custoDeManaPercentual,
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
      return this.falha('Nenhum alvo válido para Explosão Ígnea.');
    }

    const cfg = CONFIG.mago.explosaoIgnea;
    const eficiencia = this.eficiencia(usuario.nivel);
    const queimadura = alvo.obterEfeito?.(TipoDeEfeito.QUEIMADURA);
    const queimando = queimadura instanceof Queimadura;

    let dano =
      (usuario.ataqueMagico * cfg.multiplicadorDeAtaque + cfg.danoBase) *
      eficiencia;
    if (queimando) {
      dano *= 1 + cfg.bonusCondicional;
    }

    const resultado = this.causarDano(
      usuario,
      alvo,
      contexto,
      dano,
      TipoDeDano.FOGO,
      { distancia: Distancia.DISTANCIA },
    );

    let danoExtra = 0;
    if (queimando && alvo.estaVivo()) {
      danoExtra = alvo.sofrerDanoDireto(
        queimadura.duracao * queimadura.danoPorTurno,
        TipoDeDano.FOGO,
        usuario,
      );
      alvo.removerEfeito(TipoDeEfeito.QUEIMADURA);
    }

    const total = resultado.danoFinal + danoExtra;
    return this.sucesso(
      `${usuario.nome} usa Explosão Ígnea em ${alvo.nome}: ${Math.round(
        total,
      )} de dano${danoExtra > 0 ? ' (Queimadura consumida)' : ''}.`,
      { danoCausado: total, alvosAfetados: [alvo.nome] },
    );
  }
}

/** Chuva de Meteoros: avançada de fogo, exige foco no elemento. */
class ChuvaDeMeteoros extends MagiaElementalEmArea {
  public constructor(requisito: (usuario: Personagem) => boolean) {
    const cfg = CONFIG.mago.chuvaDeMeteoros;
    super(
      {
        nome: 'Chuva de Meteoros',
        descricao: 'Dano de fogo em área e Queimadura por 3 turnos.',
        tipoDeAlvo: TipoDeAlvo.INIMIGOS_EM_AREA,
        custoDeManaBase: 0,
        custoDeManaPercentual: cfg.custoDeManaPercentual,
        cooldownBase: cfg.cooldown,
        nivelMinimoDesbloqueio: cfg.nivelMinimo,
        multiplicadorDeAtaque: cfg.multiplicadorDeAtaque,
        danoBase: cfg.danoBase,
        tipoDeDano: TipoDeDano.FOGO,
        distancia: Distancia.DISTANCIA,
        fonteDeAtaque: 'magico',
        aoAtingir: (usuario, alvo) => {
          alvo.aplicarEfeito(
            new Queimadura(
              Math.round(cfg.queimadura.potencia * usuario.eficienciaDasHabilidades),
              cfg.queimadura.duracao,
              usuario,
            ),
          );
        },
      },
      Elemento.FOGO,
      requisito,
    );
  }
}

/** Nova Gélida: área de gelo com Lentidão. */
class NovaGelida extends MagiaElementalEmArea {
  public constructor() {
    const cfg = CONFIG.mago.novaGelida;
    super(
      {
        nome: 'Nova Gélida',
        descricao: 'Dano de gelo em área e Lentidão por 2 turnos.',
        tipoDeAlvo: TipoDeAlvo.INIMIGOS_EM_AREA,
        custoDeManaBase: 0,
        custoDeManaPercentual: cfg.custoDeManaPercentual,
        cooldownBase: cfg.cooldown,
        nivelMinimoDesbloqueio: cfg.nivelMinimo,
        multiplicadorDeAtaque: cfg.multiplicadorDeAtaque,
        danoBase: cfg.danoBase,
        tipoDeDano: TipoDeDano.GELO,
        distancia: Distancia.DISTANCIA,
        fonteDeAtaque: 'magico',
        aoAtingir: (usuario, alvo) => {
          alvo.aplicarEfeito(
            new Lentidao(
              cfg.lentidao.reducaoDeAgilidade,
              cfg.lentidao.duracao,
              usuario,
            ),
          );
        },
      },
      Elemento.GELO,
    );
  }
}

/** Prisão de Gelo: alvo único com chance de Congelado. */
class PrisaoDeGelo extends MagiaElementalAlvoUnico {
  public constructor() {
    const cfg = CONFIG.mago.prisaoDeGelo;
    super(
      {
        nome: 'Prisão de Gelo',
        descricao:
          'Dano de gelo e chance de Congelado (maior se o alvo estiver Molhado).',
        tipoDeAlvo: TipoDeAlvo.INIMIGO,
        custoDeManaBase: 0,
        custoDeManaPercentual: cfg.custoDeManaPercentual,
        cooldownBase: cfg.cooldown,
        nivelMinimoDesbloqueio: cfg.nivelMinimo,
        multiplicadorDeAtaque: cfg.multiplicadorDeAtaque,
        danoBase: cfg.danoBase,
        tipoDeDano: TipoDeDano.GELO,
        distancia: Distancia.DISTANCIA,
        fonteDeAtaque: 'magico',
        aoAtingir: (usuario, alvo, _resultado, contexto) => {
          const chance =
            alvo.temEfeito?.(TipoDeEfeito.MOLHADO) === true
              ? cfg.chanceDeCongelarMolhado
              : cfg.chanceDeCongelar;
          if (contexto.proximoAleatorio() < chance) {
            alvo.aplicarEfeito(new Congelado(1, usuario));
          }
        },
      },
      Elemento.GELO,
    );
  }
}

/** Era Glacial: congela apenas quem já está lento. */
class EraGlacial extends MagiaElementalEmArea {
  public constructor(requisito: (usuario: Personagem) => boolean) {
    const cfg = CONFIG.mago.eraGlacial;
    super(
      {
        nome: 'Era Glacial',
        descricao:
          'Dano de gelo em área; congela por 1 turno quem já estiver com Lentidão.',
        tipoDeAlvo: TipoDeAlvo.INIMIGOS_EM_AREA,
        custoDeManaBase: 0,
        custoDeManaPercentual: cfg.custoDeManaPercentual,
        cooldownBase: cfg.cooldown,
        nivelMinimoDesbloqueio: cfg.nivelMinimo,
        multiplicadorDeAtaque: cfg.multiplicadorDeAtaque,
        danoBase: cfg.danoBase,
        tipoDeDano: TipoDeDano.GELO,
        distancia: Distancia.DISTANCIA,
        fonteDeAtaque: 'magico',
        aoAtingir: (usuario, alvo) => {
          if (alvo.temEfeito?.(TipoDeEfeito.LENTIDAO) === true) {
            alvo.aplicarEfeito(new Congelado(1, usuario));
          }
        },
      },
      Elemento.GELO,
      requisito,
    );
  }
}

/** Nuvem de Tempestade: prepara Molhado para os combos de gelo/raio. */
class NuvemDeTempestade extends MagiaElementalEmArea {
  public constructor() {
    const cfg = CONFIG.mago.nuvemDeTempestade;
    super(
      {
        nome: 'Nuvem de Tempestade',
        descricao: 'Dano de raio em área e Molhado por 3 turnos.',
        tipoDeAlvo: TipoDeAlvo.INIMIGOS_EM_AREA,
        custoDeManaBase: 0,
        custoDeManaPercentual: cfg.custoDeManaPercentual,
        cooldownBase: cfg.cooldown,
        nivelMinimoDesbloqueio: cfg.nivelMinimo,
        multiplicadorDeAtaque: cfg.multiplicadorDeAtaque,
        danoBase: cfg.danoBase,
        tipoDeDano: TipoDeDano.RAIO,
        distancia: Distancia.DISTANCIA,
        fonteDeAtaque: 'magico',
        aoAtingir: (usuario, alvo) => {
          alvo.aplicarEfeito(new Molhado(cfg.duracaoMolhado, usuario));
        },
      },
      Elemento.RAIO,
    );
  }
}

/** Corrente Elétrica: salta entre até 3 inimigos vivos distintos. */
class CorrenteEletrica extends MagiaElementalAlvoUnico {
  public constructor() {
    const cfg = CONFIG.mago.correnteEletrica;
    super(
      {
        nome: 'Corrente Elétrica',
        descricao:
          'Dano de raio que salta entre até 3 inimigos, perdendo 25% por salto.',
        tipoDeAlvo: TipoDeAlvo.INIMIGO,
        custoDeManaBase: 0,
        custoDeManaPercentual: cfg.custoDeManaPercentual,
        cooldownBase: cfg.cooldown,
        nivelMinimoDesbloqueio: cfg.nivelMinimo,
        multiplicadorDeAtaque: cfg.multiplicadorDeAtaque,
        danoBase: cfg.danoBase,
        tipoDeDano: TipoDeDano.RAIO,
        distancia: Distancia.DISTANCIA,
        fonteDeAtaque: 'magico',
      },
      Elemento.RAIO,
    );
  }

  protected override executar(
    usuario: Personagem,
    contexto: ContextoDeHabilidade,
    alvos: readonly Combatente[],
  ): ResultadoDeHabilidade {
    const primario = alvos[0];
    if (primario === undefined || !primario.estaVivo()) {
      return this.falha('Nenhum alvo válido para Corrente Elétrica.');
    }

    const cfg = CONFIG.mago.correnteEletrica;
    const eficiencia = this.eficiencia(usuario.nivel);
    const ordem = [
      primario,
      ...contexto.inimigos.filter(
        (inimigo) => inimigo !== primario && inimigo.estaVivo(),
      ),
    ].slice(0, cfg.maximoDeAlvos);

    let danoTotal = 0;
    const afetados: string[] = [];

    for (let indice = 0; indice < ordem.length; indice += 1) {
      const alvo = ordem[indice];
      if (alvo === undefined || !alvo.estaVivo()) continue;

      let dano =
        (usuario.ataqueMagico * cfg.multiplicadorDeAtaque + cfg.danoBase) *
        eficiencia *
        Math.pow(cfg.fatorDeSalto, indice);
      if (
        alvo.temEfeito?.(TipoDeEfeito.MOLHADO) === true ||
        alvo.temEfeito?.(TipoDeEfeito.ATORDOADO) === true
      ) {
        dano *= 1 + cfg.bonusCondicional;
      }

      const resultado = this.causarDano(
        usuario,
        alvo,
        contexto,
        dano,
        TipoDeDano.RAIO,
        { distancia: Distancia.DISTANCIA },
      );
      danoTotal += resultado.danoFinal;
      afetados.push(alvo.nome);
    }

    return this.sucesso(
      `${usuario.nome} usa Corrente Elétrica em ${afetados.join(
        ', ',
      )}: ${Math.round(danoTotal)} de dano.`,
      { danoCausado: danoTotal, alvosAfetados: afetados },
    );
  }
}

/** Choque Atordoante: chance de Atordoado, garantida contra Molhado. */
class ChoqueAtordoante extends MagiaElementalAlvoUnico {
  public constructor() {
    const cfg = CONFIG.mago.choqueAtordoante;
    super(
      {
        nome: 'Choque Atordoante',
        descricao:
          'Dano de raio e chance de Atordoar; contra alvo Molhado o atordoamento é garantido.',
        tipoDeAlvo: TipoDeAlvo.INIMIGO,
        custoDeManaBase: 0,
        custoDeManaPercentual: cfg.custoDeManaPercentual,
        cooldownBase: cfg.cooldown,
        nivelMinimoDesbloqueio: cfg.nivelMinimo,
        multiplicadorDeAtaque: cfg.multiplicadorDeAtaque,
        danoBase: cfg.danoBase,
        tipoDeDano: TipoDeDano.RAIO,
        distancia: Distancia.DISTANCIA,
        fonteDeAtaque: 'magico',
        aoAtingir: (usuario, alvo, _resultado, contexto) => {
          const chance =
            alvo.temEfeito?.(TipoDeEfeito.MOLHADO) === true
              ? cfg.chanceDeAtordoarMolhado
              : cfg.chanceDeAtordoar;
          if (contexto.proximoAleatorio() < chance) {
            alvo.aplicarEfeito(new Atordoado(1, usuario));
          }
        },
      },
      Elemento.RAIO,
    );
  }
}

/** Tempestade de Raios avançada: 4 raios em alvos aleatórios vivos. */
class TempestadeDeRaiosAvancada extends MagiaElemental {
  public constructor(requisito: (usuario: Personagem) => boolean) {
    const cfg = CONFIG.mago.tempestadeDeRaiosAvancada;
    super(
      {
        nome: 'Tempestade de Raios Avançada',
        descricao:
          'Quatro raios em inimigos aleatórios, com +25% de chance de crítico.',
        tipoDeAlvo: TipoDeAlvo.INIMIGOS_EM_AREA,
        custoDeManaBase: 0,
        custoDeManaPercentual: cfg.custoDeManaPercentual,
        cooldownBase: cfg.cooldown,
        nivelMinimoDesbloqueio: cfg.nivelMinimo,
      },
      Elemento.RAIO,
      requisito,
    );
  }

  protected executar(
    usuario: Personagem,
    contexto: ContextoDeHabilidade,
    _alvos: readonly Combatente[],
  ): ResultadoDeHabilidade {
    const cfg = CONFIG.mago.tempestadeDeRaiosAvancada;
    const eficiencia = this.eficiencia(usuario.nivel);
    let danoTotal = 0;
    const afetados: string[] = [];

    for (let raio = 0; raio < cfg.quantidadeDeRaios; raio += 1) {
      const vivos = contexto.inimigos.filter((inimigo) => inimigo.estaVivo());
      if (vivos.length === 0) break;

      const indice = Math.floor(contexto.proximoAleatorio() * vivos.length);
      const alvo = vivos[Math.min(indice, vivos.length - 1)];
      if (alvo === undefined) break;

      const dano =
        (usuario.ataqueMagico * cfg.multiplicadorDeAtaque + cfg.danoBase) *
        eficiencia;
      const resultado = this.causarDano(
        usuario,
        alvo,
        contexto,
        dano,
        TipoDeDano.RAIO,
        {
          distancia: Distancia.DISTANCIA,
          chanceDeCritico: Math.min(
            1,
            usuario.chanceDeCriticoBase + cfg.bonusDeCritico,
          ),
        },
      );
      danoTotal += resultado.danoFinal;
      afetados.push(alvo.nome);
    }

    if (afetados.length === 0) {
      return this.falha('Nenhum alvo vivo atingido.');
    }
    return this.sucesso(
      `${usuario.nome} lança Tempestade de Raios: ${Math.round(
        danoTotal,
      )} de dano em ${afetados.join(', ')}.`,
      { danoCausado: danoTotal, alvosAfetados: afetados },
    );
  }
}

/** Vapor Escaldante: combo de Queimadura + Molhado. */
class VaporEscaldante extends MagiaElementalEmArea {
  public constructor(requisito: (usuario: Personagem) => boolean) {
    const cfg = CONFIG.mago.vaporEscaldante;
    super(
      {
        nome: 'Vapor Escaldante',
        descricao:
          'Dano em área; alvos queimando e molhados recebem mais dano, perdem os efeitos e ficam lentos.',
        tipoDeAlvo: TipoDeAlvo.INIMIGOS_EM_AREA,
        custoDeManaBase: 0,
        custoDeManaPercentual: cfg.custoDeManaPercentual,
        cooldownBase: cfg.cooldown,
        nivelMinimoDesbloqueio: cfg.nivelMinimo,
        multiplicadorDeAtaque: cfg.multiplicadorDeAtaque,
        danoBase: cfg.danoBase,
        tipoDeDano: TipoDeDano.FOGO,
        distancia: Distancia.DISTANCIA,
        fonteDeAtaque: 'magico',
      },
      Elemento.FOGO,
      requisito,
    );
  }

  protected override executar(
    usuario: Personagem,
    contexto: ContextoDeHabilidade,
    alvos: readonly Combatente[],
  ): ResultadoDeHabilidade {
    const cfg = CONFIG.mago.vaporEscaldante;
    const eficiencia = this.eficiencia(usuario.nivel);
    let danoTotal = 0;
    const afetados: string[] = [];

    for (const alvo of alvos) {
      if (!alvo.estaVivo()) continue;

      const queimando =
        alvo.temEfeito?.(TipoDeEfeito.QUEIMADURA) === true;
      const molhado = alvo.temEfeito?.(TipoDeEfeito.MOLHADO) === true;
      const combo = queimando && molhado;
      const multiplicador = combo
        ? cfg.multiplicadorDeAtaqueCombo
        : cfg.multiplicadorDeAtaque;
      const dano =
        (usuario.ataqueMagico * multiplicador + cfg.danoBase) * eficiencia;

      const resultado = this.causarDano(
        usuario,
        alvo,
        contexto,
        dano,
        TipoDeDano.FOGO,
        { distancia: Distancia.DISTANCIA },
      );
      danoTotal += resultado.danoFinal;
      afetados.push(alvo.nome);

      if (combo && alvo.estaVivo()) {
        alvo.removerEfeito(TipoDeEfeito.QUEIMADURA);
        alvo.removerEfeito(TipoDeEfeito.MOLHADO);
        alvo.aplicarEfeito(
          new Lentidao(
            CONFIG.mago.novaGelida.lentidao.reducaoDeAgilidade,
            cfg.duracaoLentidao,
            usuario,
          ),
        );
      }
    }

    if (afetados.length === 0) {
      return this.falha('Nenhum alvo vivo atingido.');
    }
    return this.sucesso(
      `${usuario.nome} usa Vapor Escaldante em ${afetados.join(
        ', ',
      )}: ${Math.round(danoTotal)} de dano.`,
      { danoCausado: danoTotal, alvosAfetados: afetados },
    );
  }
}

/** Prisma Elemental: três acertos elementais no mesmo alvo. */
class PrismaElemental extends MagiaElementalAlvoUnico {
  public constructor(requisito: (usuario: Personagem) => boolean) {
    const cfg = CONFIG.mago.prismaElemental;
    super(
      {
        nome: 'Prisma Elemental',
        descricao:
          'Três acertos no mesmo alvo (fogo, gelo e raio), cada um com seu efeito.',
        tipoDeAlvo: TipoDeAlvo.INIMIGO,
        custoDeManaBase: 0,
        custoDeManaPercentual: cfg.custoDeManaPercentual,
        cooldownBase: cfg.cooldown,
        nivelMinimoDesbloqueio: cfg.nivelMinimo,
        multiplicadorDeAtaque: cfg.multiplicadorDeAtaque,
        danoBase: cfg.danoBase,
        tipoDeDano: TipoDeDano.MAGICO,
        distancia: Distancia.DISTANCIA,
        fonteDeAtaque: 'magico',
      },
      Elemento.FOGO,
      requisito,
    );
  }

  protected override aoUsarComSucesso(usuario: Personagem): void {
    usuario.registrarUsoDeElemento(Elemento.FOGO);
    usuario.registrarUsoDeElemento(Elemento.GELO);
    usuario.registrarUsoDeElemento(Elemento.RAIO);
  }

  protected override executar(
    usuario: Personagem,
    contexto: ContextoDeHabilidade,
    alvos: readonly Combatente[],
  ): ResultadoDeHabilidade {
    const alvo = alvos[0];
    if (alvo === undefined || !alvo.estaVivo()) {
      return this.falha('Nenhum alvo válido para Prisma Elemental.');
    }

    const cfg = CONFIG.mago.prismaElemental;
    const eficiencia = this.eficiencia(usuario.nivel);
    const dano =
      (usuario.ataqueMagico * cfg.multiplicadorDeAtaque + cfg.danoBase) *
      eficiencia;
    const tipos = [TipoDeDano.FOGO, TipoDeDano.GELO, TipoDeDano.RAIO];
    let danoTotal = 0;

    for (const tipo of tipos) {
      if (!alvo.estaVivo()) break;
      const resultado = this.causarDano(usuario, alvo, contexto, dano, tipo, {
        distancia: Distancia.DISTANCIA,
      });
      danoTotal += resultado.danoFinal;

      if (!alvo.estaVivo()) break;
      if (tipo === TipoDeDano.FOGO) {
        alvo.aplicarEfeito(
          new Queimadura(
            Math.round(cfg.queimaduraPotencia * eficiencia),
            cfg.queimaduraDuracao,
            usuario,
          ),
        );
      } else if (tipo === TipoDeDano.GELO) {
        alvo.aplicarEfeito(
          new Lentidao(
            CONFIG.mago.novaGelida.lentidao.reducaoDeAgilidade,
            cfg.lentidaoDuracao,
            usuario,
          ),
        );
      } else if (contexto.proximoAleatorio() < cfg.chanceDeAtordoar) {
        alvo.aplicarEfeito(new Atordoado(1, usuario));
      }
    }

    return this.sucesso(
      `${usuario.nome} usa Prisma Elemental em ${alvo.nome}: ${Math.round(
        danoTotal,
      )} de dano.`,
      { danoCausado: danoTotal, alvosAfetados: [alvo.nome] },
    );
  }
}

/** Cataclismo: ultimate que aplica os três efeitos elementais. */
class Cataclismo extends MagiaElementalEmArea {
  public constructor(requisito: (usuario: Personagem) => boolean) {
    const cfg = CONFIG.mago.cataclismo;
    super(
      {
        nome: 'Cataclismo',
        descricao:
          'Dano mágico devastador em área; sobreviventes recebem Queimadura, Lentidão e Molhado.',
        tipoDeAlvo: TipoDeAlvo.INIMIGOS_EM_AREA,
        custoDeManaBase: 0,
        custoDeManaPercentual: cfg.custoDeManaPercentual,
        cooldownBase: cfg.cooldown,
        nivelMinimoDesbloqueio: cfg.nivelMinimo,
        multiplicadorDeAtaque: cfg.multiplicadorDeAtaque,
        danoBase: cfg.danoBase,
        tipoDeDano: TipoDeDano.MAGICO,
        distancia: Distancia.DISTANCIA,
        fonteDeAtaque: 'magico',
        aoAtingir: (usuario, alvo) => {
          const eficiencia = usuario.eficienciaDasHabilidades;
          alvo.aplicarEfeito(
            new Queimadura(
              Math.round(cfg.potenciaQueimadura * eficiencia),
              cfg.duracaoQueimadura,
              usuario,
            ),
          );
          alvo.aplicarEfeito(
            new Lentidao(
              CONFIG.mago.novaGelida.lentidao.reducaoDeAgilidade,
              cfg.duracaoLentidao,
              usuario,
            ),
          );
          alvo.aplicarEfeito(new Molhado(cfg.duracaoMolhado, usuario));
        },
      },
      Elemento.FOGO,
      requisito,
    );
  }

  protected override aoUsarComSucesso(usuario: Personagem): void {
    usuario.registrarUsoDeElemento(Elemento.FOGO);
    usuario.registrarUsoDeElemento(Elemento.GELO);
    usuario.registrarUsoDeElemento(Elemento.RAIO);
  }
}

/**
 * Cria as magias novas do Mago.
 * Os predicados de desbloqueio vêm da instância para manter o estado de uso
 * dentro do próprio personagem.
 */
export function criarMagiasElementais(
  requisitos: RequisitosDeMago,
): Habilidade[] {
  return [
    new EscudoArcano(),
    new TempestadeArcana(),
    new Meditacao(),
    new MuralhaDeChamas(),
    new ExplosaoIgnea(),
    new ChuvaDeMeteoros(requisitos.focoFogo),
    new NovaGelida(),
    new PrisaoDeGelo(),
    new EraGlacial(requisitos.focoGelo),
    new NuvemDeTempestade(),
    new CorrenteEletrica(),
    new ChoqueAtordoante(),
    new TempestadeDeRaiosAvancada(requisitos.focoRaio),
    new VaporEscaldante(requisitos.maestria),
    new PrismaElemental(requisitos.maestria),
    new Cataclismo(requisitos.maestria),
  ];
}
