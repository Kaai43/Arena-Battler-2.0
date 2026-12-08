/**
 * Invocador: conjura criaturas com vida e duração próprias.
 *
 * O poder das habilidades escala com a quantidade de criaturas ativas. Cada
 * criatura age no fim do turno do Invocador e é removida quando morre ou
 * expira.
 */

import { Habilidade } from '../nucleo/Habilidade.js';
import { Personagem } from '../nucleo/Personagem.js';
import { CONFIG, STATUS_BASE } from '../nucleo/Config.js';
import type {
  Ataque,
  ContextoDeHabilidade,
  ResultadoDeDano,
} from '../nucleo/Tipos.js';
import { Atributo, ClasseDePersonagem } from '../nucleo/Tipos.js';
import { criarHabilidadesDeInvocador } from './InvocadorHabilidades.js';
import type { Criatura } from './Criaturas.js';
import { GuardiaoRunico } from './Criaturas.js';

/** Invocador: dano mágico escalado por criaturas ativas. */
export class Invocador extends Personagem {
  private readonly criaturasInternas: Criatura[] = [];

  public constructor(nome: string, nivelInicial = 1) {
    super(nome, nivelInicial);
  }

  public get classe(): ClasseDePersonagem {
    return ClasseDePersonagem.INVOCADOR;
  }

  public get usaMana(): boolean {
    return true;
  }

  protected definirAtributosBase(): Readonly<Record<Atributo, number>> {
    return STATUS_BASE[ClasseDePersonagem.INVOCADOR];
  }

  protected criarHabilidades(): Habilidade[] {
    return criarHabilidadesDeInvocador();
  }

  /** Cópia congelada apenas das criaturas ativas. */
  public get criaturas(): readonly Criatura[] {
    return Object.freeze(
      this.criaturasInternas.filter((criatura) => criatura.ativa),
    );
  }

  /** Quantidade de criaturas ativas. */
  public get criaturasAtivas(): number {
    return this.criaturas.length;
  }

  /** Bônus de dano concedido pelas criaturas ativas. */
  public get bonusDeCriaturas(): number {
    return this.criaturasAtivas * CONFIG.invocador.bonusDeDanoPorCriatura;
  }

  /** Adiciona uma criatura respeitando o limite; retorna false se cheio. */
  public adicionarCriatura(criatura: Criatura): boolean {
    if (this.criaturasInternas.length >= CONFIG.invocador.limiteDeCriaturas) {
      return false;
    }
    this.criaturasInternas.push(criatura);
    return true;
  }

  /** Remove a criatura mais antiga ativa (usada por Convergência Planar). */
  public consumirCriatura(): Criatura | undefined {
    return this.criaturasInternas.shift();
  }

  /** Remove criaturas mortas ou expiradas. */
  private removerCriaturasInativas(): void {
    for (let i = this.criaturasInternas.length - 1; i >= 0; i -= 1) {
      const criatura = this.criaturasInternas[i];
      if (criatura === undefined || !criatura.ativa) {
        this.criaturasInternas.splice(i, 1);
      }
    }
  }

  /** Ataque físico ampliado por cada criatura ativa. */
  public override get ataqueFisico(): number {
    return super.ataqueFisico * (1 + this.bonusDeCriaturas);
  }

  /** Ataque mágico ampliado por cada criatura ativa. */
  public override get ataqueMagico(): number {
    return super.ataqueMagico * (1 + this.bonusDeCriaturas);
  }

  /** Recuperação de mana passiva do pacto com as criaturas. */
  protected override recuperacaoDeManaPorTurno(): number {
    return CONFIG.invocador.regeneracaoDeManaPorTurno;
  }

  /**
   * Um Guardião Rúnico ativo absorve parte do dano antes do Invocador.
   * A absorção consome a vida da própria criatura.
   */
  public override receberDano(
    ataque: Ataque,
    contexto: ContextoDeHabilidade,
  ): ResultadoDeDano {
    const guardiao = this.criaturasInternas.find(
      (criatura): criatura is GuardiaoRunico =>
        criatura instanceof GuardiaoRunico && criatura.ativa,
    );
    if (guardiao === undefined) {
      return super.receberDano(ataque, contexto);
    }

    const absorvido = guardiao.sofrerDano(
      Math.min(guardiao.capacidadeDeAbsorcao, ataque.danoBruto),
    );
    if (absorvido <= 0) {
      return super.receberDano(ataque, contexto);
    }
    const ataqueReduzido: Ataque = {
      ...ataque,
      danoBruto: Math.max(0, ataque.danoBruto - absorvido),
    };
    return super.receberDano(ataqueReduzido, contexto);
  }

  /** Cada criatura age no fim do turno e então pode expirar. */
  protected override aoFinalizarTurno(contexto: ContextoDeHabilidade): void {
    for (const criatura of this.criaturasInternas) {
      if (criatura.ativa) {
        criatura.agir(this, contexto);
      }
      criatura.passarTurno();
    }
    this.removerCriaturasInativas();
  }

  /** Limpa as criaturas ao restaurar o estado inicial. */
  public override recuperarTotalmente(): void {
    super.recuperarTotalmente();
    this.criaturasInternas.length = 0;
  }
}
