/**
 * Base abstrata das habilidades.
 *
 * Este arquivo concentra o fluxo comum a qualquer habilidade: validação de uso,
 * custo de mana, cooldown, eficiência por nível e resolução de alvos. As
 * habilidades concretas ficam nos arquivos das classes e implementam apenas o
 * efeito em si (dano, cura, buff etc.).
 */

import type { ContextoDeHabilidade } from './Tipos.js';
import type { EfeitoDeStatus } from './EfeitoDeStatus.js';
import type { Personagem } from './Personagem.js';
import { JogadorDerrotadoError } from '../modos-d3lwin/excecoes/JogadorDerrotadoError.js';
import type {
  Ataque,
  Combatente,
  FlagsDeAtaque,
  ResultadoDeDano,
  ResultadoDeHabilidade,
} from './Tipos.js';
import {
  Distancia,
  ModoDeJogo,
  TipoDeAlvo,
  TipoDeDano,
} from './Tipos.js';
import {
  CONFIG,
  eficienciaHabilidade,
  limitar,
  marcosAtingidos,
} from './Config.js';

/** Opções de construção de uma habilidade. */
export interface OpcoesHabilidade {
  /** Nome exibido e usado para localizar a habilidade. */
  readonly nome: string;
  /** Texto curto que explica o efeito da habilidade. */
  readonly descricao: string;
  /** Define como os alvos são escolhidos (próprio usuário, aliados, inimigos...). */
  readonly tipoDeAlvo: TipoDeAlvo;
  /** Custo de mana antes dos descontos por marco de nível. */
  readonly custoDeManaBase: number;
  /** Custo alternativo como fração da mana máxima (0.2 = 20%). */
  readonly custoDeManaPercentual?: number;
  /** Cooldown base em turnos, antes dos descontos por marco de nível. */
  readonly cooldownBase: number;
  /** Nível mínimo para a habilidade aparecer como desbloqueada. */
  readonly nivelMinimoDesbloqueio?: number;
  /** Limite de usos por combate; ausente significa sem limite. */
  readonly usosMaximosPorCombate?: number;
}

/** Dados opcionais para preencher um resultado de habilidade bem-sucedida. */
export interface DadosDoResultado {
  readonly danoCausado?: number;
  readonly curaRealizada?: number;
  readonly efeitos?: readonly EfeitoDeStatus[];
  readonly alvosAfetados?: readonly string[];
}

/**
 * Resultado interno da resolução de alvos.
 * Ou há uma lista de alvos válidos, ou há uma mensagem de erro.
 */
type ResolucaoDeAlvos =
  | { readonly alvos: readonly Combatente[] }
  | { readonly erro: string };

/**
 * Base de todas as habilidades.
 *
 * O método público `usar` nunca deve ser sobrescrito: ele concentra o fluxo de
 * validação, gasto de mana, início de cooldown e chamada ao método abstrato
 * `executar`.
 */
export abstract class Habilidade {
  public readonly nome: string;
  public readonly descricao: string;
  public readonly tipoDeAlvo: TipoDeAlvo;
  public readonly custoDeManaBase: number;
  public readonly custoDeManaPercentual: number;
  public readonly cooldownBase: number;
  public readonly nivelMinimoDesbloqueio: number;
  public readonly usosMaximosPorCombate: number;

  private turnosDeRecarga = 0;
  private usosNoCombate = 0;

  /** Inicializa os dados fixos da habilidade e normaliza valores negativos. */
  protected constructor(opcoes: OpcoesHabilidade) {
    this.nome = opcoes.nome;
    this.descricao = opcoes.descricao;
    this.tipoDeAlvo = opcoes.tipoDeAlvo;
    this.custoDeManaBase = Math.max(0, opcoes.custoDeManaBase);
    this.custoDeManaPercentual = Math.max(
      0,
      opcoes.custoDeManaPercentual ?? 0,
    );
    this.cooldownBase = Math.max(0, opcoes.cooldownBase);
    this.nivelMinimoDesbloqueio = Math.max(
      1,
      opcoes.nivelMinimoDesbloqueio ?? 1,
    );
    this.usosMaximosPorCombate =
      opcoes.usosMaximosPorCombate ?? Number.POSITIVE_INFINITY;
  }

  // --- Consulta e escalas -------------------------------------------------

  /** Quantidade de turnos restantes até a habilidade ficar disponível. */
  public get recargaRestante(): number {
    return this.turnosDeRecarga;
  }

  /** Verdadeiro quando a habilidade não está em recarga. */
  public get disponivelPorCooldown(): boolean {
    return this.turnosDeRecarga <= 0;
  }

  /** Eficiência aplicada aos efeitos da habilidade no nível informado. */
  public eficiencia(nivelDoUsuario: number): number {
    return eficienciaHabilidade(nivelDoUsuario);
  }

  /**
   * Custo atual em mana.
   * Habilidades percentuais usam a mana máxima do usuário; as demais mantêm o
   * desconto cumulativo por marco de nível.
   */
  public custoAtual(
    nivelDoUsuario: number,
    manaMaximaDoUsuario = 0,
  ): number {
    if (this.custoDeManaPercentual > 0) {
      return Math.max(
        0,
        Math.round(manaMaximaDoUsuario * this.custoDeManaPercentual),
      );
    }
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

  /** Avança a recarga em `turnos` (padrão 1), com piso em zero. */
  public reduzirCooldown(turnos = 1): void {
    this.turnosDeRecarga = Math.max(0, this.turnosDeRecarga - turnos);
  }

  /** Reinicia o contador de usos por combate. */
  public reiniciarUsosDoCombate(): void {
    this.usosNoCombate = 0;
  }

  /** Usos já realizados no combate atual. */
  public get usosNoCombateAtual(): number {
    return this.usosNoCombate;
  }

  /** Coloca a habilidade em recarga de acordo com o nível do usuário. */
  public iniciarCooldown(nivelDoUsuario: number): void {
    this.turnosDeRecarga = this.cooldownAtual(nivelDoUsuario);
  }

  /** Zera a recarga (usado por `recuperarTotalmente` entre batalhas). */
  public zerarCooldown(): void {
    this.turnosDeRecarga = 0;
  }

  /** Pode ser sobrescrito por habilidades com requisitos especiais. */
  public desbloqueada(usuario: Personagem): boolean {
    return usuario.nivel >= this.nivelMinimoDesbloqueio;
  }

  // --- Validação ----------------------------------------------------------

  /** Atalho que responde apenas "pode ou não pode usar". */
  public podeUsar(
    usuario: Personagem,
    contexto: ContextoDeHabilidade,
    alvos?: readonly Combatente[],
  ): boolean {
    return this.motivoParaNaoUsar(usuario, contexto, alvos) === null;
  }

  /**
   * Verifica todas as condições de uso.
   *
   * @returns `null` quando a habilidade pode ser usada; caso contrário, uma
   *   mensagem explicando o motivo do bloqueio.
   */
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
    if (this.usosNoCombate >= this.usosMaximosPorCombate) {
      return `A habilidade "${this.nome}" já foi usada o máximo de vezes neste combate.`;
    }

    const custo = this.custoAtual(usuario.nivel, usuario.manaMaxima);
    if (usuario.mana < custo) {
      return `Mana insuficiente para "${this.nome}" (necessário ${custo}, disponível ${usuario.mana}).`;
    }

    const resolucao = this.resolverAlvos(usuario, contexto, alvos);
    if ('erro' in resolucao) {
      return resolucao.erro;
    }
    return null;
  }

  // --- Uso ----------------------------------------------------------------

  /**
   * Fluxo público de uso de uma habilidade.
   *
   * Valida, resolve os alvos, executa e só então cobra mana, inicia o cooldown
   * e chama `aoUsarComSucesso`. Se algo falhar, nenhum recurso é consumido.
   */
  public usar(
    usuario: Personagem,
    contexto: ContextoDeHabilidade,
    alvos?: readonly Combatente[],
  ): ResultadoDeHabilidade {
    if (!usuario.estaVivo()) {
      throw new JogadorDerrotadoError(usuario.nome);
    }
    const motivo = this.motivoParaNaoUsar(usuario, contexto, alvos);
    if (motivo !== null) {
      return this.falha(motivo);
    }

    // A resolução é repetida aqui porque `motivoParaNaoUsar` só a usa para
    // validar. O custo é baixo e mantém a validação e a execução separadas.
    const resolucao = this.resolverAlvos(usuario, contexto, alvos);
    if ('erro' in resolucao) {
      return this.falha(resolucao.erro);
    }

    const resultado = this.executar(usuario, contexto, resolucao.alvos);
    if (!resultado.sucesso) {
      return resultado;
    }

    usuario.gastarMana(this.custoAtual(usuario.nivel, usuario.manaMaxima));
    this.iniciarCooldown(usuario.nivel);
    this.usosNoCombate += 1;
    this.aoUsarComSucesso(usuario);
    return resultado;
  }

  // --- Ganchos para subclasses -------------------------------------------

  /** Aplica o efeito concreto da habilidade nos alvos já resolvidos. */
  protected abstract executar(
    usuario: Personagem,
    contexto: ContextoDeHabilidade,
    alvos: readonly Combatente[],
  ): ResultadoDeHabilidade;

  /** Chamado apenas após uso bem-sucedido (gancho opcional da classe). */
  protected aoUsarComSucesso(_usuario: Personagem): void {
    // Gancho opcional.
  }

  /** Permite que habilidades de ressurreição escolham aliados mortos. */
  protected permiteAlvoMorto(): boolean {
    return false;
  }

  // --- Resolução de alvos -------------------------------------------------

  /**
   * Escolhe os alvos de acordo com `tipoDeAlvo`.
   * Também devolve mensagens de erro quando não há alvo válido.
   */
  protected resolverAlvos(
    usuario: Personagem,
    contexto: ContextoDeHabilidade,
    alvos?: readonly Combatente[],
  ): ResolucaoDeAlvos {
    switch (this.tipoDeAlvo) {
      case TipoDeAlvo.SI_MESMO:
        return this.resolverAlvosSiMesmo(usuario);
      case TipoDeAlvo.ALIADOS_EM_GRUPO:
        return this.resolverAlvosEmGrupo(usuario, contexto);
      case TipoDeAlvo.ALIADO:
        return this.resolverAlvoAliado(usuario, contexto, alvos);
      case TipoDeAlvo.INIMIGO:
        return this.resolverAlvoInimigo(contexto, alvos);
      case TipoDeAlvo.INIMIGOS_EM_AREA:
        return this.resolverAlvosEmArea(contexto);
      default:
        return { erro: `Tipo de alvo desconhecido para "${this.nome}".` };
    }
  }

  /** Habilidades de alvo próprio sempre afetam apenas o usuário. */
  private resolverAlvosSiMesmo(usuario: Personagem): ResolucaoDeAlvos {
    return { alvos: [usuario] };
  }

  /** Habilidades de grupo afetam todos os aliados vivos (ou só o usuário em SOLO). */
  private resolverAlvosEmGrupo(
    usuario: Personagem,
    contexto: ContextoDeHabilidade,
  ): ResolucaoDeAlvos {
    const candidatos =
      contexto.modo === ModoDeJogo.SOLO
        ? [usuario]
        : contexto.aliados.filter((aliado) => aliado.estaVivo());

    // Garante que o próprio usuário esteja na lista, mesmo que o contexto
    // externo não o inclua.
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

  /**
   * Resolve um único aliado.
   *
   * Em SOLO o alvo é o próprio usuário. Em PARTY, usa o alvo escolhido se for
   * válido; se nenhum alvo for informado, cai para o próprio usuário.
   */
  private resolverAlvoAliado(
    usuario: Personagem,
    contexto: ContextoDeHabilidade,
    alvos?: readonly Combatente[],
  ): ResolucaoDeAlvos {
    if (contexto.modo === ModoDeJogo.SOLO) {
      return { alvos: [usuario] };
    }

    const validos = (alvos ?? []).filter(
      (alvo): alvo is Personagem =>
        contexto.aliados.some((aliado) => aliado === alvo) &&
        (alvo.estaVivo() || this.permiteAlvoMorto()),
    );
    if (validos.length > 0) {
      return { alvos: validos };
    }

    if (alvos !== undefined && alvos.length > 0) {
      return {
        erro: `O alvo escolhido para "${this.nome}" é inválido ou está morto.`,
      };
    }

    if (usuario.estaVivo()) {
      return { alvos: [usuario] };
    }
    return { erro: `Nenhum aliado válido para "${this.nome}".` };
  }

  /**
   * Resolve um único inimigo.
   * Sem alvo informado, escolhe o primeiro inimigo vivo do contexto.
   */
  private resolverAlvoInimigo(
    contexto: ContextoDeHabilidade,
    alvos?: readonly Combatente[],
  ): ResolucaoDeAlvos {
    const validos = (alvos ?? []).filter(
      (alvo) =>
        contexto.inimigos.some((inimigo) => inimigo === alvo) &&
        alvo.estaVivo(),
    );

    const primeiroValido = validos[0];
    if (primeiroValido !== undefined) {
      return { alvos: [primeiroValido] };
    }

    if (alvos !== undefined && alvos.length > 0) {
      return {
        erro: `O inimigo escolhido para "${this.nome}" é inválido ou está morto.`,
      };
    }

    const primeiroVivo = contexto.inimigos.find(
      (inimigo) => inimigo.estaVivo(),
    );
    if (primeiroVivo !== undefined) {
      return { alvos: [primeiroVivo] };
    }
    return { erro: `Não há inimigos vivos para "${this.nome}".` };
  }

  /** Resolve todos os inimigos vivos para habilidades em área. */
  private resolverAlvosEmArea(
    contexto: ContextoDeHabilidade,
  ): ResolucaoDeAlvos {
    const vivos = contexto.inimigos.filter((inimigo) => inimigo.estaVivo());
    if (vivos.length === 0) {
      return { erro: `Não há inimigos vivos para "${this.nome}".` };
    }
    return { alvos: vivos };
  }

  // --- Auxiliares de dano/resultado --------------------------------------

  /**
   * Monta e executa um ataque de habilidade contra um alvo.
   *
   * Centraliza a passagem por `montarAtaque` e o registro do dano causado,
   * garantindo que efeitos e ganchos da classe sejam aplicados.
   */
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

  /**
   * Calcula dano mágico padrão: (ataque mágico × multiplicador + base) ×
   * eficiência. Mantido aqui para evitar repetir a mesma fórmula em cada magia.
   */
  protected calcularDanoMagico(
    usuario: Personagem,
    multiplicadorDeAtaque: number,
    danoBase: number,
    eficiencia: number,
  ): number {
    return (
      (usuario.ataqueMagico * multiplicadorDeAtaque + danoBase) * eficiencia
    );
  }

  /** Monta um resultado de falha com os campos neutros preenchidos. */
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

  /** Monta um resultado de sucesso com valores padrão para campos omitidos. */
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

  /** Limita uma chance aos valores mínimo/máximo configurados no jogo. */
  protected limitarChance(valor: number): number {
    return limitar(valor, CONFIG.chanceAcertoMinima, CONFIG.chanceAcertoMaxima);
  }
}

/**
 * Base para habilidades cujo comportamento muda entre SOLO e PARTY.
 *
 * As subclasses implementam `executarEmSolo` e `executarEmParty`; esta classe
 * apenas escolhe a variante correta com base no contexto.
 */
export abstract class HabilidadeComAliados extends Habilidade {
  /** Escolhe a implementação de SOLO ou PARTY conforme o contexto. */
  protected override executar(
    usuario: Personagem,
    contexto: ContextoDeHabilidade,
    alvos: readonly Combatente[],
  ): ResultadoDeHabilidade {
    return contexto.modo === ModoDeJogo.SOLO
      ? this.executarEmSolo(usuario, contexto, alvos)
      : this.executarEmParty(usuario, contexto, alvos);
  }

  /** Variante usada quando o contexto está em SOLO. */
  protected abstract executarEmSolo(
    usuario: Personagem,
    contexto: ContextoDeHabilidade,
    alvos: readonly Combatente[],
  ): ResultadoDeHabilidade;

  /** Variante usada quando o contexto está em PARTY. */
  protected abstract executarEmParty(
    usuario: Personagem,
    contexto: ContextoDeHabilidade,
    alvos: readonly Combatente[],
  ): ResultadoDeHabilidade;
}
