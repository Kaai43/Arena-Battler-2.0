/**
 * Paladino: tanque.
 *
 * Em PARTY, Proteção Divina redireciona para o Paladino o dano que seria dos
 * aliados, com grande redução e teto de absorção. Em SOLO, vira uma barreira
 * pessoal com a mesma redução e o mesmo teto.
 */

import type { ContextoDeHabilidade } from '../nucleo/Tipos.js';
import type {
  Ataque,
  Combatente,
  ResultadoDeDano,
  ResultadoDeHabilidade,
} from '../nucleo/Tipos.js';
import { Habilidade, HabilidadeComAliados } from '../nucleo/Habilidade.js';
import { Personagem } from '../nucleo/Personagem.js';
import {
  CONFIG,
  STATUS_BASE,
  duracaoAjustadaPorCarisma,
} from '../nucleo/Config.js';
import {
  Atributo,
  ClasseDePersonagem,
  Distancia,
  ModoDeJogo,
  TipoDeAlvo,
  TipoDeDano,
  TipoDeEfeito,
} from '../nucleo/Tipos.js';
import { ProtecaoDivina } from '../nucleo/EfeitoDeStatus.js';
import { criarHabilidadesDePaladino } from './PaladinoHabilidades.js';

/** Ativa a Proteção Divina no modo apropriado ao contexto. */
class ProtecaoDivinaHabilidade extends HabilidadeComAliados {
  /** Configura a habilidade como alvo próprio e sem mana. */
  public constructor() {
    super({
      nome: 'Proteção Divina',
      descricao:
        'Em PARTY, absorve dano dos aliados com redução e teto. Em SOLO, vira barreira pessoal.',
      tipoDeAlvo: TipoDeAlvo.SI_MESMO,
      custoDeManaBase: 0,
      cooldownBase: CONFIG.paladino.protecaoDivina.cooldown,
    });
  }

  /** Em SOLO, a proteção vira uma barreira pessoal. */
  protected executarEmSolo(
    usuario: Personagem,
    _contexto: ContextoDeHabilidade,
    _alvos: readonly Combatente[],
  ): ResultadoDeHabilidade {
    return this.ativar(usuario, ModoDeJogo.SOLO);
  }

  /** Em PARTY, a proteção redireciona o dano dos aliados para o Paladino. */
  protected executarEmParty(
    usuario: Personagem,
    _contexto: ContextoDeHabilidade,
    _alvos: readonly Combatente[],
  ): ResultadoDeHabilidade {
    return this.ativar(usuario, ModoDeJogo.PARTY);
  }

  /**
   * Cria o efeito conforme o modo. A redução cresce com o nível (até um teto)
   * e a capacidade absorvida cresce com a resistência e o nível.
   */
  private ativar(
    usuario: Personagem,
    modo: ModoDeJogo,
  ): ResultadoDeHabilidade {
    if (!(usuario instanceof Paladino)) {
      return this.falha('Apenas o Paladino pode usar Proteção Divina.');
    }

    const config = CONFIG.paladino.protecaoDivina;
    const resistencia = usuario.atributo(Atributo.RESISTENCIA);
    const reducao = Math.min(
      config.reducaoMaxima,
      config.reducaoDeDano + (usuario.nivel - 1) * config.reducaoPorNivel,
    );
    const capacidade =
      resistencia * config.capacidadePorResistencia +
      usuario.nivel * config.capacidadePorNivel;

    const duracao = duracaoAjustadaPorCarisma(
      config.duracao,
      usuario.atributo(Atributo.CARISMA),
    );
    const efeito = new ProtecaoDivina(
      reducao,
      capacidade,
      duracao,
      usuario,
    );
    usuario.definirModoDaProtecao(modo);
    usuario.aplicarEfeito(efeito);

    const descricaoModo =
      modo === ModoDeJogo.SOLO
        ? 'barreira pessoal'
        : 'proteção dos aliados';

    return this.sucesso(
      `${usuario.nome} ativa Proteção Divina (${descricaoModo}) por ${
        duracao
      } turnos: -${Math.round(reducao * 100)}% de dano, teto de ${Math.round(
        capacidade,
      )}.`,
      { efeitos: [efeito], alvosAfetados: [usuario.nome] },
    );
  }
}

/** Paladino: tanque que absorve dano dos aliados em PARTY. */
export class Paladino extends Personagem {
  /** Modo em que a proteção foi ativada; null quando não está ativa. */
  private modoDaProtecao: ModoDeJogo | null = null;

  public constructor(nome: string, nivelInicial = 1) {
    super(nome, nivelInicial);
  }

  public get classe(): ClasseDePersonagem {
    return ClasseDePersonagem.PALADINO;
  }

  public get usaMana(): boolean {
    return false;
  }

  protected definirAtributosBase(): Readonly<Record<Atributo, number>> {
    return STATUS_BASE[ClasseDePersonagem.PALADINO];
  }

  /** O Paladino começa com ouro extra para converter em defesa. */
  protected override ouroInicial(): number {
    return CONFIG.paladino.economia.ouroInicial;
  }

  /**
   * Converte ouro em pontos de escudo, respeitando o teto configurado.
   * Lança `OuroInsuficienteError` quando o saldo não cobre a conversão.
   */
  public converterOuroEmEscudo(quantidadeOuro: number): number {
    const cfg = CONFIG.paladino.economia;
    this.gastarOuro(quantidadeOuro);
    const pontos = Math.floor(
      quantidadeOuro / cfg.custoEmOuroPorPontoDeEscudo,
    );
    const espaco = Math.max(0, cfg.escudoMaximoDoPaladino - this.escudo);
    const aplicado = Math.min(pontos, espaco);
    this.adicionarEscudo(aplicado);
    return aplicado;
  }

  /**
   * Converte ouro em vida máxima permanente.
   * Lança `OuroInsuficienteError` quando o saldo não cobre a conversão.
   */
  public converterOuroEmVidaMaxima(quantidadeOuro: number): number {
    const cfg = CONFIG.paladino.economia;
    this.gastarOuro(quantidadeOuro);
    const pontos = Math.floor(
      quantidadeOuro / cfg.custoEmOuroPorPontoDeVidaMaxima,
    );
    this.aumentarVidaMaxima(pontos);
    return pontos;
  }

  /**
   * Reduz o dano recebido usando o escudo e a defesa base.
   * O escudo é consumido antes da vida pela própria classe base.
   */
  public override receberDano(
    ataque: Ataque,
    contexto: ContextoDeHabilidade,
  ): ResultadoDeDano {
    return super.receberDano(ataque, contexto);
  }

  protected criarHabilidades(): Habilidade[] {
    return [
      new ProtecaoDivinaHabilidade(),
      ...criarHabilidadesDePaladino(),
    ];
  }

  /** Necessário para a habilidade informar se a proteção é SOLO ou PARTY. */
  public definirModoDaProtecao(modo: ModoDeJogo): void {
    this.modoDaProtecao = modo;
  }

  /**
   * Em PARTY, absorve o dano dos aliados até o teto. Em SOLO este gancho não é
   * chamado (o Paladino é o próprio alvo).
   */
  public override interceptarDanoDeAliado(
    alvo: Personagem,
    ataque: Ataque,
    contexto?: ContextoDeHabilidade,
  ): number {
    if (alvo === this || !this.estaVivo()) {
      return ataque.danoBruto;
    }
    if (this.modoDaProtecao !== ModoDeJogo.PARTY) {
      return ataque.danoBruto;
    }

    const efeito = this.obterEfeito(TipoDeEfeito.PROTECAO_DIVINA);
    if (!(efeito instanceof ProtecaoDivina)) {
      return ataque.danoBruto;
    }

    const absorcao = efeito.absorverDano(ataque.danoBruto);

    // Retribuição: parte do dano absorvido volta ao atacante como sagrado.
    const cfg = CONFIG.paladino.retribuicao;
    const atacante = ataque.origem;
    if (
      absorcao.absorvido > 0 &&
      this.nivel >= cfg.nivelMinimo &&
      atacante.estaVivo() &&
      ataque.flags?.devolvido !== true &&
      contexto !== undefined
    ) {
      const devolvido = this.montarAtaque(contexto, {
        alvo: atacante,
        danoBruto: absorcao.absorvido * cfg.fracaoRefletida,
        tipo: TipoDeDano.SAGRADO,
        distancia: Distancia.DISTANCIA,
        flags: { devolvido: true, ignorarAcerto: true, semCritico: true },
      });
      const resultado = atacante.receberDano(devolvido, contexto);
      this.registrarDanoCausado(resultado.danoFinal);
    }

    if (absorcao.custo > 0) {
      // O escudo do Paladino pode pagar parte do custo da proteção.
      const absorvidoPeloEscudo = this.consumirEscudo(absorcao.custo);
      this.sofrerDanoDireto(absorcao.custo - absorvidoPeloEscudo);
    }
    if (absorcao.esgotou || !this.estaVivo()) {
      this.removerEfeito(TipoDeEfeito.PROTECAO_DIVINA);
    }

    return absorcao.restante;
  }

  /** Em SOLO, a Proteção Divina reduz o dano recebido pelo próprio Paladino. */
  protected override calcularMitigacao(
    ataque: Ataque,
    danoBruto: number,
  ): number {
    const base = super.calcularMitigacao(ataque, danoBruto);
    if (this.modoDaProtecao !== ModoDeJogo.SOLO) {
      return base;
    }

    const efeito = this.obterEfeito(TipoDeEfeito.PROTECAO_DIVINA);
    if (!(efeito instanceof ProtecaoDivina)) {
      return base;
    }

    const aposDefesa = Math.max(0, danoBruto - base);
    const absorcao = efeito.absorverDano(aposDefesa);
    // O Paladino ainda paga o custo (dano reduzido) da parte absorvida;
    // a barreira mitiga a diferença entre o dano bruto absorvido e esse custo.
    const mitigacaoExtra = Math.max(0, absorcao.absorvido - absorcao.custo);

    if (absorcao.esgotou) {
      this.removerEfeito(TipoDeEfeito.PROTECAO_DIVINA);
    }

    return Math.min(danoBruto, base + mitigacaoExtra);
  }
}
