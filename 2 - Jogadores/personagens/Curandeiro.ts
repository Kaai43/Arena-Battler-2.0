/**
 * Curandeiro: suporte direto e sustentação.
 *
 * Cura Simples e Cura Restauradora mudam de comportamento entre SOLO e PARTY.
 * Em SOLO, o alvo é sempre o próprio Curandeiro.
 */

import type { ContextoDeHabilidade } from '../nucleo/Tipos';
import type { EfeitoDeStatus } from '../nucleo/EfeitoDeStatus';
import type {
  Combatente,
  ResultadoDeHabilidade,
} from '../nucleo/Tipos';
import { HabilidadeComAliados } from '../nucleo/Habilidade';
import { Personagem } from '../nucleo/Personagem';
import {
  CONFIG,
  STATUS_BASE,
  duracaoAjustadaPorCarisma,
  fatorDeCarisma,
} from '../nucleo/Config';
import {
  Atributo,
  ClasseDePersonagem,
  TipoDeAlvo,
  TipoDeEfeito,
} from '../nucleo/Tipos';
import { Regeneracao, EfeitoDeBarreira } from '../nucleo/EfeitoDeStatus';

/** Potência base de uma cura do Curandeiro. */
function potenciaDeCura(usuario: Personagem, eficiencia: number): number {
  const config = CONFIG.curandeiro.curaSimples;
  const inteligencia = usuario.atributo(Atributo.INTELIGENCIA);
  const carisma = usuario.atributo(Atributo.CARISMA);
  return (
    (inteligencia * config.multiplicadorDeFoco +
      carisma * config.multiplicadorDeCarisma +
      config.curaBase) *
    eficiencia *
    fatorDeCarisma(carisma)
  );
}

/** Cura direta: base de sustentação do Curandeiro, com foco em um aliado. */
class CuraSimples extends HabilidadeComAliados {
  /** Configura a habilidade com o custo e o cooldown da classe. */
  public constructor() {
    super({
      nome: 'Cura Simples',
      descricao:
        'Cura um aliado (ou a si mesmo em SOLO) com potência baseada em INT e CAR.',
      tipoDeAlvo: TipoDeAlvo.ALIADO,
      custoDeManaBase: CONFIG.curandeiro.curaSimples.custoDeMana,
      cooldownBase: CONFIG.curandeiro.curaSimples.cooldown,
    });
  }

  /** Em SOLO, o alvo é sempre o próprio usuário e a cura recebe um bônus. */
  protected executarEmSolo(
    usuario: Personagem,
    _contexto: ContextoDeHabilidade,
    _alvos: readonly Combatente[],
  ): ResultadoDeHabilidade {
    const bonus = CONFIG.curandeiro.curaSimples.bonusModoSolo;
    return this.curarAlvo(usuario, usuario, bonus);
  }

  /** Em PARTY, cura o primeiro aliado válido escolhido. */
  protected executarEmParty(
    usuario: Personagem,
    _contexto: ContextoDeHabilidade,
    alvos: readonly Combatente[],
  ): ResultadoDeHabilidade {
    const alvo = alvos.find((candidato): candidato is Personagem =>
      candidato instanceof Personagem,
    );
    if (alvo === undefined) {
      return this.falha('Nenhum aliado válido para Cura Simples.');
    }
    return this.curarAlvo(usuario, alvo, 1);
  }

  /** Calcula e aplica a cura, devolvendo um resultado legível. */
  private curarAlvo(
    usuario: Personagem,
    alvo: Personagem,
    multiplicador: number,
  ): ResultadoDeHabilidade {
    if (!alvo.estaVivo()) {
      return this.falha(`${alvo.nome} está morto e não pode ser curado.`);
    }
    const valor = potenciaDeCura(usuario, usuario.eficienciaDasHabilidades) * multiplicador;
    const curado = alvo.curar(valor, usuario);
    return this.sucesso(
      `${usuario.nome} cura ${alvo.nome} em ${Math.round(curado)} pontos de vida.`,
      { curaRealizada: curado, alvosAfetados: [alvo.nome] },
    );
  }
}

/** Cura com regeneração e limpeza de efeitos negativos. */
class CuraRestauradora extends HabilidadeComAliados {
  /** Configura a habilidade com o custo e o cooldown da classe. */
  public constructor() {
    super({
      nome: 'Cura Restauradora',
      descricao:
        'Cura, aplica Regeneração e remove Sangramento/Veneno. Em níveis altos atinge até 2 aliados.',
      tipoDeAlvo: TipoDeAlvo.ALIADO,
      custoDeManaBase: CONFIG.curandeiro.curaRestauradora.custoDeMana,
      cooldownBase: CONFIG.curandeiro.curaRestauradora.cooldown,
    });
  }

  /** Em SOLO, restaura apenas o próprio Curandeiro. */
  protected executarEmSolo(
    usuario: Personagem,
    contexto: ContextoDeHabilidade,
    _alvos: readonly Combatente[],
  ): ResultadoDeHabilidade {
    return this.restaurar(usuario, [usuario], contexto);
  }

  /**
   * Em PARTY, atinge um aliado; a partir do nível configurado, atinge até dois.
   */
  protected executarEmParty(
    usuario: Personagem,
    contexto: ContextoDeHabilidade,
    alvos: readonly Combatente[],
  ): ResultadoDeHabilidade {
    const candidatos = alvos.filter(
      (alvo): alvo is Personagem =>
        alvo instanceof Personagem && alvo.estaVivo(),
    );
    const limite =
      usuario.nivel >= CONFIG.curandeiro.curaRestauradora.nivelParaDoisAlvos
        ? 2
        : 1;
    const escolhidos = candidatos.slice(0, limite);
    if (escolhidos.length === 0) {
      return this.falha('Nenhum aliado válido para Cura Restauradora.');
    }
    return this.restaurar(usuario, escolhidos, contexto);
  }

  /**
   * Aplica cura e Regeneração em cada alvo vivo e remove Sangramento/Veneno.
   * A regeneração é proporcional à cura para manter o efeito relevante em
   * níveis altos sem torná-lo uma segunda cura completa.
   */
  private restaurar(
    usuario: Personagem,
    alvos: readonly Personagem[],
    _contexto: ContextoDeHabilidade,
  ): ResultadoDeHabilidade {
    const config = CONFIG.curandeiro.curaRestauradora;
    const eficiencia = usuario.eficienciaDasHabilidades;
    const carisma = usuario.atributo(Atributo.CARISMA);
    const inteligencia = usuario.atributo(Atributo.INTELIGENCIA);

    const potencia =
      (inteligencia * config.multiplicadorDeFoco +
        carisma * config.multiplicadorDeCarisma +
        config.curaBase) *
      eficiencia *
      fatorDeCarisma(carisma);

    const duracao = duracaoAjustadaPorCarisma(
      config.duracaoBaseDaRegeneracao + Math.floor(carisma / 5),
      carisma,
    );

    let curaTotal = 0;
    let efeitos: EfeitoDeStatus[] = [];
    const alvosAfetados: string[] = [];
    const removidos: string[] = [];

    for (const alvo of alvos) {
      if (!alvo.estaVivo()) continue;
      curaTotal += alvo.curar(potencia, usuario);

      const regeneracao = new Regeneracao(
        Math.max(
          1,
          Math.round(potencia * config.fracaoDaCuraComoRegeneracao),
        ),
        duracao,
        usuario,
      );
      alvo.aplicarEfeito(regeneracao);
      efeitos.push(regeneracao);

      if (alvo.removerEfeito(TipoDeEfeito.SANGRAMENTO)) {
        removidos.push(`Sangramento de ${alvo.nome}`);
      }
      if (alvo.removerEfeito(TipoDeEfeito.VENENO)) {
        removidos.push(`Veneno de ${alvo.nome}`);
      }
      alvosAfetados.push(alvo.nome);
    }

    const textoRemovidos =
      removidos.length > 0
        ? ` Penalidades removidas: ${removidos.join(', ')}.`
        : '';

    return this.sucesso(
      `${usuario.nome} usa Cura Restauradora em ${alvosAfetados.join(
        ', ',
      )}: +${Math.round(curaTotal)} PV e Regeneração por ${duracao} turnos.${textoRemovidos}`,
      {
        curaRealizada: curaTotal,
        efeitos,
        alvosAfetados,
      },
    );
  }
}

/** Cura em grupo: versão de área da Cura Simples. */
class CuraEmGrupo extends HabilidadeComAliados {
  public constructor() {
    const cfg = CONFIG.curandeiro.curaEmGrupo;
    super({
      nome: 'Cura em Grupo',
      descricao:
        'Cura todos os aliados vivos com metade da potência da Cura Simples.',
      tipoDeAlvo: TipoDeAlvo.ALIADOS_EM_GRUPO,
      custoDeManaBase:
        CONFIG.curandeiro.curaSimples.custoDeMana *
        cfg.multiplicadorDeCustoDaCuraSimples,
      cooldownBase: cfg.cooldown,
      nivelMinimoDesbloqueio: cfg.nivelMinimo,
    });
  }

  protected executarEmSolo(
    usuario: Personagem,
    contexto: ContextoDeHabilidade,
    _alvos: readonly Combatente[],
  ): ResultadoDeHabilidade {
    return this.curar(
      usuario,
      [usuario],
      contexto,
      CONFIG.curandeiro.curaSimples.bonusModoSolo,
    );
  }

  protected executarEmParty(
    usuario: Personagem,
    contexto: ContextoDeHabilidade,
    alvos: readonly Combatente[],
  ): ResultadoDeHabilidade {
    const aliados = alvos.filter(
      (alvo): alvo is Personagem =>
        alvo instanceof Personagem && alvo.estaVivo(),
    );
    if (aliados.length === 0) {
      return this.falha('Nenhum aliado vivo para Cura em Grupo.');
    }
    return this.curar(usuario, aliados, contexto, 1);
  }

  private curar(
    usuario: Personagem,
    alvos: readonly Personagem[],
    _contexto: ContextoDeHabilidade,
    multiplicadorDeModo: number,
  ): ResultadoDeHabilidade {
    const cfg = CONFIG.curandeiro.curaEmGrupo;
    const potencia =
      potenciaDeCura(usuario, usuario.eficienciaDasHabilidades) *
      cfg.multiplicadorDePotencia *
      multiplicadorDeModo;

    let curaTotal = 0;
    const afetados: string[] = [];
    for (const alvo of alvos) {
      if (!alvo.estaVivo()) continue;
      curaTotal += alvo.curar(potencia, usuario);
      afetados.push(alvo.nome);
    }

    if (afetados.length === 0) {
      return this.falha('Nenhum aliado pôde ser curado.');
    }
    return this.sucesso(
      `${usuario.nome} usa Cura em Grupo em ${afetados.join(
        ', ',
      )}: +${Math.round(curaTotal)} PV.`,
      { curaRealizada: curaTotal, alvosAfetados: afetados },
    );
  }
}

/** Escudo de Luz: barreira em um aliado, proporcional à potência de cura. */
class EscudoDeLuz extends HabilidadeComAliados {
  public constructor() {
    const cfg = CONFIG.curandeiro.escudoDeLuz;
    super({
      nome: 'Escudo de Luz',
      descricao:
        'Cria uma barreira que absorve dano de um aliado por 3 turnos.',
      tipoDeAlvo: TipoDeAlvo.ALIADO,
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
    return this.aplicar(usuario, usuario);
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
      return this.falha('Nenhum aliado válido para Escudo de Luz.');
    }
    return this.aplicar(usuario, alvo);
  }

  private aplicar(
    usuario: Personagem,
    alvo: Personagem,
  ): ResultadoDeHabilidade {
    const cfg = CONFIG.curandeiro.escudoDeLuz;
    const capacidade =
      potenciaDeCura(usuario, usuario.eficienciaDasHabilidades) *
      cfg.multiplicadorDePotencia;

    alvo.removerEfeito(TipoDeEfeito.BARREIRA_DE_LUZ);
    const barreira = new EfeitoDeBarreira(
      TipoDeEfeito.BARREIRA_DE_LUZ,
      'Escudo de Luz',
      capacidade,
      cfg.duracao,
      usuario,
    );
    alvo.aplicarEfeito(barreira);

    return this.sucesso(
      `${usuario.nome} envolve ${alvo.nome} em Escudo de Luz: ${Math.round(
        capacidade,
      )} de absorção por ${cfg.duracao} turnos.`,
      { efeitos: [barreira], alvosAfetados: [alvo.nome] },
    );
  }
}

/** Reviver: traz um aliado morto de volta em PARTY, uma vez por combate. */
class Reviver extends HabilidadeComAliados {
  public constructor() {
    const cfg = CONFIG.curandeiro.reviver;
    super({
      nome: 'Reviver',
      descricao:
        'Revive um aliado morto com 30% da vida máxima. Indisponível em SOLO.',
      tipoDeAlvo: TipoDeAlvo.ALIADO,
      custoDeManaBase: cfg.custoDeMana,
      cooldownBase: cfg.cooldown,
      nivelMinimoDesbloqueio: cfg.nivelMinimo,
      usosMaximosPorCombate: cfg.usosMaximosPorCombate,
    });
  }

  protected permiteAlvoMorto(): boolean {
    return true;
  }

  protected executarEmSolo(
    _usuario: Personagem,
    _contexto: ContextoDeHabilidade,
    _alvos: readonly Combatente[],
  ): ResultadoDeHabilidade {
    return this.falha('Reviver é indisponível em SOLO.');
  }

  protected executarEmParty(
    usuario: Personagem,
    _contexto: ContextoDeHabilidade,
    alvos: readonly Combatente[],
  ): ResultadoDeHabilidade {
    const alvo = alvos.find(
      (candidato): candidato is Personagem =>
        candidato instanceof Personagem && !candidato.estaVivo(),
    );
    if (alvo === undefined) {
      return this.falha('Nenhum aliado morto válido para Reviver.');
    }

    const cfg = CONFIG.curandeiro.reviver;
    if (!alvo.revivir(cfg.fracaoDaVidaMaxima)) {
      return this.falha(`${alvo.nome} não pôde ser revivido.`);
    }

    return this.sucesso(
      `${usuario.nome} revive ${alvo.nome} com ${Math.round(
        alvo.pontosDeVida,
      )} PV.`,
      { curaRealizada: alvo.pontosDeVida, alvosAfetados: [alvo.nome] },
    );
  }
}

/** Curandeiro: suporte com cura direta e limpeza de efeitos. */
export class Curandeiro extends Personagem {
  public constructor(nome: string, nivelInicial = 1) {
    super(nome, nivelInicial);
  }

  public get classe(): ClasseDePersonagem {
    return ClasseDePersonagem.CURANDEIRO;
  }

  public get usaMana(): boolean {
    return true;
  }

  protected definirAtributosBase(): Readonly<Record<Atributo, number>> {
    return STATUS_BASE[ClasseDePersonagem.CURANDEIRO];
  }

  protected criarHabilidades(): HabilidadeComAliados[] {
    return [
      new CuraSimples(),
      new CuraRestauradora(),
      new CuraEmGrupo(),
      new EscudoDeLuz(),
      new Reviver(),
    ];
  }
}
