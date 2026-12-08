/**
 * Bases reutilizáveis para habilidades de dano.
 *
 * As habilidades novas seguem quase sempre o mesmo molde: percorrer alvos,
 * calcular dano por eficiência, chamar `causarDano` e aplicar um efeito em quem
 * sobreviveu. Estas classes concentram esse fluxo para que cada habilidade
 * concreta declare apenas seus números e seu efeito.
 */

import type { Personagem } from './Personagem.js';
import type {
  Combatente,
  ContextoDeHabilidade,
  ResultadoDeDano,
  ResultadoDeHabilidade,
} from './Tipos.js';
import { Distancia, TipoDeDano } from './Tipos.js';
import { Habilidade } from './Habilidade.js';
import type { TipoDeAlvo } from './Tipos.js';

/** Predicado que libera um bônus de dano contra um alvo. */
export interface BonusCondicional {
  readonly predicado: (alvo: Combatente) => boolean;
  /** Fração extra (0,4 = +40%). */
  readonly multiplicadorExtra: number;
}

/** Opções comuns das habilidades de dano em área. */
export interface OpcoesDanoEmArea {
  readonly nome: string;
  readonly descricao: string;
  readonly tipoDeAlvo: TipoDeAlvo;
  readonly custoDeManaBase?: number;
  readonly custoDeManaPercentual?: number;
  readonly cooldownBase: number;
  readonly nivelMinimoDesbloqueio?: number;
  readonly usosMaximosPorCombate?: number;
  readonly multiplicadorDeAtaque: number;
  readonly danoBase: number;
  readonly tipoDeDano: TipoDeDano;
  readonly distancia: Distancia;
  readonly fonteDeAtaque: 'fisico' | 'magico';
  readonly chanceDeCritico?: number;
  readonly multiplicadorCritico?: number;
  readonly bonusCondicional?: BonusCondicional;
  readonly aoAtingir?: (
    usuario: Personagem,
    alvo: Combatente,
    resultado: ResultadoDeDano,
    contexto: ContextoDeHabilidade,
  ) => void;
}

/** Opções comuns das habilidades de dano em alvo único. */
export type OpcoesDanoEmAlvoUnico = OpcoesDanoEmArea;

/** Dano em todos os alvos já resolvidos pela habilidade. */
export class HabilidadeDeDanoEmArea extends Habilidade {
  protected readonly opcoes: OpcoesDanoEmArea;

  public constructor(opcoes: OpcoesDanoEmArea) {
    super({
      nome: opcoes.nome,
      descricao: opcoes.descricao,
      tipoDeAlvo: opcoes.tipoDeAlvo,
      custoDeManaBase: opcoes.custoDeManaBase ?? 0,
      custoDeManaPercentual: opcoes.custoDeManaPercentual,
      cooldownBase: opcoes.cooldownBase,
      nivelMinimoDesbloqueio: opcoes.nivelMinimoDesbloqueio,
      usosMaximosPorCombate: opcoes.usosMaximosPorCombate,
    });
    this.opcoes = opcoes;
  }

  protected executar(
    usuario: Personagem,
    contexto: ContextoDeHabilidade,
    alvos: readonly Combatente[],
  ): ResultadoDeHabilidade {
    const eficiencia = this.eficiencia(usuario.nivel);
    const ataque =
      this.opcoes.fonteDeAtaque === 'fisico'
        ? usuario.ataqueFisico
        : usuario.ataqueMagico;

    let danoTotal = 0;
    const alvosAfetados: string[] = [];

    for (const alvo of alvos) {
      if (!alvo.estaVivo()) continue;

      let dano =
        (ataque * this.opcoes.multiplicadorDeAtaque +
          this.opcoes.danoBase) *
        eficiencia;
      if (
        this.opcoes.bonusCondicional !== undefined &&
        this.opcoes.bonusCondicional.predicado(alvo)
      ) {
        dano *= 1 + this.opcoes.bonusCondicional.multiplicadorExtra;
      }

      const resultado = this.causarDano(
        usuario,
        alvo,
        contexto,
        dano,
        this.opcoes.tipoDeDano,
        {
          distancia: this.opcoes.distancia,
          chanceDeCritico: this.opcoes.chanceDeCritico,
          multiplicadorCritico: this.opcoes.multiplicadorCritico,
        },
      );
      danoTotal += resultado.danoFinal;
      alvosAfetados.push(alvo.nome);

      // Efeitos só entram em quem sobreviveu ao golpe.
      if (alvo.estaVivo()) {
        this.opcoes.aoAtingir?.(usuario, alvo, resultado, contexto);
      }
    }

    if (alvosAfetados.length === 0) {
      return this.falha('Nenhum alvo vivo atingido.');
    }

    return this.sucesso(
      `${usuario.nome} usa ${this.nome} em ${alvosAfetados.join(', ')}: ${Math.round(
        danoTotal,
      )} de dano.`,
      { danoCausado: danoTotal, alvosAfetados },
    );
  }
}

/** Dano em um único alvo; falha se não houver alvo vivo. */
export class HabilidadeDeDanoEmAlvoUnico extends Habilidade {
  protected readonly opcoes: OpcoesDanoEmAlvoUnico;

  public constructor(opcoes: OpcoesDanoEmAlvoUnico) {
    super({
      nome: opcoes.nome,
      descricao: opcoes.descricao,
      tipoDeAlvo: opcoes.tipoDeAlvo,
      custoDeManaBase: opcoes.custoDeManaBase ?? 0,
      custoDeManaPercentual: opcoes.custoDeManaPercentual,
      cooldownBase: opcoes.cooldownBase,
      nivelMinimoDesbloqueio: opcoes.nivelMinimoDesbloqueio,
      usosMaximosPorCombate: opcoes.usosMaximosPorCombate,
    });
    this.opcoes = opcoes;
  }

  protected executar(
    usuario: Personagem,
    contexto: ContextoDeHabilidade,
    alvos: readonly Combatente[],
  ): ResultadoDeHabilidade {
    const alvo = alvos[0];
    if (alvo === undefined || !alvo.estaVivo()) {
      return this.falha(`Nenhum alvo válido para ${this.nome}.`);
    }

    const eficiencia = this.eficiencia(usuario.nivel);
    const ataque =
      this.opcoes.fonteDeAtaque === 'fisico'
        ? usuario.ataqueFisico
        : usuario.ataqueMagico;
    let dano =
      (ataque * this.opcoes.multiplicadorDeAtaque + this.opcoes.danoBase) *
      eficiencia;
    if (
      this.opcoes.bonusCondicional !== undefined &&
      this.opcoes.bonusCondicional.predicado(alvo)
    ) {
      dano *= 1 + this.opcoes.bonusCondicional.multiplicadorExtra;
    }

    const resultado = this.causarDano(
      usuario,
      alvo,
      contexto,
      dano,
      this.opcoes.tipoDeDano,
      {
        distancia: this.opcoes.distancia,
        chanceDeCritico: this.opcoes.chanceDeCritico,
        multiplicadorCritico: this.opcoes.multiplicadorCritico,
      },
    );

    if (alvo.estaVivo()) {
      this.opcoes.aoAtingir?.(usuario, alvo, resultado, contexto);
    }

    return this.sucesso(
      `${usuario.nome} usa ${this.nome} em ${alvo.nome}: ${Math.round(
        resultado.danoFinal,
      )} de dano.`,
      { danoCausado: resultado.danoFinal, alvosAfetados: [alvo.nome] },
    );
  }
}

/** Alias semântico para habilidades de área com bônus condicional. */
export class HabilidadeDeDanoComBonusCondicional extends HabilidadeDeDanoEmArea {}

/** Alias semântico para habilidades de alvo único com bônus condicional. */
export class HabilidadeDeDanoEmAlvoUnicoComBonusCondicional extends HabilidadeDeDanoEmAlvoUnico {}

/** Fábrica de magias em área declaradas por dados no CONFIG. */
export function criarMagiaEmArea(opcoes: OpcoesDanoEmArea): Habilidade {
  return new HabilidadeDeDanoEmArea(opcoes);
}
