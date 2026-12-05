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
import { Regeneracao } from '../nucleo/EfeitoDeStatus';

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
    return [new CuraSimples(), new CuraRestauradora()];
  }
}
