/**
 * Inimigo simples para demonstração e testes.
 *
 * Implementa o mesmo contrato Combatente dos personagens, mas sem a
 * complexidade de progressão. Serve para exercitar habilidades, tags e efeitos.
 */

import type { ContextoDeCombate } from './ContextoDeCombate';
import type { EfeitoDeStatus } from './EfeitoDeStatus';
import type {
  Ataque,
  Combatente,
  ResultadoDeDano,
} from './Tipos';
import {
  Distancia,
  TagDeCombate,
  TipoDeDano,
  TipoDeEfeito,
} from './Tipos';
import {
  CONFIG,
  calcularChanceDeAcerto,
  calcularChanceDeCritico,
  calcularReducaoPercentual,
  limitar,
} from './Config';
import { GeradorAleatorioPadrao } from './GeradorAleatorio';

const GERADOR_PADRAO = new GeradorAleatorioPadrao();

export interface OpcoesInimigo {
  readonly nome: string;
  readonly pontosDeVida: number;
  readonly defesaFisica?: number;
  readonly defesaMagica?: number;
  readonly agilidade?: number;
  readonly forca?: number;
  readonly tipoDeAtaque?: TipoDeDano;
  readonly distanciaDeAtaque?: Distancia;
  readonly tags?: readonly TagDeCombate[];
}

export class Inimigo implements Combatente {
  public readonly nome: string;
  private pontosDeVidaAtuais: number;
  private readonly pontosDeVidaMaximosInternos: number;
  private readonly defesaFisicaInterna: number;
  private readonly defesaMagicaInterna: number;
  private readonly agilidade: number;
  private readonly forca: number;
  private readonly tipoDeAtaque: TipoDeDano;
  private readonly distanciaDeAtaque: Distancia;
  private readonly tagsInternas: Set<TagDeCombate>;
  private readonly efeitosInternos: EfeitoDeStatus[];
  private turnosEmpurrado: number;

  public constructor(opcoes: OpcoesInimigo) {
    const nomeLimpo = opcoes.nome.trim();
    if (nomeLimpo.length === 0) {
      throw new Error('O nome do inimigo não pode ser vazio.');
    }
    this.nome = nomeLimpo;
    this.pontosDeVidaMaximosInternos = Math.max(1, Math.floor(opcoes.pontosDeVida));
    this.pontosDeVidaAtuais = this.pontosDeVidaMaximosInternos;
    this.defesaFisicaInterna = Math.max(0, opcoes.defesaFisica ?? 4);
    this.defesaMagicaInterna = Math.max(0, opcoes.defesaMagica ?? 3);
    this.agilidade = Math.max(0, opcoes.agilidade ?? 3);
    this.forca = Math.max(1, opcoes.forca ?? 6);
    this.tipoDeAtaque = opcoes.tipoDeAtaque ?? TipoDeDano.FISICO;
    this.distanciaDeAtaque =
      opcoes.distanciaDeAtaque ?? Distancia.CORPO_A_CORPO;
    this.tagsInternas = new Set<TagDeCombate>(opcoes.tags ?? []);
    this.efeitosInternos = [];
    this.turnosEmpurrado = 0;
  }

  public get pontosDeVida(): number {
    return this.pontosDeVidaAtuais;
  }

  public get pontosDeVidaMaximos(): number {
    return this.pontosDeVidaMaximosInternos;
  }

  public get defesaFisica(): number {
    return this.defesaFisicaInterna;
  }

  public get defesaMagica(): number {
    return this.defesaMagicaInterna;
  }

  public get esquiva(): number {
    return this.agilidade * CONFIG.esquivaPorAgilidade;
  }

  public get tags(): ReadonlySet<TagDeCombate> {
    return new Set(this.tagsInternas);
  }

  public get efeitosAtivos(): readonly EfeitoDeStatus[] {
    return Object.freeze([...this.efeitosInternos]);
  }

  public estaVivo(): boolean {
    return this.pontosDeVidaAtuais > 0;
  }

  public temTag(tag: TagDeCombate): boolean {
    return this.tagsInternas.has(tag);
  }

  public receberDano(
    ataque: Ataque,
    contexto?: ContextoDeCombate,
  ): ResultadoDeDano {
    if (!this.estaVivo()) {
      return this.resultadoVazio();
    }

    const rng = contexto?.rng ?? GERADOR_PADRAO;
    const flags = ataque.flags ?? {};

    if (!flags.ignorarAcerto && rng.proximo() > limitar(ataque.chanceDeAcerto, 0, 1)) {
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

    let danoBruto = Math.max(0, ataque.danoBruto);
    const critico = !flags.semCritico && rng.proximo() < ataque.chanceDeCritico;
    if (critico) {
      danoBruto *= ataque.multiplicadorCritico;
    }
    danoBruto = Math.max(CONFIG.danoMinimo, danoBruto);

    const defesa = flags.ignorarDefesa
      ? 0
      : ataque.tipo === TipoDeDano.FISICO
        ? this.defesaFisicaInterna
        : this.defesaMagicaInterna;
    const reduzido = danoBruto * calcularReducaoPercentual(defesa);
    const danoFinal = Math.min(
      this.pontosDeVidaAtuais,
      Math.max(CONFIG.danoMinimo, Math.floor(danoBruto - reduzido)),
    );
    this.pontosDeVidaAtuais = Math.max(0, this.pontosDeVidaAtuais - danoFinal);

    return {
      danoBruto,
      danoMitigado: Math.max(0, danoBruto - danoFinal),
      danoInterceptado: 0,
      danoFinal,
      esquivou: false,
      critico,
      morreu: !this.estaVivo(),
    };
  }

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

  public aplicarEfeito(efeito: EfeitoDeStatus): boolean {
    if (!this.estaVivo()) return false;
    const existente = this.efeitosInternos.find(
      (ativo) => ativo.tipo === efeito.tipo,
    );
    if (existente !== undefined) {
      existente.renovarDuracao(existente.duracao + efeito.duracao);
    } else {
      this.efeitosInternos.push(efeito);
    }
    this.sincronizarTag(efeito.tipo, true);
    return true;
  }

  public removerEfeito(tipo: TipoDeEfeito): boolean {
    const antes = this.efeitosInternos.length;
    for (let i = this.efeitosInternos.length - 1; i >= 0; i -= 1) {
      if (this.efeitosInternos[i]?.tipo === tipo) {
        this.efeitosInternos.splice(i, 1);
      }
    }
    if (tipo === TipoDeEfeito.MOLHADO) {
      this.tagsInternas.delete(TagDeCombate.MOLHADO);
    }
    if (tipo === TipoDeEfeito.ATORDOADO) {
      this.tagsInternas.delete(TagDeCombate.ATORDOADO);
    }
    return this.efeitosInternos.length < antes;
  }

  public temEfeito(tipo: TipoDeEfeito): boolean {
    return this.efeitosInternos.some((efeito) => efeito.tipo === tipo);
  }

  /** Executa o ataque básico configurado. Retorna null se estiver atordoado. */
  public atacar(
    alvo: Combatente,
    contexto: ContextoDeCombate,
  ): ResultadoDeDano | null {
    if (!this.estaVivo() || !alvo.estaVivo()) return null;
    if (this.temEfeito(TipoDeEfeito.ATORDOADO)) return null;

    const distancia =
      this.turnosEmpurrado > 0
        ? Distancia.DISTANCIA
        : this.distanciaDeAtaque;

    const ataque: Ataque = {
      origem: this,
      danoBruto: this.forca,
      tipo: this.tipoDeAtaque,
      distancia,
      chanceDeAcerto: calcularChanceDeAcerto(this.agilidade, alvo.esquiva),
      chanceDeCritico: calcularChanceDeCritico(this.agilidade),
      multiplicadorCritico: CONFIG.multiplicadorCriticoBase,
    };
    return alvo.receberDano(ataque, contexto);
  }

  /** Inicia o turno do inimigo. Retorna false quando ele perde o turno. */
  public iniciarTurno(_contexto: ContextoDeCombate): boolean {
    if (!this.estaVivo()) return false;
    return !this.temEfeito(TipoDeEfeito.ATORDOADO);
  }

  public finalizarTurno(contexto: ContextoDeCombate): void {
    if (!this.estaVivo()) return;

    for (const efeito of [...this.efeitosInternos]) {
      if (this.efeitosInternos.includes(efeito)) {
        efeito.aoTodoTurno(this, contexto);
      }
      efeito.reduzirDuracao();
      if (!efeito.ativo) {
        this.removerEfeito(efeito.tipo);
      }
    }
    this.turnosEmpurrado = Math.max(0, this.turnosEmpurrado - 1);
  }

  /** Mão de Deus: afasta o inimigo e evita ataques corpo a corpo no turno. */
  public empurrar(): void {
    this.turnosEmpurrado = Math.max(this.turnosEmpurrado, 1);
  }

  public get estaEmpurrado(): boolean {
    return this.turnosEmpurrado > 0;
  }

  private sincronizarTag(tipo: TipoDeEfeito, aplicar: boolean): void {
    if (tipo === TipoDeEfeito.MOLHADO) {
      if (aplicar) this.tagsInternas.add(TagDeCombate.MOLHADO);
      else this.tagsInternas.delete(TagDeCombate.MOLHADO);
    }
    if (tipo === TipoDeEfeito.ATORDOADO) {
      if (aplicar) this.tagsInternas.add(TagDeCombate.ATORDOADO);
      else this.tagsInternas.delete(TagDeCombate.ATORDOADO);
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
