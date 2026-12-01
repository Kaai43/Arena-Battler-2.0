/**
 * Base abstrata das habilidades.
 *
 * A classe concentra validação de uso, custo, cooldown, eficiência e resolução
 * de alvos. As habilidades concretas apenas implementam o efeito em si.
 */

import type { ContextoDeHabilidade } from './Tipos';
import type { EfeitoDeStatus } from './EfeitoDeStatus';
import type { Personagem } from './Personagem';
import type {
  Ataque,
  Combatente,
  FlagsDeAtaque,
  ResultadoDeDano,
  ResultadoDeHabilidade,
} from './Tipos';
import {
  Distancia,
  ModoDeJogo,
  TipoDeAlvo,
  TipoDeDano,
} from './Tipos';
import {
  CONFIG,
  eficienciaHabilidade,
  limitar,
  marcosAtingidos,
} from './Config';

/** Opções de construção de uma habilidade. */
export interface OpcoesHabilidade {
  readonly nome: string;
  readonly descricao: string;
  readonly tipoDeAlvo: TipoDeAlvo;
  readonly custoDeManaBase: number;
  readonly cooldownBase: number;
  readonly nivelMinimoDesbloqueio?: number;
}

/** Auxiliar para preencher resultados de habilidade. */
export interface DadosDoResultado {
  readonly danoCausado?: number;
  readonly curaRealizada?: number;
  readonly efeitos?: readonly EfeitoDeStatus[];
  readonly alvosAfetados?: readonly string[];
}

/**
 * Classe abstrata base.
 *
 * Nenhuma subclasse deve sobrescrever `usar`: o fluxo de validação, gasto de
 * mana, início de cooldown e chamada a `executar` é comum.
 */
export abstract class Habilidade {
  public readonly nome: string;
  public readonly descricao: string;
  public readonly tipoDeAlvo: TipoDeAlvo;
  public readonly custoDeManaBase: number;
  public readonly cooldownBase: number;
  public readonly nivelMinimoDesbloqueio: number;

  private turnosDeRecarga = 0;

  protected constructor(opcoes: OpcoesHabilidade) {
    this.nome = opcoes.nome;
    this.descricao = opcoes.descricao;
    this.tipoDeAlvo = opcoes.tipoDeAlvo;
    this.custoDeManaBase = Math.max(0, opcoes.custoDeManaBase);
    this.cooldownBase = Math.max(0, opcoes.cooldownBase);
    this.nivelMinimoDesbloqueio = Math.max(1, opcoes.nivelMinimoDesbloqueio ?? 1);
  }

  // --- Consulta e escalas -------------------------------------------------

  public get recargaRestante(): number {
    return this.turnosDeRecarga;
  }

  public get disponivelPorCooldown(): boolean {
    return this.turnosDeRecarga <= 0;
  }

  public eficiencia(nivelDoUsuario: number): number {
    return eficienciaHabilidade(nivelDoUsuario);
  }

  /** Custo atual, com desconto cumulativo a cada marco de nível. */
  public custoAtual(nivelDoUsuario: number): number {
    const marcos = marcosAtingidos(nivelDoUsuario);
    const fator = Math.max(0, 1 - marcos * CONFIG.reducaoDeCustoPorMarco);
    return Math.max(0, Math.round(this.custoDeManaBase * fator));
  }

  /** Cooldown atual, reduzido nos marcos e nunca abaixo de 1 (se houver). */
  public cooldownAtual(nivelDoUsuario: number): number {
    if (this.cooldownBase <= 0) return 0;
    const marcos = marcosAtingidos(nivelDoUsuario);
    return Math.max(
      1,
      this.cooldownBase - marcos * CONFIG.reducaoDeCooldownPorMarco,
    );
  }

  public reduzirCooldown(): void {
    this.turnosDeRecarga = Math.max(0, this.turnosDeRecarga - 1);
  }

  public iniciarCooldown(nivelDoUsuario: number): void {
    this.turnosDeRecarga = this.cooldownAtual(nivelDoUsuario);
  }

  /** Zera a recarga (usado por recuperarTotalmente entre batalhas). */
  public zerarCooldown(): void {
    this.turnosDeRecarga = 0;
  }

  /** Pode ser sobrescrito por habilidades com requisitos especiais. */
  public desbloqueada(usuario: Personagem): boolean {
    return usuario.nivel >= this.nivelMinimoDesbloqueio;
  }

  // --- Validação ----------------------------------------------------------

  /** Verifica todas as condições de uso. */
  public podeUsar(
    usuario: Personagem,
    contexto: ContextoDeHabilidade,
    alvos?: readonly Combatente[],
  ): boolean {
    return this.motivoParaNaoUsar(usuario, contexto, alvos) === null;
  }

  /** Retorna uma mensagem explicando o bloqueio, ou null se estiver tudo ok. */
  public motivoParaNaoUsar(
    usuario: Personagem,
    contexto: ContextoDeHabilidade,
    alvos?: readonly Combatente[],
  ): string | null {
    if (!usuario.estaVivo()) {
      return `${usuario.nome} está morto e não pode agir.`;
    }
    if (!usuario.podeAgir) {
      return `${usuario.nome} está atordoado e perdeu o turno.`;
    }
    if (!this.desbloqueada(usuario)) {
      return `A habilidade "${this.nome}" ainda não está desbloqueada para ${usuario.nome}.`;
    }
    if (this.turnosDeRecarga > 0) {
      return `A habilidade "${this.nome}" está em recarga por ${this.turnosDeRecarga} turno(s).`;
    }
    if (usuario.mana < this.custoAtual(usuario.nivel)) {
      return `Mana insuficiente para "${this.nome}" (necessário ${this.custoAtual(
        usuario.nivel,
      )}, disponível ${usuario.mana}).`;
    }
    const resolucao = this.resolverAlvos(usuario, contexto, alvos);
    if ('erro' in resolucao) {
      return resolucao.erro;
    }
    return null;
  }

  // --- Uso ----------------------------------------------------------------

  /**
   * Fluxo público de uso. Valida, resolve alvos, executa, cobra mana e inicia
   * cooldown somente em caso de sucesso.
   */
  public usar(
    usuario: Personagem,
    contexto: ContextoDeHabilidade,
    alvos?: readonly Combatente[],
  ): ResultadoDeHabilidade {
    const motivo = this.motivoParaNaoUsar(usuario, contexto, alvos);
    if (motivo !== null) {
      return this.falha(motivo);
    }

    const resolucao = this.resolverAlvos(usuario, contexto, alvos);
    if ('erro' in resolucao) {
      return this.falha(resolucao.erro);
    }

    const resultado = this.executar(usuario, contexto, resolucao.alvos);
    if (!resultado.sucesso) {
      return resultado;
    }

    usuario.gastarMana(this.custoAtual(usuario.nivel));
    this.iniciarCooldown(usuario.nivel);
    this.aoUsarComSucesso(usuario);
    return resultado;
  }

  // --- Ganchos para subclasses -------------------------------------------

  protected abstract executar(
    usuario: Personagem,
    contexto: ContextoDeHabilidade,
    alvos: readonly Combatente[],
  ): ResultadoDeHabilidade;

  /** Chamado apenas após uso bem-sucedido (ex.: afinidade do Mago). */
  protected aoUsarComSucesso(_usuario: Personagem): void {
    // Gancho opcional.
  }

  // --- Resolução de alvos -------------------------------------------------

  protected resolverAlvos(
    usuario: Personagem,
    contexto: ContextoDeHabilidade,
    alvos?: readonly Combatente[],
  ):
    | { readonly alvos: readonly Combatente[] }
    | { readonly erro: string } {
    switch (this.tipoDeAlvo) {
      case TipoDeAlvo.SI_MESMO:
        return { alvos: [usuario] };

      case TipoDeAlvo.ALIADOS_EM_GRUPO: {
        const candidatos =
          contexto.modo === ModoDeJogo.SOLO
            ? [usuario]
            : contexto.aliados.filter((aliado) => aliado.estaVivo());
        if (
          usuario.estaVivo() &&
          !candidatos.some((aliado) => aliado === usuario)
        ) {
          candidatos.push(usuario);
        }
        if (candidatos.length === 0) {
          return { erro: `Não há aliados vivos para "${this.nome}".` };
        }
        return { alvos: candidatos };
      }

      case TipoDeAlvo.ALIADO: {
        if (contexto.modo === ModoDeJogo.SOLO) {
          return { alvos: [usuario] };
        }
        const validos = (alvos ?? []).filter(
          (alvo): alvo is Personagem =>
            contexto.aliados.some((aliado) => aliado === alvo) &&
            alvo.estaVivo(),
        );
        if (validos.length > 0) {
          return { alvos: validos };
        }
        if (alvos !== undefined && alvos.length > 0) {
          return { erro: `O alvo escolhido para "${this.nome}" é inválido ou está morto.` };
        }
        if (usuario.estaVivo()) {
          return { alvos: [usuario] };
        }
        return { erro: `Nenhum aliado válido para "${this.nome}".` };
      }

      case TipoDeAlvo.INIMIGO: {
        const validos = (alvos ?? []).filter(
          (alvo) =>
            contexto.inimigos.some((inimigo) => inimigo === alvo) && alvo.estaVivo(),
        );
        if (validos.length > 0) {
          return { alvos: [validos[0] as Combatente] };
        }
        if (alvos !== undefined && alvos.length > 0) {
          return { erro: `O inimigo escolhido para "${this.nome}" é inválido ou está morto.` };
        }
        const primeiroVivo = contexto.inimigos.find((inimigo) => inimigo.estaVivo());
        if (primeiroVivo !== undefined) {
          return { alvos: [primeiroVivo] };
        }
        return { erro: `Não há inimigos vivos para "${this.nome}".` };
      }

      case TipoDeAlvo.INIMIGOS_EM_AREA: {
        const vivos = contexto.inimigos.filter((inimigo) => inimigo.estaVivo());
        if (vivos.length === 0) {
          return { erro: `Não há inimigos vivos para "${this.nome}".` };
        }
        return { alvos: vivos };
      }

      default:
        return { erro: `Tipo de alvo desconhecido para "${this.nome}".` };
    }
  }

  // --- Auxiliares de dano/resultado --------------------------------------

  /** Monta e executa um ataque de habilidade contra um alvo. */
  protected causarDano(
    usuario: Personagem,
    alvo: Combatente,
    contexto: ContextoDeHabilidade,
    danoBruto: number,
    tipo: TipoDeDano,
    opcoes: {
      readonly distancia?: Distancia;
      readonly chanceDeCritico?: number;
      readonly multiplicadorCritico?: number;
      readonly flags?: FlagsDeAtaque;
    } = {},
  ): ResultadoDeDano {
    const ataque: Ataque = usuario.montarAtaque(contexto, {
      alvo,
      danoBruto,
      tipo,
      distancia: opcoes.distancia ?? Distancia.CORPO_A_CORPO,
      chanceDeCritico: opcoes.chanceDeCritico,
      multiplicadorCritico: opcoes.multiplicadorCritico,
      flags: opcoes.flags,
    });
    const resultado = alvo.receberDano(ataque, contexto);
    usuario.registrarDanoCausado(resultado.danoFinal);
    return resultado;
  }

  protected falha(mensagem: string): ResultadoDeHabilidade {
    return {
      sucesso: false,
      mensagem,
      efeitos: Object.freeze([]),
      danoCausado: 0,
      curaRealizada: 0,
      alvosAfetados: Object.freeze([]),
    };
  }

  protected sucesso(
    mensagem: string,
    dados: DadosDoResultado = {},
  ): ResultadoDeHabilidade {
    return {
      sucesso: true,
      mensagem,
      efeitos: Object.freeze([...(dados.efeitos ?? [])]),
      danoCausado: dados.danoCausado ?? 0,
      curaRealizada: dados.curaRealizada ?? 0,
      alvosAfetados: Object.freeze([...(dados.alvosAfetados ?? [])]),
    };
  }

  protected limitarChance(valor: number): number {
    return limitar(valor, CONFIG.chanceAcertoMinima, CONFIG.chanceAcertoMaxima);
  }
}

/**
 * Base para habilidades cujo comportamento muda entre SOLO e PARTY.
 *
 * As subclasses implementam as duas variantes e a classe base escolhe uma de
 * acordo com `contexto.modo`.
 */
export abstract class HabilidadeComAliados extends Habilidade {
  protected override executar(
    usuario: Personagem,
    contexto: ContextoDeHabilidade,
    alvos: readonly Combatente[],
  ): ResultadoDeHabilidade {
    return contexto.modo === ModoDeJogo.SOLO
      ? this.executarEmSolo(usuario, contexto, alvos)
      : this.executarEmParty(usuario, contexto, alvos);
  }

  protected abstract executarEmSolo(
    usuario: Personagem,
    contexto: ContextoDeHabilidade,
    alvos: readonly Combatente[],
  ): ResultadoDeHabilidade;

  protected abstract executarEmParty(
    usuario: Personagem,
    contexto: ContextoDeHabilidade,
    alvos: readonly Combatente[],
  ): ResultadoDeHabilidade;
}
