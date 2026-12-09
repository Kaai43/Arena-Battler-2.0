import { Personagem } from "../base/Personagem.js";
import {
  Arqueiro,
  Clerigo,
  Guerreiro,
  Mago,
  Paladino,
} from "../classes/index.js";
import { BatalhaInvalidaError } from "../errors/index.js";

export interface ResultadoExperiencia {
  experienciaRecebida: number;
  nivelAnterior: number;
  nivelAtual: number;
  niveisGanhos: number;
  atingiuNivelMaximo: boolean;
  desbloqueouLoja: number | null;
  desbloqueouAliado: number | null;
}

export interface EstadoProgressaoSalvo {
  nivel: number;
  experiencia: number;
  experienciaTotal: number;
  ouro: number;
  aliados?: string[];
}

/**
 * Controla XP, nível (1 a 99), ouro, marcos de loja (a cada 10 níveis) e recrutamento de aliados (25, 50, 99).
 *
 * - **Responsabilidade:** Gerenciar a evolução persistente do herói e seus marcos de progressão na Dungeon.
 * - **Conceito de POO aplicado:** Encapsulamento (`_nivel`, `_ouro`, `_aliados`, `_marcoLojaPendente`, `_marcosAliadosPendentes`).
 * - **Comportamento exclusivo:** Libera loja a cada 10 níveis, recrutamento nos níveis 25/50/99 e pico máximo de poder no Nível 99.
 */
export class ProgressaoJogador {
  static readonly NIVEL_MAXIMO = 99;
  static readonly MARCOS_ALIADOS: readonly number[] = [25, 50, 99];

  private readonly _heroi: Personagem;
  private _nivel = 1;
  private _experiencia = 0;
  private _experienciaTotal = 0;
  private _ouro = 60;
  private _marcoLojaPendente: number | null = null;
  private readonly _marcosAliadosPendentes: number[] = [];
  private readonly _marcosAliadosProcessados = new Set<number>();
  private readonly _aliados: Personagem[] = [];

  constructor(heroi: Personagem) {
    if (!heroi.estaVivo()) {
      throw new BatalhaInvalidaError("Um herói derrotado não pode iniciar a progressão.");
    }
    this._heroi = heroi;
  }

  get nivel(): number {
    return this._nivel;
  }

  get experiencia(): number {
    return this._experiencia;
  }

  get experienciaTotal(): number {
    return this._experienciaTotal;
  }

  get ouro(): number {
    return this._ouro;
  }

  get lojaDisponivel(): boolean {
    return this._marcoLojaPendente !== null;
  }

  get nivelLojaDisponivel(): number | null {
    return this._marcoLojaPendente;
  }

  get proximoNivelLoja(): number | null {
    const proximo = Math.floor(this._nivel / 10 + 1) * 10;
    return proximo <= ProgressaoJogador.NIVEL_MAXIMO ? proximo : null;
  }

  get recrutamentoAliadoDisponivel(): boolean {
    return this._marcosAliadosPendentes.length > 0;
  }

  get nivelMarcoAliadoPendente(): number | null {
    return this._marcosAliadosPendentes[0] ?? null;
  }

  get aliados(): readonly Personagem[] {
    return [...this._aliados];
  }

  get aliadosVivos(): Personagem[] {
    return this._aliados.filter((aliado) => aliado.estaVivo());
  }

  static calcularExperienciaParaNivel(nivelAtual: number): number {
    if (!Number.isFinite(nivelAtual) || nivelAtual < 1) {
      throw new BatalhaInvalidaError("O nível informado para cálculo de experiência é inválido.");
    }
    const nivel = Math.round(nivelAtual);
    if (nivel >= ProgressaoJogador.NIVEL_MAXIMO) {
      return 0;
    }
    const progresso = nivel - 1;
    return Math.round(100 + progresso * 45 + progresso * progresso * 8.5);
  }

  static calcularExperienciaInimigo(nivelInimigo: number, boss: boolean = false): number {
    if (!Number.isFinite(nivelInimigo) || nivelInimigo < 1) {
      throw new BatalhaInvalidaError("O nível do inimigo para cálculo de experiência é inválido.");
    }
    const nivel = Math.max(
      1,
      Math.min(ProgressaoJogador.NIVEL_MAXIMO, Math.round(nivelInimigo))
    );
    const progresso = nivel - 1;
    const base = Math.round(55 + progresso * 24 + progresso * progresso * 2.2);
    return boss ? Math.round(base * 3.5) : base;
  }

  get experienciaParaProximoNivel(): number {
    return ProgressaoJogador.calcularExperienciaParaNivel(this._nivel);
  }

  get nivelMaximoAlcancado(): boolean {
    return this._nivel === ProgressaoJogador.NIVEL_MAXIMO;
  }

  private aplicarEvolucaoNivel(personagem: Personagem, nivelAlvo: number): void {
    personagem.aprimorarAtributos({
      vidaMaxima: 8 + Math.floor(nivelAlvo / 10),
      ataque: 2 + (nivelAlvo >= 50 ? 1 : 0),
      defesa: 1,
      energiaMaxima: 4,
    });

    if (nivelAlvo === ProgressaoJogador.NIVEL_MAXIMO) {
      // Maestria suprema no Nível 99 garantindo o pico máximo de dano possível.
      personagem.aprimorarAtributos({
        vidaMaxima: 120,
        ataque: 40,
        defesa: 10,
        energiaMaxima: 40,
      });
    }
  }

  adicionarOuro(quantidade: number): number {
    if (!Number.isFinite(quantidade) || quantidade < 0) {
      throw new BatalhaInvalidaError("A quantidade de ouro adicionada deve ser não negativa.");
    }
    this._ouro += Math.round(quantidade);
    return this._ouro;
  }

  gastarOuro(quantidade: number): number {
    if (!Number.isFinite(quantidade) || quantidade <= 0) {
      throw new BatalhaInvalidaError("O valor da compra em ouro deve ser positivo.");
    }
    const valor = Math.round(quantidade);
    if (this._ouro < valor) {
      throw new BatalhaInvalidaError(
        `Ouro insuficiente (${this._ouro}/${valor}) para concluir a compra.`
      );
    }
    this._ouro -= valor;
    return this._ouro;
  }

  marcarLojaVisitada(): void {
    this._marcoLojaPendente = null;
  }

  private evoluirAliadoParaNivelAtual(aliado: Personagem): void {
    for (let nivelSim = 2; nivelSim <= this._nivel; nivelSim += 1) {
      this.aplicarEvolucaoNivel(aliado, nivelSim);
    }
  }

  /**
   * Recruta um aliado evoluindo seus atributos para o mesmo nível atual do herói.
   */
  recrutarAliado(aliadoBase: Personagem): Personagem {
    if (this._marcosAliadosPendentes.length === 0) {
      throw new BatalhaInvalidaError(
        "Nenhum marco de recrutamento de aliado está disponível no momento."
      );
    }
    if (!aliadoBase.estaVivo()) {
      throw new BatalhaInvalidaError("Um aliado derrotado não pode ser recrutado.");
    }

    this.evoluirAliadoParaNivelAtual(aliadoBase);

    this._marcosAliadosPendentes.shift();
    this._aliados.push(aliadoBase);
    return aliadoBase;
  }

  /**
   * Recruta automaticamente um aliado aleatório no marco pendente, garantindo ao menos um Clérigo curandeiro no grupo.
   */
  recrutarAliadoAutomatico(gerador: () => number = Math.random): Personagem {
    if (this._marcosAliadosPendentes.length === 0) {
      throw new BatalhaInvalidaError(
        "Nenhum marco de recrutamento de aliado está disponível no momento."
      );
    }

    const marco = this._marcosAliadosPendentes[0];
    const possuiCurandeiro =
      this._heroi instanceof Clerigo ||
      this._aliados.some((aliado) => aliado instanceof Clerigo);

    if (!possuiCurandeiro) {
      return this.recrutarAliado(
        new Clerigo("Aliado Clérigo", `aliado-auto-${marco}-c`)
      );
    }

    const bruto = gerador();
    const sorteio = Number.isFinite(bruto)
      ? Math.min(0.999999999, Math.max(0, bruto))
      : 0;
    const opcoes: ReadonlyArray<() => Personagem> = [
      () => new Guerreiro("Aliado Guerreiro", `aliado-auto-${marco}-g`),
      () => new Mago("Aliado Mago", `aliado-auto-${marco}-m`),
      () => new Arqueiro("Aliado Arqueiro", `aliado-auto-${marco}-a`),
      () => new Paladino("Aliado Paladino", `aliado-auto-${marco}-p`),
      () => new Clerigo("Aliado Clérigo", `aliado-auto-${marco}-c`),
    ];
    const indice = Math.floor(sorteio * opcoes.length);
    return this.recrutarAliado(opcoes[indice]());
  }

  dispensarRecrutamentoPendente(): void {
    this._marcosAliadosPendentes.shift();
  }

  /**
   * Restaura um estado salvo localmente (nível, XP e ouro) aplicando a evolução completa do herói até o nível salvo.
   */
  restaurarEstado(estado: EstadoProgressaoSalvo): void {
    if (
      !Number.isFinite(estado.nivel) ||
      estado.nivel < 1 ||
      estado.nivel > ProgressaoJogador.NIVEL_MAXIMO ||
      !Number.isFinite(estado.experiencia) ||
      estado.experiencia < 0 ||
      !Number.isFinite(estado.experienciaTotal) ||
      estado.experienciaTotal < 0 ||
      !Number.isFinite(estado.ouro) ||
      estado.ouro < 0
    ) {
      throw new BatalhaInvalidaError("Os dados de progressão salvos são inválidos.");
    }

    const nivelAlvo = Math.round(estado.nivel);
    while (this._nivel < nivelAlvo) {
      this._nivel += 1;
      this.aplicarEvolucaoNivel(this._heroi, this._nivel);
      if (ProgressaoJogador.MARCOS_ALIADOS.includes(this._nivel)) {
        this._marcosAliadosProcessados.add(this._nivel);
      }
    }

    this._experienciaTotal = Math.round(estado.experienciaTotal);
    this._experiencia = this.nivelMaximoAlcancado
      ? 0
      : Math.min(Math.max(0, Math.round(estado.experiencia)), Math.max(0, this.experienciaParaProximoNivel - 1));
    this._ouro = Math.round(estado.ouro);

    if (Array.isArray(estado.aliados) && estado.aliados.length > 0) {
      this._aliados.length = 0;
      const classesAliados = estado.aliados.slice(0, 3);
      classesAliados.forEach((classeAliado, indice) => {
        const aliado = this.instanciarAliadoPorClasse(classeAliado, indice + 1);
        this.evoluirAliadoParaNivelAtual(aliado);
        aliado.restaurarVidaCompleta();
        aliado.regenerarEnergia(aliado.energiaMaxima);
        this._aliados.push(aliado);
      });
    }

    this._heroi.restaurarVidaCompleta();
    this._heroi.regenerarEnergia(this._heroi.energiaMaxima);
  }

  private instanciarAliadoPorClasse(classeNome: string, indice: number): Personagem {
    const norm = classeNome
      .trim()
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");
    switch (norm) {
      case "mago":
        return new Mago("Aliado Mago", `aliado-salvo-${indice}-m`);
      case "arqueiro":
        return new Arqueiro("Aliado Arqueiro", `aliado-salvo-${indice}-a`);
      case "paladino":
        return new Paladino("Aliado Paladino", `aliado-salvo-${indice}-p`);
      case "clerigo":
        return new Clerigo("Aliado Clérigo", `aliado-salvo-${indice}-c`);
      default:
        return new Guerreiro("Aliado Guerreiro", `aliado-salvo-${indice}-g`);
    }
  }

  exportarEstado(): EstadoProgressaoSalvo {
    return {
      nivel: this._nivel,
      experiencia: this._experiencia,
      experienciaTotal: this._experienciaTotal,
      ouro: this._ouro,
      aliados: this._aliados.map((aliado) => aliado.classe),
    };
  }

  adicionarExperiencia(quantidade: number): ResultadoExperiencia {
    if (!Number.isFinite(quantidade) || quantidade < 0) {
      throw new BatalhaInvalidaError("A experiência recebida deve ser um número não negativo.");
    }

    const nivelAnterior = this._nivel;
    if (this._marcoLojaPendente !== null) {
      return {
        experienciaRecebida: 0,
        nivelAnterior,
        nivelAtual: this._nivel,
        niveisGanhos: 0,
        atingiuNivelMaximo: this.nivelMaximoAlcancado,
        desbloqueouLoja: null,
        desbloqueouAliado: null,
      };
    }

    const experienciaRecebida = Math.round(quantidade);
    this._experienciaTotal += experienciaRecebida;
    this._experiencia += experienciaRecebida;

    let desbloqueouLoja: number | null = null;
    let desbloqueouAliado: number | null = null;

    while (
      this._nivel < ProgressaoJogador.NIVEL_MAXIMO &&
      this._marcoLojaPendente === null &&
      this._experiencia >= this.experienciaParaProximoNivel
    ) {
      this._experiencia -= this.experienciaParaProximoNivel;
      this._nivel += 1;
      this.aplicarEvolucaoNivel(this._heroi, this._nivel);

      if (this._nivel % 10 === 0) {
        this._marcoLojaPendente = this._nivel;
        desbloqueouLoja = this._nivel;
      }

      if (
        ProgressaoJogador.MARCOS_ALIADOS.includes(this._nivel) &&
        !this._marcosAliadosProcessados.has(this._nivel)
      ) {
        this._marcosAliadosProcessados.add(this._nivel);
        this._marcosAliadosPendentes.push(this._nivel);
        desbloqueouAliado = this._nivel;
      }
    }

    if (this.nivelMaximoAlcancado) {
      this._experiencia = 0;
    } else if (this._marcoLojaPendente !== null) {
      this._experiencia = Math.min(
        this._experiencia,
        Math.max(0, this.experienciaParaProximoNivel - 1)
      );
    }

    return {
      experienciaRecebida,
      nivelAnterior,
      nivelAtual: this._nivel,
      niveisGanhos: this._nivel - nivelAnterior,
      atingiuNivelMaximo: this.nivelMaximoAlcancado,
      desbloqueouLoja,
      desbloqueouAliado,
    };
  }
}
