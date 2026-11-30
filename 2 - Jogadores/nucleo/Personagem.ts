/**
 * Classe base abstrata de todos os personagens.
 *
 * Toda a lógica comum do jogo vive aqui: vida, mana, XP, níveis, atributos,
 * efeitos de status, cooldowns, dano, cura e uso de habilidades. As classes
 * concretas apenas definem status, habilidades e pequenos ganchos.
 */

import type { ContextoDeCombate } from './ContextoDeCombate';
import type { Equipe } from './ContextoDeCombate';
import type { EfeitoDeStatus } from './EfeitoDeStatus';
import type { Habilidade } from './Habilidade';
import type {
  Ataque,
  Combatente,
  OpcoesDeAtaque,
  ResultadoDeDano,
  ResultadoDeHabilidade,
} from './Tipos';
import {
  Atributo,
  ClasseDePersonagem,
  Distancia,
  Empilhamento,
  TagDeCombate,
  TipoDeDano,
  TipoDeEfeito,
} from './Tipos';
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
} from './Config';
import { GeradorAleatorioPadrao } from './GeradorAleatorio';

/** Gerador usado apenas quando receberDano é chamado sem contexto. */
const GERADOR_PADRAO = new GeradorAleatorioPadrao();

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

    this.pontosDeVidaAtuais = this.pontosDeVidaMaximos;
    this.manaAtual = this.manaMaxima;
    this.habilidadesInternas = [...this.criarHabilidades()];
  }

  // -----------------------------------------------------------------------
  // Contrato abstrato
  // -----------------------------------------------------------------------

  public abstract get classe(): ClasseDePersonagem;

  public abstract get usaMana(): boolean;

  /** Define o mapa de status base nível 1 da classe. */
  protected abstract definirAtributosBase(): Readonly<Record<Atributo, number>>;

  /** Cria as habilidades da classe. */
  protected abstract criarHabilidades(): Habilidade[];

  // -----------------------------------------------------------------------
  // Getters públicos
  // -----------------------------------------------------------------------

  public get nome(): string {
    return this.nomeInterno;
  }

  public get nivel(): number {
    return this.nivelAtual;
  }

  public get xp(): number {
    return this.xpAtual;
  }

  public get xpParaProximoNivel(): number {
    return xpNecessarioParaProximoNivel(this.nivelAtual);
  }

  public get pontosDisponiveis(): number {
    return this.pontosDisponiveisAtuais;
  }

  public get pontosDeVida(): number {
    return this.pontosDeVidaAtuais;
  }

  public get pontosDeVidaMaximos(): number {
    return calcularPontosDeVidaMaximos(
      this.atributo(Atributo.VITALIDADE),
      this.nivelAtual,
    );
  }

  public get mana(): number {
    return this.manaAtual;
  }

  public get manaMaxima(): number {
    if (!this.usaMana) return 0;
    return calcularManaMaxima(this.atributoDeFoco(), this.nivelAtual);
  }

  public get ataqueFisico(): number {
    return calcularAtaqueFisico(this.atributo(Atributo.FORCA), this.nivelAtual);
  }

  public get ataqueMagico(): number {
    return calcularAtaqueMagico(this.atributoDeFoco(), this.nivelAtual);
  }

  public get defesaFisica(): number {
    return calcularDefesaFisica(
      this.atributo(Atributo.RESISTENCIA),
      this.atributo(Atributo.VITALIDADE),
    );
  }

  public get defesaMagica(): number {
    return calcularDefesaMagica(
      this.atributoDeFoco(),
      this.atributo(Atributo.RESISTENCIA),
    );
  }

  public get esquiva(): number {
    return calcularEsquiva(this.atributo(Atributo.AGILIDADE));
  }

  public get iniciativa(): number {
    return this.atributo(Atributo.AGILIDADE);
  }

  public get chanceDeCriticoBase(): number {
    return calcularChanceDeCritico(this.atributo(Atributo.AGILIDADE));
  }

  public get eficienciaDasHabilidades(): number {
    return eficienciaHabilidade(this.nivelAtual);
  }

  public get habilidades(): readonly Habilidade[] {
    return Object.freeze([...this.habilidadesInternas]);
  }

  public get efeitosAtivos(): readonly EfeitoDeStatus[] {
    return Object.freeze([...this.efeitosInternos]);
  }

  public get tags(): ReadonlySet<TagDeCombate> {
    return new Set(this.tagsInternas);
  }

  public get podeAgir(): boolean {
    return this.estaVivo() && !this.temEfeito(TipoDeEfeito.ATORDOADO);
  }

  public get equipe(): Equipe | null {
    return this.equipeInterna;
  }

  public get estaMantendoDistancia(): boolean {
    return this.distanciaMantidaFlag;
  }

  public estaVivo(): boolean {
    return this.pontosDeVidaAtuais > 0;
  }

  public temTag(tag: TagDeCombate): boolean {
    return this.tagsInternas.has(tag);
  }

  public temEfeito(tipo: TipoDeEfeito): boolean {
    return this.efeitosInternos.some((efeito) => efeito.tipo === tipo);
  }

  public obterEfeito(tipo: TipoDeEfeito): EfeitoDeStatus | undefined {
    return this.efeitosInternos.find((efeito) => efeito.tipo === tipo);
  }

  public obterHabilidade(nome: string): Habilidade | undefined {
    return this.habilidadesInternas.find(
      (habilidade) => habilidade.nome.toLowerCase() === nome.trim().toLowerCase(),
    );
  }

  /**
   * Retorna o atributo efetivo (base + pontos distribuídos + efeitos).
   * Lança erro para atributos que a classe não possui.
   */
  public atributo(atributo: Atributo): number {
    if (!this.atributoEhPermitido(atributo)) {
      throw new Error(
        `O atributo ${atributo} não existe/é utilizado pela classe ${this.classe}.`,
      );
    }
    return this.atributosEfetivos()[atributo];
  }

  /** Cópia imutável dos atributos efetivos. */
  public atributos(): Readonly<Record<Atributo, number>> {
    return Object.freeze({ ...this.atributosEfetivos() });
  }

  // -----------------------------------------------------------------------
  // Dano e cura
  // -----------------------------------------------------------------------

  public receberDano(
    ataque: Ataque,
    contexto?: ContextoDeCombate,
  ): ResultadoDeDano {
    if (!this.estaVivo()) {
      return this.resultadoVazio();
    }

    const rng = contexto?.rng ?? GERADOR_PADRAO;
    const flags = ataque.flags ?? {};

    if (!flags.ignorarAcerto) {
      const chance = limitar(ataque.chanceDeAcerto, 0, 1);
      if (rng.proximo() > chance) {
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
    }

    let danoBruto = Math.max(0, ataque.danoBruto);
    const critico = !flags.semCritico && rng.proximo() < ataque.chanceDeCritico;
    if (critico) {
      danoBruto *= ataque.multiplicadorCritico;
    }
    danoBruto = Math.max(CONFIG.danoMinimo, danoBruto);

    let danoRestante = danoBruto;
    let danoInterceptado = 0;

    // A interceptação acontece antes da mitigação do alvo (ver Paladino).
    if (this.equipeInterna !== null && !flags.danoRedirecionado) {
      const ataqueInterceptavel: Ataque = {
        ...ataque,
        danoBruto: danoRestante,
        flags: { ...flags },
      };
      const restante = this.equipeInterna.interceptarDano(
        this,
        ataqueInterceptavel,
        contexto,
      );
      danoInterceptado = Math.max(0, danoRestante - Math.max(0, restante));
      danoRestante = Math.max(0, restante);
    }

    let danoMitigado = 0;
    if (danoRestante > 0) {
      const mitigacao = Math.max(
        0,
        this.calcularMitigacao(ataque, danoRestante),
      );
      danoMitigado = Math.min(danoRestante, mitigacao);
      danoRestante -= danoMitigado;

      for (const efeito of [...this.efeitosInternos]) {
        danoRestante = Math.max(
          0,
          efeito.modificarDanoRecebido(this, danoRestante, ataque),
        );
      }

      // Dano mínimo apenas quando o ataque realmente atingiu este personagem.
      if (danoInterceptado < danoBruto) {
        danoRestante = Math.max(CONFIG.danoMinimo, danoRestante);
      }
    }

    const danoFinal = Math.min(
      this.pontosDeVidaAtuais,
      Math.max(0, Math.floor(danoRestante)),
    );
    this.pontosDeVidaAtuais = Math.max(0, this.pontosDeVidaAtuais - danoFinal);

    const resultado: ResultadoDeDano = {
      danoBruto,
      danoMitigado: Math.max(0, danoBruto - danoFinal - danoInterceptado),
      danoInterceptado,
      danoFinal,
      esquivou: false,
      critico,
      morreu: !this.estaVivo(),
    };

    this.aoReceberAtaque(ataque, resultado, contexto);
    return resultado;
  }

  /** Dano direto, sem defesa, esquiva ou interceptação. Usado por DoT etc. */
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

  public curar(quantidade: number, _origem?: Combatente): number {
    if (!this.estaVivo() || !Number.isFinite(quantidade) || quantidade <= 0) {
      return 0;
    }
    let cura = Math.max(0, quantidade);
    for (const efeito of [...this.efeitosInternos]) {
      cura = efeito.modificarCuraRecebida(this, cura);
    }
    const espacoLivre = Math.max(0, this.pontosDeVidaMaximos - this.pontosDeVidaAtuais);
    const curado = Math.min(espacoLivre, Math.floor(cura));
    this.pontosDeVidaAtuais += curado;
    return curado;
  }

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

  public recuperarMana(valor: number): number {
    if (!Number.isFinite(valor) || valor < 0) {
      throw new Error('O valor de mana a recuperar deve ser finito e não negativo.');
    }
    const espacoLivre = Math.max(0, this.manaMaxima - this.manaAtual);
    const recuperado = Math.min(espacoLivre, valor);
    this.manaAtual += recuperado;
    return recuperado;
  }

  public recuperarTotalmente(): void {
    this.pontosDeVidaAtuais = this.pontosDeVidaMaximos;
    this.manaAtual = this.manaMaxima;
    this.efeitosInternos.length = 0;
    this.tagsInternas.delete(TagDeCombate.MOLHADO);
    this.tagsInternas.delete(TagDeCombate.ATORDOADO);
    for (const habilidade of this.habilidadesInternas) {
      habilidade.zerarCooldown();
    }
  }

  // -----------------------------------------------------------------------
  // Progressão
  // -----------------------------------------------------------------------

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
      if (this.subirDeNivel()) {
        niveisSubidos += 1;
      } else {
        break;
      }
    }
    return niveisSubidos;
  }

  /**
   * Distribui pontos de status. Rejeita atributo inexistente na classe,
   * quantidade inválida e saldo insuficiente.
   */
  public distribuirPontos(atributo: Atributo, quantidade: number): void {
    if (!this.atributoEhPermitido(atributo)) {
      throw new Error(
        `A classe ${this.classe} não pode receber pontos em ${atributo}.`,
      );
    }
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

  private subirDeNivel(): boolean {
    if (this.nivelAtual >= CONFIG.nivelMaximo) {
      return false;
    }
    this.nivelAtual += 1;
    this.pontosDisponiveisAtuais += CONFIG.pontosPorNivel;
    this.aoSubirDeNivel();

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

  public aplicarEfeito(efeito: EfeitoDeStatus): boolean {
    if (!this.estaVivo()) {
      return false;
    }

    const existente = this.efeitosInternos.find(
      (ativo) => ativo.tipo === efeito.tipo,
    );

    if (existente !== undefined) {
      switch (efeito.empilhamento) {
        case Empilhamento.NENHUM:
          existente.renovarDuracao(
            Math.max(existente.duracao, efeito.duracao),
          );
          break;
        case Empilhamento.RENOVAR_DURACAO:
          existente.renovarDuracao(existente.duracao + efeito.duracao);
          break;
        case Empilhamento.ACUMULAR:
          existente.acumular(efeito);
          break;
        default:
          existente.renovarDuracao(efeito.duracao);
      }
      return true;
    }

    this.efeitosInternos.push(efeito);
    this.sincronizarTagsDeEfeito(efeito.tipo, true);
    efeito.aoAplicar(this);
    return true;
  }

  public removerEfeito(tipo: TipoDeEfeito): boolean {
    const removidos = this.efeitosInternos.filter(
      (efeito) => efeito.tipo === tipo,
    );
    if (removidos.length === 0) {
      return false;
    }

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
   * Remove até `quantidade` efeitos negativos. A Cura Restauradora usa a
   * remoção explícita de sangramento/veneno, mas o método genérico existe para
   * outras habilidades.
   */
  public removerEfeitosNegativos(quantidade = Number.POSITIVE_INFINITY): number {
    let removidos = 0;
    for (const efeito of [...this.efeitosInternos]) {
      if (removidos >= quantidade) break;
      if (!efeito.positivo) {
        if (this.removerEfeito(efeito.tipo)) {
          removidos += 1;
        }
      }
    }
    return removidos;
  }

  // -----------------------------------------------------------------------
  // Turnos
  // -----------------------------------------------------------------------

  public iniciarTurno(contexto: ContextoDeCombate): void {
    if (!this.estaVivo()) return;

    const regeneracao = this.recuperacaoDeManaPorTurno();
    if (regeneracao > 0) {
      this.recuperarMana(Math.round(this.manaMaxima * regeneracao));
    }
    this.aoIniciarTurno(contexto);
  }

  public finalizarTurno(contexto: ContextoDeCombate): void {
    if (!this.estaVivo()) return;

    // 1) Efeitos de dano/cura por turno, ainda com a duração atual.
    for (const efeito of [...this.efeitosInternos]) {
      if (this.efeitosInternos.includes(efeito) && this.estaVivo()) {
        efeito.aoTodoTurno(this, contexto);
      }
    }

    // 2) Gancho de fim de turno antes de expirar efeitos (Berserk cobra vida
    //    enquanto ainda está ativo no último turno).
    if (this.estaVivo()) {
      this.aoFinalizarTurno(contexto);
    }

    // 3) Duração dos efeitos e cooldowns.
    for (const efeito of [...this.efeitosInternos]) {
      efeito.reduzirDuracao();
      if (!efeito.ativo) {
        this.removerEfeito(efeito.tipo);
      }
    }

    for (const habilidade of this.habilidadesInternas) {
      habilidade.reduzirCooldown();
    }
  }

  // -----------------------------------------------------------------------
  // Habilidades e ataques
  // -----------------------------------------------------------------------

  public usarHabilidade(
    nome: string,
    contexto: ContextoDeCombate,
    alvos?: readonly Combatente[],
  ): ResultadoDeHabilidade {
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

  public atacarBasico(
    alvo: Combatente,
    contexto: ContextoDeCombate,
  ): ResultadoDeDano {
    if (!this.estaVivo() || !this.podeAgir || !alvo.estaVivo()) {
      return this.resultadoVazio();
    }

    const ataque = this.montarAtaque(contexto, {
      alvo,
      danoBruto: this.ataqueFisico,
      tipo: TipoDeDano.FISICO,
      distancia: this.distanciaDoAtaqueBasico(),
      chanceDeCritico: this.chanceDeCriticoBase,
      multiplicadorCritico: CONFIG.multiplicadorCriticoBase,
    });

    const resultado = alvo.receberDano(ataque, contexto);
    this.registrarDanoCausado(resultado.danoFinal);
    this.consumirEfeitosDeAtaque();
    return resultado;
  }

  /**
   * Monta um Ataque aplicando acerto, crítico e modificadores de dano dos
   * efeitos ativos. É a única porta de entrada para ataques de habilidades.
   */
  public montarAtaque(
    contexto: ContextoDeCombate | undefined,
    opcoes: OpcoesDeAtaque,
  ): Ataque {
    let chanceDeAcerto = calcularChanceDeAcerto(
      this.atributo(Atributo.AGILIDADE),
      opcoes.alvo.esquiva,
    );
    for (const efeito of [...this.efeitosInternos]) {
      chanceDeAcerto = efeito.modificarChanceDeAcerto(this, chanceDeAcerto);
    }
    chanceDeAcerto = limitar(
      chanceDeAcerto,
      CONFIG.chanceAcertoMinima,
      CONFIG.chanceAcertoMaxima,
    );

    let chanceDeCritico =
      opcoes.chanceDeCritico ?? this.chanceDeCriticoBase;
    for (const efeito of [...this.efeitosInternos]) {
      chanceDeCritico = efeito.modificarChanceDeCritico(this, chanceDeCritico);
    }
    chanceDeCritico = limitar(chanceDeCritico, 0, 1);

    let danoBruto = Math.max(0, opcoes.danoBruto);
    for (const efeito of [...this.efeitosInternos]) {
      danoBruto = efeito.modificarDanoCausado(this, danoBruto, opcoes.tipo);
    }
    danoBruto *= this.modificadoresDeDano(contexto);
    danoBruto = Math.max(CONFIG.danoMinimo, danoBruto);

    return {
      origem: this,
      danoBruto,
      tipo: opcoes.tipo,
      distancia: opcoes.distancia ?? Distancia.CORPO_A_CORPO,
      chanceDeAcerto,
      chanceDeCritico,
      multiplicadorCritico:
        opcoes.multiplicadorCritico ?? CONFIG.multiplicadorCriticoBase,
      flags: opcoes.flags,
    };
  }

  public registrarDanoCausado(quantidade: number): void {
    if (!Number.isFinite(quantidade) || quantidade <= 0) return;
    this.aoCausarDano(quantidade);
  }

  // -----------------------------------------------------------------------
  // Equipe e interceptação
  // -----------------------------------------------------------------------

  public entrarNaEquipe(equipe: Equipe): void {
    if (this.equipeInterna !== null && this.equipeInterna !== equipe) {
      throw new Error(`${this.nome} já pertence a outra equipe.`);
    }
    this.equipeInterna = equipe;
  }

  public sairDaEquipe(): void {
    this.equipeInterna = null;
  }

  public definirDistanciaMantida(valor: boolean): void {
    this.distanciaMantidaFlag = valor;
  }

  /**
   * Gancho de interceptação. O padrão não intercepta nada: devolve o dano
   * restante intacto. O Paladino sobrescreve para absorver dano de aliados.
   */
  public interceptarDanoDeAliado(
    _alvo: Personagem,
    ataque: Ataque,
    _contexto?: ContextoDeCombate,
  ): number {
    return ataque.danoBruto;
  }

  // -----------------------------------------------------------------------
  // Ganchos (Template Method)
  // -----------------------------------------------------------------------

  /** Retorna quanto do dano bruto é mitigado pela defesa. */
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

  protected aoReceberAtaque(
    _ataque: Ataque,
    _resultado: ResultadoDeDano,
    _contexto?: ContextoDeCombate,
  ): void {
    // Gancho opcional.
  }

  protected aoIniciarTurno(_contexto: ContextoDeCombate): void {
    // Gancho opcional.
  }

  protected aoFinalizarTurno(_contexto: ContextoDeCombate): void {
    // Gancho opcional.
  }

  protected aoSubirDeNivel(): void {
    // Gancho opcional.
  }

  protected aoCausarDano(_quantidade: number): void {
    // Gancho opcional.
  }

  /** Multiplicador global de dano (Berserk pode usar). */
  protected modificadoresDeDano(_contexto?: ContextoDeCombate): number {
    return 1;
  }

  /** Frequência de regeneração de mana por turno (fração da mana máxima). */
  protected recuperacaoDeManaPorTurno(): number {
    return 0;
  }

  /** Distância do ataque básico; Arqueiro sobrescreve para DISTANCIA. */
  protected distanciaDoAtaqueBasico(): Distancia {
    return Distancia.CORPO_A_CORPO;
  }

  /** Atributo usado como foco mágico; Clérigo sobrescreve para FE. */
  protected atributoDeFocoBase(): Atributo {
    return Atributo.INTELIGENCIA;
  }

  /** Atributos que a classe pode ler/distribuir. Clérigo sobrescreve. */
  protected atributoEhPermitido(atributo: Atributo): boolean {
    return atributo !== Atributo.FE;
  }

  protected aumentarAtributoBase(atributo: Atributo, quantidade: number): void {
    if (!this.atributoEhPermitido(atributo)) {
      throw new Error(`Atributo ${atributo} não pertence à classe ${this.classe}.`);
    }
    this.atributosBaseInternos[atributo] += quantidade;
  }

  // -----------------------------------------------------------------------
  // Auxiliares privados
  // -----------------------------------------------------------------------

  private atributoDeFoco(): number {
    return this.atributo(this.atributoDeFocoBase());
  }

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

  private consumirEfeitosDeAtaque(): void {
    for (const efeito of [...this.efeitosInternos]) {
      if (efeito.consumirAposAtaque()) {
        this.removerEfeito(efeito.tipo);
      }
    }
  }

  private sincronizarTagsDeEfeito(tipo: TipoDeEfeito, aplicar: boolean): void {
    if (tipo === TipoDeEfeito.MOLHADO) {
      if (aplicar) {
        this.tagsInternas.add(TagDeCombate.MOLHADO);
      } else if (!this.temEfeito(TipoDeEfeito.MOLHADO)) {
        this.tagsInternas.delete(TagDeCombate.MOLHADO);
      }
    }
    if (tipo === TipoDeEfeito.ATORDOADO) {
      if (aplicar) {
        this.tagsInternas.add(TagDeCombate.ATORDOADO);
      } else if (!this.temEfeito(TipoDeEfeito.ATORDOADO)) {
        this.tagsInternas.delete(TagDeCombate.ATORDOADO);
      }
    }
  }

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
