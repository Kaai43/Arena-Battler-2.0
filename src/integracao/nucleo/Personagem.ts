/**
 * Classe base abstrata de todos os personagens.
 *
 * Este arquivo concentra o que é comum a qualquer personagem: vida, mana, XP,
 * níveis, atributos, efeitos de status, cooldowns, dano, cura e uso de
 * habilidades. As classes concretas (Bárbaro, Paladino etc.) definem apenas os
 * atributos iniciais, as habilidades e alguns ganchos de comportamento.
 *
 * Regra importante: nenhuma regra de combate "de fora" vive aqui. A classe
 * recebe um ContextoDeHabilidade (modo, aliados, inimigos e RNG) e devolve
 * resultados; quem orquestra a batalha é o módulo de combate.
 */

import type { ContextoDeHabilidade } from './Tipos.js';
import type { Equipe } from './Equipe.js';
import type { EfeitoDeStatus } from './EfeitoDeStatus.js';
import type { Habilidade } from './Habilidade.js';
import { JogadorDerrotadoError } from '../modos-d3lwin/excecoes/JogadorDerrotadoError.js';
import { OuroInsuficienteError } from '../modos-d3lwin/excecoes/OuroInsuficienteError.js';
import { MunicaoInsuficienteError } from '../modos-d3lwin/excecoes/MunicaoInsuficienteError.js';
import type {
  Ataque,
  Combatente,
  OpcoesDeAtaque,
  ResultadoDeDano,
  ResultadoDeHabilidade,
} from './Tipos.js';
import {
  Atributo,
  ClasseDePersonagem,
  Distancia,
  Empilhamento,
  TagDeCombate,
  TipoDeDano,
  TipoDeEfeito,
} from './Tipos.js';
import {
  CONFIG,
  calcularAtaqueFisico,
  calcularAtaqueMagico,
  calcularChanceDeAcerto,
  calcularChanceDeCritico,
  calcularDefesaFisica,
  calcularDefesaMagica,
  calcularEsquiva,
  calcularManaMaxima,
  calcularPontosDeVidaMaximos,
  calcularReducaoPercentual,
  eficienciaHabilidade,
  limitar,
  xpNecessarioParaProximoNivel,
} from './Config.js';

/**
 * Efeitos que também precisam existir como "tag" de combate.
 *
 * Exemplo: ficar Molhado permite que ataques de raio causem dano extra, e essa
 * consulta é feita por tag. O efeito continua sendo a fonte da verdade; a tag é
 * apenas uma forma rápida de consulta.
 */
const TAGS_DE_EFEITO: Partial<Record<TipoDeEfeito, TagDeCombate>> = {
  [TipoDeEfeito.MOLHADO]: TagDeCombate.MOLHADO,
  [TipoDeEfeito.ATORDOADO]: TagDeCombate.ATORDOADO,
};

/** Resultado interno da etapa de interceptação de dano pela equipe. */
interface DanoAposInterceptacao {
  /** Quanto do dano ainda precisa ser aplicado ao alvo original. */
  readonly restante: number;
  /** Quanto foi efetivamente desviado para outros membros. */
  readonly interceptado: number;
}

/** Resultado interno do cálculo de dano bruto, antes da defesa do alvo. */
interface DanoBrutoCalculado {
  readonly valor: number;
  readonly critico: boolean;
}

/**
 * Base de todos os personagens jogáveis.
 *
 * A classe implementa o contrato `Combatente` e oferece métodos públicos para
 * consultar estado, receber dano, curar, ganhar XP, distribuir pontos, aplicar
 * efeitos, usar habilidades e atacar. Subclasses customizam o comportamento
 * sobrescrevendo os ganchos `protected` no fim do arquivo.
 */
export abstract class Personagem implements Combatente {
  private readonly nomeInterno: string;
  private nivelAtual: number;
  private xpAtual: number;
  private pontosDisponiveisAtuais: number;
  private atributosBaseInternos: Record<Atributo, number>;
  private readonly pontosDistribuidos: Map<Atributo, number>;
  private pontosDeVidaAtuais: number;
  private manaAtual: number;
  private readonly efeitosInternos: EfeitoDeStatus[];
  private readonly habilidadesInternas: Habilidade[];
  private equipeInterna: Equipe | null;
  private readonly tagsInternas: Set<TagDeCombate>;
  private distanciaMantidaFlag: boolean;
  private readonly identificador: string;
  private ouroInterno: number;
  private escudoInterno: number;
  private aceleracaoInterna: number;
  private municaoInterna: number;
  private bonusDeVidaMaximaInterno: number;

  /** Contador usado para gerar ids legíveis e únicos dentro da sessão. */
  private static proximoIdentificador = 1;

  /**
   * Inicializa o estado comum do personagem.
   *
   * @param nome Nome exibido; não pode ser vazio.
   * @param nivelInicial Nível inicial; é arredondado para baixo e limitado
   *   entre 1 e `CONFIG.nivelMaximo`.
   */
  protected constructor(nome: string, nivelInicial = 1) {
    const nomeLimpo = nome.trim();
    if (nomeLimpo.length === 0) {
      throw new Error('O nome do personagem não pode ser vazio.');
    }
    if (!Number.isFinite(nivelInicial)) {
      throw new Error('O nível inicial deve ser um número finito.');
    }

    this.nomeInterno = nomeLimpo;
    this.nivelAtual = limitar(Math.floor(nivelInicial), 1, CONFIG.nivelMaximo);
    this.xpAtual = 0;
    this.pontosDisponiveisAtuais = (this.nivelAtual - 1) * CONFIG.pontosPorNivel;
    this.atributosBaseInternos = { ...this.definirAtributosBase() };
    this.pontosDistribuidos = new Map<Atributo, number>();
    this.efeitosInternos = [];
    this.equipeInterna = null;
    this.tagsInternas = new Set<TagDeCombate>();
    this.distanciaMantidaFlag = true;
    this.identificador = `${this.constructor.name.toLowerCase()}-${Personagem.proximoIdentificador}`;
    Personagem.proximoIdentificador += 1;
    this.ouroInterno = Math.max(0, Math.floor(this.ouroInicial()));
    this.escudoInterno = 0;
    this.aceleracaoInterna = Math.max(0, this.atributo(Atributo.AGILIDADE));
    this.municaoInterna = Math.max(0, Math.floor(this.municaoInicial()));
    this.bonusDeVidaMaximaInterno = 0;

    // A vida e a mana começam cheias. As habilidades são criadas por último
    // porque algumas dependem dos atributos já definidos.
    this.pontosDeVidaAtuais = this.pontosDeVidaMaximos;
    this.manaAtual = this.manaMaxima;
    this.habilidadesInternas = [...this.criarHabilidades()];
  }

  // -----------------------------------------------------------------------
  // Contrato abstrato
  // -----------------------------------------------------------------------

  /** Classe do personagem (usada em mensagens e no registro da fábrica). */
  public abstract get classe(): ClasseDePersonagem;

  /** Indica se a classe usa mana; quem não usa tem mana máxima zero. */
  public abstract get usaMana(): boolean;

  /** Define os atributos base da classe no nível 1. */
  protected abstract definirAtributosBase(): Readonly<Record<Atributo, number>>;

  /** Cria a lista de habilidades da classe. */
  protected abstract criarHabilidades(): Habilidade[];

  // -----------------------------------------------------------------------
  // Getters públicos
  // -----------------------------------------------------------------------

  /** Nome exibido do personagem. */
  public get nome(): string {
    return this.nomeInterno;
  }

  /** Nível atual (de 1 a `CONFIG.nivelMaximo`). */
  public get nivel(): number {
    return this.nivelAtual;
  }

  /** XP acumulado em direção ao próximo nível. */
  public get xp(): number {
    return this.xpAtual;
  }

  /** XP necessário para alcançar o próximo nível. */
  public get xpParaProximoNivel(): number {
    return xpNecessarioParaProximoNivel(this.nivelAtual);
  }

  /** Pontos de atributo ainda não distribuídos. */
  public get pontosDisponiveis(): number {
    return this.pontosDisponiveisAtuais;
  }

  /** Vida atual (nunca negativa). */
  public get pontosDeVida(): number {
    return this.pontosDeVidaAtuais;
  }

  /** Vida máxima considerando vitalidade, nível e bônus permanentes. */
  public get pontosDeVidaMaximos(): number {
    return (
      calcularPontosDeVidaMaximos(
        this.atributo(Atributo.VITALIDADE),
        this.nivelAtual,
      ) + this.bonusDeVidaMaximaInterno
    );
  }

  /** Identificador único e estável do personagem dentro da sessão. */
  public get id(): string {
    return this.identificador;
  }

  /** Saldo de ouro; nunca negativo. */
  public get ouro(): number {
    return this.ouroInterno;
  }

  /** Define o saldo de ouro, rejeitando valores inválidos. */
  public set ouro(valor: number) {
    this.ouroInterno = this.validarRecurso('ouro', valor);
  }

  /** Escudo atual; absorve dano antes da vida. */
  public get escudo(): number {
    return this.escudoInterno;
  }

  /** Define o escudo, rejeitando valores inválidos. */
  public set escudo(valor: number) {
    this.escudoInterno = this.validarRecurso('escudo', valor);
  }

  /** Aceleração atual; nunca negativa. */
  public get aceleracao(): number {
    return this.aceleracaoInterna;
  }

  /** Define a aceleração, rejeitando valores inválidos. */
  public set aceleracao(valor: number) {
    this.aceleracaoInterna = this.validarRecurso('aceleração', valor);
  }

  /** Munição de reagentes/poções (Alquimista). */
  public get municao(): number {
    return this.municaoInterna;
  }

  /** Define a munição, rejeitando valores inválidos. */
  public set municao(valor: number) {
    this.municaoInterna = this.validarRecurso('munição', valor);
  }

  /** Cartas/habilidades conhecidas pelo personagem. */
  public get cartas(): readonly Habilidade[] {
    return this.habilidades;
  }

  /** Efeitos de status ativos (alias semântico de `efeitosAtivos`). */
  public get status(): readonly EfeitoDeStatus[] {
    return this.efeitosAtivos;
  }

  /** Ouro inicial da classe; pode ser sobrescrito (Paladino). */
  protected ouroInicial(): number {
    return CONFIG.economia.ouroInicial;
  }

  /** Munição inicial da classe; pode ser sobrescrito (Alquimista). */
  protected municaoInicial(): number {
    return 0;
  }

  /** Mana atual. */
  public get mana(): number {
    return this.manaAtual;
  }

  /** Mana máxima; zero para classes que não usam mana. */
  public get manaMaxima(): number {
    if (!this.usaMana) return 0;
    return calcularManaMaxima(this.atributoDeFoco(), this.nivelAtual);
  }

  /** Ataque físico calculado a partir da FORÇA e do nível. */
  public get ataqueFisico(): number {
    return calcularAtaqueFisico(this.atributo(Atributo.FORCA), this.nivelAtual);
  }

  /** Ataque mágico calculado a partir do atributo de foco e do nível. */
  public get ataqueMagico(): number {
    return calcularAtaqueMagico(this.atributoDeFoco(), this.nivelAtual);
  }

  /** Defesa contra dano físico. */
  public get defesaFisica(): number {
    return calcularDefesaFisica(
      this.atributo(Atributo.RESISTENCIA),
      this.atributo(Atributo.VITALIDADE),
    );
  }

  /** Defesa contra dano mágico. */
  public get defesaMagica(): number {
    return calcularDefesaMagica(
      this.atributoDeFoco(),
      this.atributo(Atributo.RESISTENCIA),
    );
  }

  /** Valor de esquiva (fração usada no cálculo de acerto). */
  public get esquiva(): number {
    let esquiva = calcularEsquiva(this.atributo(Atributo.AGILIDADE));
    for (const efeito of [...this.efeitosInternos]) {
      esquiva = efeito.modificarEsquiva(this, esquiva);
    }
    return Math.max(0, esquiva);
  }

  /** Iniciativa, usada pelo módulo de combate para ordenar turnos. */
  public get iniciativa(): number {
    return this.atributo(Atributo.AGILIDADE);
  }

  /** Chance de crítico base, antes de bônus de efeitos. */
  public get chanceDeCriticoBase(): number {
    return calcularChanceDeCritico(this.atributo(Atributo.AGILIDADE));
  }

  /** Eficiência das habilidades, que cresce com o nível. */
  public get eficienciaDasHabilidades(): number {
    return eficienciaHabilidade(this.nivelAtual);
  }

  /** Cópia imutável das habilidades conhecidas. */
  public get habilidades(): readonly Habilidade[] {
    return Object.freeze([...this.habilidadesInternas]);
  }

  /** Cópia imutável dos efeitos ativos. */
  public get efeitosAtivos(): readonly EfeitoDeStatus[] {
    return Object.freeze([...this.efeitosInternos]);
  }

  /** Cópia das tags de combate ativas. */
  public get tags(): ReadonlySet<TagDeCombate> {
    return new Set(this.tagsInternas);
  }

  /** O personagem só age se estiver vivo e livre de controle. */
  public get podeAgir(): boolean {
    return (
      this.estaVivo() &&
      !this.temEfeito(TipoDeEfeito.ATORDOADO) &&
      !this.temEfeito(TipoDeEfeito.CONGELADO)
    );
  }

  /** Equipe à qual o personagem pertence, ou null. */
  public get equipe(): Equipe | null {
    return this.equipeInterna;
  }

  /** Indica se o personagem está mantendo distância dos inimigos. */
  public get estaMantendoDistancia(): boolean {
    return this.distanciaMantidaFlag;
  }

  /** Retorna true enquanto houver vida. */
  public estaVivo(): boolean {
    return this.pontosDeVidaAtuais > 0;
  }

  /** Consulta uma tag de combate pelo identificador. */
  public temTag(tag: TagDeCombate): boolean {
    return this.tagsInternas.has(tag);
  }

  /** Consulta se existe algum efeito ativo do tipo informado. */
  public temEfeito(tipo: TipoDeEfeito): boolean {
    return this.efeitosInternos.some((efeito) => efeito.tipo === tipo);
  }

  /** Devolve o primeiro efeito ativo do tipo informado, se existir. */
  public obterEfeito(tipo: TipoDeEfeito): EfeitoDeStatus | undefined {
    return this.efeitosInternos.find((efeito) => efeito.tipo === tipo);
  }

  /** Procura uma habilidade pelo nome, ignorando maiúsculas/minúsculas. */
  public obterHabilidade(nome: string): Habilidade | undefined {
    const nomeProcurado = nome.trim().toLowerCase();
    return this.habilidadesInternas.find(
      (habilidade) => habilidade.nome.toLowerCase() === nomeProcurado,
    );
  }

  /**
   * Retorna o valor efetivo de um atributo.
   *
   * O valor soma: base da classe + pontos distribuídos + modificadores de
   * efeitos. Lança erro se a classe não utiliza o atributo.
   */
  public atributo(atributo: Atributo): number {
    return this.atributosEfetivos()[atributo];
  }

  /** Cópia imutável de todos os atributos efetivos. */
  public atributos(): Readonly<Record<Atributo, number>> {
    return Object.freeze({ ...this.atributosEfetivos() });
  }

  // -----------------------------------------------------------------------
  // Dano e cura
  // -----------------------------------------------------------------------

  /**
   * Aplica um ataque ao personagem e devolve o detalhamento do dano.
   *
   * A ordem das etapas é importante para preservar o balanceamento:
   * 1. rolagem de acerto (pode esquivar);
   * 2. cálculo do dano bruto e do crítico;
   * 3. interceptação por aliados (Paladino), antes da defesa do alvo;
   * 4. mitigação pela defesa e por efeitos;
   * 5. aplicação do dano e chamada do gancho `aoReceberAtaque`.
   */
  public receberDano(
    ataque: Ataque,
    contexto: ContextoDeHabilidade,
  ): ResultadoDeDano {
    if (!this.estaVivo()) {
      return this.resultadoVazio();
    }

    const flags = ataque.flags ?? {};

    if (!flags.ignorarAcerto && this.esquivouDoAtaque(ataque, contexto)) {
      return this.criarResultadoDeEsquiva(ataque);
    }

    const danoBrutoCalculado = this.calcularDanoBruto(ataque, flags, contexto);
    const danoBruto = danoBrutoCalculado.valor;

    const interceptacao = this.interceptarDanoComEquipe(
      ataque,
      flags,
      danoBruto,
      contexto,
    );
    let danoRestante = interceptacao.restante;
    let danoMitigado = 0;

    if (danoRestante > 0) {
      const mitigacao = Math.max(
        0,
        this.calcularMitigacao(ataque, danoRestante),
      );
      danoMitigado = Math.min(danoRestante, mitigacao);
      danoRestante -= danoMitigado;

      // Efeitos como Postura Defensiva e Bênção alteram o dano restante.
      for (const efeito of [...this.efeitosInternos]) {
        danoRestante = Math.max(
          0,
          efeito.modificarDanoRecebido(this, danoRestante, ataque),
        );
      }

      // O dano mínimo só vale quando o ataque realmente atingiu este alvo.
      // Se todo o dano foi interceptado, não há dano residual a garantir.
      if (interceptacao.interceptado < danoBruto) {
        danoRestante = Math.max(CONFIG.danoMinimo, danoRestante);
      }
    }

    // O escudo é um recurso separado: absorve dano antes de tocar a vida.
    if (danoRestante > 0 && this.escudoInterno > 0) {
      const absorvido = Math.min(this.escudoInterno, danoRestante);
      this.escudoInterno -= absorvido;
      danoRestante -= absorvido;
    }

    const danoFinal = Math.min(
      this.pontosDeVidaAtuais,
      Math.max(0, Math.floor(danoRestante)),
    );
    this.pontosDeVidaAtuais = Math.max(0, this.pontosDeVidaAtuais - danoFinal);

    const resultado: ResultadoDeDano = {
      danoBruto,
      danoMitigado: Math.max(
        0,
        danoBruto - danoFinal - interceptacao.interceptado,
      ),
      danoInterceptado: interceptacao.interceptado,
      danoFinal,
      esquivou: false,
      critico: danoBrutoCalculado.critico,
      morreu: !this.estaVivo(),
    };

    this.aoReceberAtaque(ataque, resultado, contexto);
    return resultado;
  }

  /**
   * Dano direto, sem acerto, defesa ou interceptação.
   * Usado por efeitos de dano por turno e por custos de habilidades.
   */
  public sofrerDanoDireto(
    quantidade: number,
    _tipo: TipoDeDano = TipoDeDano.FISICO,
    _origem?: Combatente,
  ): number {
    if (!this.estaVivo() || !Number.isFinite(quantidade) || quantidade <= 0) {
      return 0;
    }
    const dano = Math.min(
      this.pontosDeVidaAtuais,
      Math.max(0, Math.floor(quantidade)),
    );
    this.pontosDeVidaAtuais = Math.max(0, this.pontosDeVidaAtuais - dano);
    return dano;
  }

  /**
   * Cura o personagem sem passar do máximo.
   * Efeitos ativos podem alterar a quantidade curada.
   */
  public curar(quantidade: number, _origem?: Combatente): number {
    if (!this.estaVivo() || !Number.isFinite(quantidade) || quantidade <= 0) {
      return 0;
    }
    let cura = Math.max(0, quantidade);
    for (const efeito of [...this.efeitosInternos]) {
      cura = efeito.modificarCuraRecebida(this, cura);
    }
    const espacoLivre = Math.max(
      0,
      this.pontosDeVidaMaximos - this.pontosDeVidaAtuais,
    );
    const curado = Math.min(espacoLivre, Math.floor(cura));
    this.pontosDeVidaAtuais += curado;
    return curado;
  }

  /**
   * Tenta gastar mana. Retorna false (sem alterar nada) se não houver saldo.
   * Lança erro para valores inválidos, pois isso indica um bug de programação.
   */
  public gastarMana(valor: number): boolean {
    if (!Number.isFinite(valor) || valor < 0) {
      throw new Error('O valor de mana a gastar deve ser finito e não negativo.');
    }
    if (valor > this.manaAtual) {
      return false;
    }
    this.manaAtual = Math.max(0, this.manaAtual - valor);
    return true;
  }

  /**
   * Recupera mana sem ultrapassar o máximo.
   * Retorna a quantidade efetivamente recuperada.
   */
  public recuperarMana(valor: number): number {
    if (!Number.isFinite(valor) || valor < 0) {
      throw new Error(
        'O valor de mana a recuperar deve ser finito e não negativo.',
      );
    }
    const espacoLivre = Math.max(0, this.manaMaxima - this.manaAtual);
    const recuperado = Math.min(espacoLivre, valor);
    this.manaAtual += recuperado;
    return recuperado;
  }

  /** Restaura vida, mana, efeitos e cooldowns ao estado inicial da classe. */
  public recuperarTotalmente(): void {
    this.pontosDeVidaAtuais = this.pontosDeVidaMaximos;
    this.manaAtual = this.manaMaxima;
    this.escudoInterno = 0;
    this.efeitosInternos.length = 0;
    this.tagsInternas.delete(TagDeCombate.MOLHADO);
    this.tagsInternas.delete(TagDeCombate.ATORDOADO);
    for (const habilidade of this.habilidadesInternas) {
      habilidade.zerarCooldown();
      habilidade.reiniciarUsosDoCombate();
    }
  }

  // -----------------------------------------------------------------------
  // Recursos econômicos
  // -----------------------------------------------------------------------

  /** Soma ouro ao saldo. */
  public adicionarOuro(quantidade: number): void {
    this.ouroInterno += this.validarRecurso('ouro', quantidade);
  }

  /**
   * Gasta ouro e lança `OuroInsuficienteError` quando o saldo não cobre o custo.
   */
  public gastarOuro(quantidade: number): void {
    const custo = this.validarRecurso('ouro', quantidade);
    if (this.ouroInterno < custo) {
      throw new OuroInsuficienteError(custo, this.ouroInterno);
    }
    this.ouroInterno -= custo;
  }

  /** Acrescenta pontos de escudo ao personagem. */
  public adicionarEscudo(quantidade: number): void {
    this.escudoInterno += this.validarRecurso('escudo', quantidade);
  }

  /** Consome escudo; retorna a quantidade efetivamente absorvida. */
  public consumirEscudo(quantidade: number): number {
    const pedido = this.validarRecurso('escudo', quantidade);
    const absorvido = Math.min(this.escudoInterno, pedido);
    this.escudoInterno -= absorvido;
    return absorvido;
  }

  /** Soma munição ao estoque. */
  public adicionarMunicao(quantidade: number): void {
    this.municaoInterna += this.validarRecurso('munição', quantidade);
  }

  /**
   * Gasta munição e lança `MunicaoInsuficienteError` quando não há o suficiente.
   */
  public gastarMunicao(quantidade: number): void {
    const custo = this.validarRecurso('munição', quantidade);
    if (this.municaoInterna < custo) {
      throw new MunicaoInsuficienteError(custo, this.municaoInterna);
    }
    this.municaoInterna -= custo;
  }

  /**
   * Aumenta permanentemente a vida máxima e acompanha com a vida atual.
   * Usado pela conversão de ouro do Paladino.
   */
  public aumentarVidaMaxima(quantidade: number): number {
    const bonus = this.validarRecurso('vida máxima', quantidade);
    this.bonusDeVidaMaximaInterno += bonus;
    this.pontosDeVidaAtuais += bonus;
    return bonus;
  }

  /** Valida um recurso que não pode ser negativo nem fracionário. */
  private validarRecurso(nome: string, valor: number): number {
    if (!Number.isFinite(valor) || valor < 0) {
      throw new Error(`O valor de ${nome} deve ser finito e não negativo.`);
    }
    return Math.floor(valor);
  }

  /**
   * Revive o personagem com uma fração da vida máxima.
   *
   * Usado pela ressurreição de aliados. Efeitos e marcas são limpos para evitar
   * que o aliado volte com debuffs antigos; a fila de turnos é responsabilidade
   * do módulo de combate (que não existe neste repositório ainda).
   */
  public revivir(fracaoDaVida: number): boolean {
    if (this.estaVivo()) return false;

    const fracao = Math.min(1, Math.max(0, fracaoDaVida));
    this.pontosDeVidaAtuais = Math.max(
      1,
      Math.floor(this.pontosDeVidaMaximos * fracao),
    );
    this.efeitosInternos.length = 0;
    this.tagsInternas.clear();
    this.distanciaMantidaFlag = true;
    return true;
  }

  // -----------------------------------------------------------------------
  // Progressão
  // -----------------------------------------------------------------------

  /**
   * Adiciona XP e sobe quantos níveis forem possíveis.
   * Retorna o número de níveis ganhos.
   */
  public ganharXp(quantidade: number): number {
    if (!Number.isFinite(quantidade) || quantidade < 0) {
      throw new Error('A quantidade de XP deve ser finita e não negativa.');
    }
    if (!this.estaVivo()) return 0;

    this.xpAtual += Math.floor(quantidade);
    let niveisSubidos = 0;

    while (
      this.nivelAtual < CONFIG.nivelMaximo &&
      this.xpAtual >= this.xpParaProximoNivel
    ) {
      this.xpAtual -= this.xpParaProximoNivel;
      if (!this.subirDeNivel()) {
        break;
      }
      niveisSubidos += 1;
    }
    return niveisSubidos;
  }

  /**
   * Gasta pontos disponíveis para aumentar um atributo.
   * Rejeita atributo inexistente, quantidade inválida e saldo insuficiente.
   */
  public distribuirPontos(atributo: Atributo, quantidade: number): void {
    if (!Number.isInteger(quantidade) || quantidade <= 0) {
      throw new Error('A quantidade de pontos deve ser um inteiro positivo.');
    }
    if (quantidade > this.pontosDisponiveisAtuais) {
      throw new Error(
        `Pontos insuficientes: solicitado ${quantidade}, disponível ${this.pontosDisponiveisAtuais}.`,
      );
    }
    const atual = this.pontosDistribuidos.get(atributo) ?? 0;
    this.pontosDistribuidos.set(atributo, atual + quantidade);
    this.pontosDisponiveisAtuais -= quantidade;
  }

  /**
   * Sobe um nível e aplica os ganhos automáticos.
   * Retorna false se já estiver no nível máximo.
   */
  private subirDeNivel(): boolean {
    if (this.nivelAtual >= CONFIG.nivelMaximo) {
      return false;
    }
    this.nivelAtual += 1;
    this.pontosDisponiveisAtuais += CONFIG.pontosPorNivel;
    this.aoSubirDeNivel();

    // Ao subir de nível, parte da vida e da mana máximas é recuperada.
    const cura = Math.round(
      this.pontosDeVidaMaximos * CONFIG.recuperacaoAoSubirNivel,
    );
    this.curar(cura);
    this.recuperarMana(
      Math.round(this.manaMaxima * CONFIG.recuperacaoAoSubirNivel),
    );
    return true;
  }

  // -----------------------------------------------------------------------
  // Efeitos de status
  // -----------------------------------------------------------------------

  /**
   * Aplica um efeito respeitando a política de empilhamento dele.
   * Retorna false quando o personagem já está morto.
   */
  public aplicarEfeito(efeito: EfeitoDeStatus): boolean {
    if (!this.estaVivo()) {
      return false;
    }

    // Imunidade a debuffs e a controle bloqueiam novos efeitos negativos.
    if (
      !efeito.positivo &&
      this.temEfeito(TipoDeEfeito.IMUNIDADE_A_DEBUFFS)
    ) {
      return false;
    }
    if (
      (efeito.tipo === TipoDeEfeito.ATORDOADO ||
        efeito.tipo === TipoDeEfeito.CONGELADO) &&
      this.temEfeito(TipoDeEfeito.IMUNIDADE_A_CONTROLE)
    ) {
      return false;
    }

    const existente = this.efeitosInternos.find(
      (ativo) => ativo.tipo === efeito.tipo,
    );

    if (existente !== undefined) {
      this.aplicarPoliticaDeEmpilhamento(existente, efeito);
      return true;
    }

    this.efeitosInternos.push(efeito);
    this.sincronizarTagsDeEfeito(efeito.tipo, true);
    efeito.aoAplicar(this);
    return true;
  }

  /**
   * Remove todos os efeitos do tipo informado e chama o gancho de expiração.
   * Retorna false se nenhum efeito foi encontrado.
   */
  public removerEfeito(tipo: TipoDeEfeito): boolean {
    const removidos = this.efeitosInternos.filter(
      (efeito) => efeito.tipo === tipo,
    );
    if (removidos.length === 0) {
      return false;
    }

    // A remoção é feita um a um para preservar a ordem dos ganchos
    // `aoExpirar` quando existem efeitos duplicados.
    for (const efeito of removidos) {
      const indice = this.efeitosInternos.indexOf(efeito);
      if (indice >= 0) {
        this.efeitosInternos.splice(indice, 1);
      }
      efeito.aoExpirar(this);
    }
    this.sincronizarTagsDeEfeito(tipo, false);
    return true;
  }

  /**
   * Remove todos os efeitos negativos (ou até `quantidade`).
   * Retorna a lista dos efeitos efetivamente removidos.
   */
  public removerEfeitosNegativos(
    quantidade = Number.POSITIVE_INFINITY,
  ): EfeitoDeStatus[] {
    const removidos: EfeitoDeStatus[] = [];
    for (const efeito of [...this.efeitosInternos]) {
      if (removidos.length >= quantidade) break;
      if (!efeito.positivo && this.removerEfeito(efeito.tipo)) {
        removidos.push(efeito);
      }
    }
    return removidos;
  }

  // -----------------------------------------------------------------------
  // Turnos
  // -----------------------------------------------------------------------

  /** Executa a regeneração de mana e o gancho de início de turno. */
  public iniciarTurno(contexto: ContextoDeHabilidade): void {
    if (!this.estaVivo()) return;

    const regeneracao = this.recuperacaoDeManaPorTurno();
    if (regeneracao > 0) {
      this.recuperarMana(Math.round(this.manaMaxima * regeneracao));
    }
    this.aoIniciarTurno(contexto);
  }

  /**
   * Encerra o turno do personagem.
   *
   * A ordem abaixo é intencional: efeitos de dano/cura usam a duração atual;
   * o gancho de fim de turno (Berserk) ainda vê o efeito ativo; só depois a
   * duração é reduzida e os efeitos expirados são removidos.
   */
  public finalizarTurno(contexto: ContextoDeHabilidade): void {
    if (!this.estaVivo()) return;

    this.processarEfeitosDoTurno(contexto);

    if (this.estaVivo()) {
      this.aoFinalizarTurno(contexto);
    }

    this.expirarEfeitos();
    this.reduzirCooldownsDasHabilidades();
  }

  // -----------------------------------------------------------------------
  // Habilidades e ataques
  // -----------------------------------------------------------------------

  /**
   * Usa uma habilidade pelo nome.
   * Se o personagem não conhecer a habilidade, devolve uma falha amigável.
   */
  public usarHabilidade(
    nome: string,
    contexto: ContextoDeHabilidade,
    alvos?: readonly Combatente[],
  ): ResultadoDeHabilidade {
    if (!this.estaVivo()) {
      throw new JogadorDerrotadoError(this.nome);
    }
    const habilidade = this.obterHabilidade(nome);
    if (habilidade === undefined) {
      return {
        sucesso: false,
        mensagem: `${this.nome} não conhece a habilidade "${nome}".`,
        efeitos: Object.freeze([]),
        danoCausado: 0,
        curaRealizada: 0,
        alvosAfetados: Object.freeze([]),
      };
    }
    return habilidade.usar(this, contexto, alvos);
  }

  /** Realiza um ataque físico básico contra outro combatente. */
  public atacarBasico(
    alvo: Combatente,
    contexto: ContextoDeHabilidade,
  ): ResultadoDeDano {
    if (!this.estaVivo()) {
      throw new JogadorDerrotadoError(this.nome);
    }
    if (!this.podeAgir || !alvo.estaVivo()) {
      return this.resultadoVazio();
    }

    const ataque = this.montarAtaque(contexto, {
      alvo,
      danoBruto: this.ataqueFisico,
      tipo: TipoDeDano.FISICO,
      distancia: this.distanciaDoAtaqueBasico(),
      chanceDeCritico: this.chanceDeCriticoDoAtaqueBasico(),
      multiplicadorCritico: this.multiplicadorCriticoDoAtaqueBasico(),
    });

    const resultado = alvo.receberDano(ataque, contexto);
    this.registrarDanoCausado(resultado.danoFinal);
    this.consumirEfeitosDeAtaque();
    return resultado;
  }

  /**
   * Monta um ataque com acerto, crítico e dano já modificados pelos efeitos
   * ativos. É a porta de entrada usada por ataques básicos e habilidades.
   *
   * @param contexto Contexto de combate; pode ser undefined em testes isolados.
   * @param opcoes Dados do ataque pretendido.
   * @returns Um `Ataque` pronto para ser entregue a `receberDano`.
   */
  public montarAtaque(
    contexto: ContextoDeHabilidade | undefined,
    opcoes: OpcoesDeAtaque,
  ): Ataque {
    return {
      origem: this,
      danoBruto: this.calcularDanoBrutoComEfeitos(
        opcoes.danoBruto,
        opcoes.tipo,
        contexto,
      ),
      tipo: opcoes.tipo,
      distancia: opcoes.distancia ?? Distancia.CORPO_A_CORPO,
      chanceDeAcerto: this.calcularAcertoFinal(opcoes.alvo),
      chanceDeCritico: this.calcularCriticoFinal(opcoes.chanceDeCritico),
      multiplicadorCritico:
        opcoes.multiplicadorCritico ?? CONFIG.multiplicadorCriticoBase,
      flags: opcoes.flags,
    };
  }

  /** Informa aos ganchos que o personagem causou dano (ex.: Berserk). */
  public registrarDanoCausado(quantidade: number): void {
    if (!Number.isFinite(quantidade) || quantidade <= 0) return;
    this.aoCausarDano(quantidade);
  }

  // -----------------------------------------------------------------------
  // Equipe e interceptação
  // -----------------------------------------------------------------------

  /** Associa o personagem a uma equipe, impedindo vínculo com duas ao mesmo tempo. */
  public entrarNaEquipe(equipe: Equipe): void {
    if (this.equipeInterna !== null && this.equipeInterna !== equipe) {
      throw new Error(`${this.nome} já pertence a outra equipe.`);
    }
    this.equipeInterna = equipe;
  }

  /** Remove o vínculo com a equipe atual (se houver). */
  public sairDaEquipe(): void {
    this.equipeInterna = null;
  }

  /** Liga/desliga o estado de manutenção de distância (Arqueiro). */
  public definirDistanciaMantida(valor: boolean): void {
    this.distanciaMantidaFlag = valor;
  }

  /**
   * Gancho de interceptação de dano.
   *
   * O padrão não intercepta nada: devolve o dano recebido intacto. O Paladino
   * sobrescreve para absorver dano de aliados em PARTY.
   */
  public interceptarDanoDeAliado(
    _alvo: Personagem,
    ataque: Ataque,
    _contexto?: ContextoDeHabilidade,
  ): number {
    return ataque.danoBruto;
  }

  // -----------------------------------------------------------------------
  // Ganchos (Template Method)
  // -----------------------------------------------------------------------

  /**
   * Calcula quanto do dano bruto é mitigado pela defesa.
   * Dano físico usa defesa física; veneno/sangramento ignoram defesa; os
   * demais tipos usam defesa mágica.
   */
  protected calcularMitigacao(ataque: Ataque, danoBruto: number): number {
    if (ataque.flags?.ignorarDefesa) return 0;

    let defesa: number;
    switch (ataque.tipo) {
      case TipoDeDano.FISICO:
        defesa = this.defesaFisica;
        break;
      case TipoDeDano.VENENO:
      case TipoDeDano.SANGRAMENTO:
        defesa = 0;
        break;
      default:
        defesa = this.defesaMagica;
        break;
    }
    const reducao = calcularReducaoPercentual(defesa);
    return danoBruto * reducao;
  }

  /** Gancho chamado depois que o personagem recebe um ataque. */
  protected aoReceberAtaque(
    _ataque: Ataque,
    _resultado: ResultadoDeDano,
    _contexto: ContextoDeHabilidade,
  ): void {
    // Gancho opcional.
  }

  /** Gancho chamado no início do turno. */
  protected aoIniciarTurno(_contexto: ContextoDeHabilidade): void {
    // Gancho opcional.
  }

  /** Gancho chamado antes de expirar efeitos e reduzir cooldowns. */
  protected aoFinalizarTurno(_contexto: ContextoDeHabilidade): void {
    // Gancho opcional.
  }

  /** Gancho chamado sempre que o personagem sobe de nível. */
  protected aoSubirDeNivel(): void {
    // Gancho opcional.
  }

  /** Gancho chamado quando o personagem causa dano. */
  protected aoCausarDano(_quantidade: number): void {
    // Gancho opcional.
  }

  /** Multiplicador global de dano causado (Berserk pode alterar). */
  protected modificadoresDeDano(_contexto?: ContextoDeHabilidade): number {
    return 1;
  }

  /** Fração da mana máxima regenerada por turno. */
  protected recuperacaoDeManaPorTurno(): number {
    return 0;
  }

  /** Chance de crítico do ataque básico; subclasses podem elevar. */
  protected chanceDeCriticoDoAtaqueBasico(): number {
    return this.chanceDeCriticoBase;
  }

  /** Multiplicador de crítico do ataque básico; subclasses podem elevar. */
  protected multiplicadorCriticoDoAtaqueBasico(): number {
    return CONFIG.multiplicadorCriticoBase;
  }

  /** Distância usada pelo ataque básico (Arqueiro usa DISTANCIA). */
  protected distanciaDoAtaqueBasico(): Distancia {
    return Distancia.CORPO_A_CORPO;
  }

  /** Atributo usado como foco mágico. */
  protected atributoDeFocoBase(): Atributo {
    return Atributo.INTELIGENCIA;
  }

  /** Soma um valor a um atributo base. */
  protected aumentarAtributoBase(atributo: Atributo, quantidade: number): void {
    this.atributosBaseInternos[atributo] += quantidade;
  }

  // -----------------------------------------------------------------------
  // Auxiliares privados
  // -----------------------------------------------------------------------

  /** Verifica a rolagem de acerto; só deve ser chamado quando ela se aplica. */
  private esquivouDoAtaque(
    ataque: Ataque,
    contexto: ContextoDeHabilidade,
  ): boolean {
    const chance = limitar(ataque.chanceDeAcerto, 0, 1);
    return contexto.proximoAleatorio() > chance;
  }

  /** Monta o resultado devolvido quando o ataque é esquivado. */
  private criarResultadoDeEsquiva(ataque: Ataque): ResultadoDeDano {
    return {
      danoBruto: ataque.danoBruto,
      danoMitigado: ataque.danoBruto,
      danoInterceptado: 0,
      danoFinal: 0,
      esquivou: true,
      critico: false,
      morreu: false,
    };
  }

  /**
   * Calcula o dano bruto com crítico e piso mínimo.
   * A rolagem de crítico só acontece quando a flag `semCritico` não está ativa.
   */
  private calcularDanoBruto(
    ataque: Ataque,
    flags: NonNullable<Ataque['flags']>,
    contexto: ContextoDeHabilidade,
  ): DanoBrutoCalculado {
    let valor = Math.max(0, ataque.danoBruto);
    const critico =
      !flags.semCritico &&
      contexto.proximoAleatorio() < ataque.chanceDeCritico;

    if (critico) {
      valor *= ataque.multiplicadorCritico;
    }

    return { valor: Math.max(CONFIG.danoMinimo, valor), critico };
  }

  /** Deixa a equipe interceptar dano antes que a defesa do alvo seja aplicada. */
  private interceptarDanoComEquipe(
    ataque: Ataque,
    flags: NonNullable<Ataque['flags']>,
    danoBruto: number,
    contexto: ContextoDeHabilidade,
  ): DanoAposInterceptacao {
    if (this.equipeInterna === null || flags.danoRedirecionado) {
      return { restante: danoBruto, interceptado: 0 };
    }

    const ataqueInterceptavel: Ataque = {
      ...ataque,
      danoBruto,
      flags: { ...flags },
    };
    const restante = Math.max(
      0,
      this.equipeInterna.interceptarDano(
        this,
        ataqueInterceptavel,
        contexto,
      ),
    );

    return {
      restante,
      interceptado: Math.max(0, danoBruto - restante),
    };
  }

  /** Aplica a política de empilhamento a um efeito já existente. */
  private aplicarPoliticaDeEmpilhamento(
    existente: EfeitoDeStatus,
    novo: EfeitoDeStatus,
  ): void {
    switch (novo.empilhamento) {
      case Empilhamento.NENHUM:
        existente.renovarDuracao(Math.max(existente.duracao, novo.duracao));
        break;
      case Empilhamento.RENOVAR_DURACAO:
        existente.renovarDuracao(existente.duracao + novo.duracao);
        break;
      case Empilhamento.ACUMULAR:
        existente.acumular(novo);
        break;
      default:
        existente.renovarDuracao(novo.duracao);
    }
  }

  /** Executa o gancho de fim de turno de cada efeito ainda ativo. */
  private processarEfeitosDoTurno(contexto: ContextoDeHabilidade): void {
    for (const efeito of [...this.efeitosInternos]) {
      if (this.efeitosInternos.includes(efeito) && this.estaVivo()) {
        efeito.aoTodoTurno(this, contexto);
      }
    }
  }

  /** Reduz a duração de todos os efeitos e remove os que expiraram. */
  private expirarEfeitos(): void {
    for (const efeito of [...this.efeitosInternos]) {
      efeito.reduzirDuracao();
      if (!efeito.ativo) {
        this.removerEfeito(efeito.tipo);
      }
    }
  }

  /** Avança a recarga de todas as habilidades em um turno. */
  private reduzirCooldownsDasHabilidades(): void {
    for (const habilidade of this.habilidadesInternas) {
      habilidade.reduzirCooldown();
    }
  }

  /** Chance de acerto final, já com bônus dos efeitos e limites do jogo. */
  private calcularAcertoFinal(alvo: Combatente): number {
    let chance = calcularChanceDeAcerto(
      this.atributo(Atributo.AGILIDADE),
      alvo.esquiva,
    );
    for (const efeito of [...this.efeitosInternos]) {
      chance = efeito.modificarChanceDeAcerto(this, chance);
    }
    return limitar(
      chance,
      CONFIG.chanceAcertoMinima,
      CONFIG.chanceAcertoMaxima,
    );
  }

  /** Chance de crítico final, já com bônus dos efeitos e limites do jogo. */
  private calcularCriticoFinal(chanceBase?: number): number {
    let chance = chanceBase ?? this.chanceDeCriticoBase;
    for (const efeito of [...this.efeitosInternos]) {
      chance = efeito.modificarChanceDeCritico(this, chance);
    }
    return limitar(chance, 0, 1);
  }

  /** Dano bruto final, já com bônus dos efeitos e multiplicadores globais. */
  private calcularDanoBrutoComEfeitos(
    danoBruto: number,
    tipo: TipoDeDano,
    contexto: ContextoDeHabilidade | undefined,
  ): number {
    let dano = Math.max(0, danoBruto);
    for (const efeito of [...this.efeitosInternos]) {
      dano = efeito.modificarDanoCausado(this, dano, tipo);
    }
    dano *= this.modificadoresDeDano(contexto);
    return Math.max(CONFIG.danoMinimo, dano);
  }

  /** Remove efeitos marcados para consumo após um ataque (Golpe Preciso). */
  private consumirEfeitosDeAtaque(): void {
    for (const efeito of [...this.efeitosInternos]) {
      if (efeito.consumirAposAtaque()) {
        this.removerEfeito(efeito.tipo);
      }
    }
  }

  /** Adiciona/remove a tag correspondente quando um efeito entra/sai. */
  private sincronizarTagsDeEfeito(
    tipo: TipoDeEfeito,
    aplicar: boolean,
  ): void {
    const tag = TAGS_DE_EFEITO[tipo];
    if (tag === undefined) return;

    if (aplicar) {
      this.tagsInternas.add(tag);
      return;
    }
    if (!this.temEfeito(tipo)) {
      this.tagsInternas.delete(tag);
    }
  }

  /** Retorna o valor do atributo usado como foco mágico. */
  private atributoDeFoco(): number {
    return this.atributo(this.atributoDeFocoBase());
  }

  /** Calcula os atributos efetivos: base + pontos + efeitos. */
  private atributosEfetivos(): Record<Atributo, number> {
    const valores: Record<Atributo, number> = {
      ...this.atributosBaseInternos,
    };
    for (const [atributo, pontos] of this.pontosDistribuidos) {
      valores[atributo] += pontos;
    }
    for (const efeito of [...this.efeitosInternos]) {
      efeito.modificarAtributos(this, valores);
    }
    return valores;
  }

  /** Resultado neutro usado quando não há dano a aplicar. */
  private resultadoVazio(): ResultadoDeDano {
    return {
      danoBruto: 0,
      danoMitigado: 0,
      danoInterceptado: 0,
      danoFinal: 0,
      esquivou: false,
      critico: false,
      morreu: false,
    };
  }
}
