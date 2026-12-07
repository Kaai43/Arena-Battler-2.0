/**
 * Arquivo integrador dos personagens.
 *
 * Reexporta todas as classes, expõe o enum ClasseDePersonagem, um registro
 * readonly de metadados e a FabricaDePersonagens. Adicionar uma nova classe
 * exige apenas acrescentar uma entrada ao registro.
 */

import type { Personagem } from '../nucleo/Personagem';
import type { RequisitoDeDesbloqueio } from '../nucleo/Tipos';
import {
  ClasseDePersonagem,
  TODAS_AS_CLASSES,
} from '../nucleo/Tipos';
import type { ProgressoDoJogador } from '../progressao/ProgressoDoJogador';
import { CONFIG } from '../nucleo/Config';

import { Arqueiro } from './Arqueiro';
import { Alquimista } from './Alquimista';
import { Barbaro } from './Barbaro';
import { Paladino } from './Paladino';
import { Invocador } from './Invocador';
import { Vampiro } from './Vampiro';

export { Personagem } from '../nucleo/Personagem';
export { Arqueiro } from './Arqueiro';
export { Alquimista } from './Alquimista';
export { Barbaro } from './Barbaro';
export { Paladino } from './Paladino';
export { Invocador } from './Invocador';
export { Vampiro } from './Vampiro';
export { ClasseDePersonagem } from '../nucleo/Tipos';

/** Metadados de uma classe jogável. */
export interface MetadadosDeClasse {
  readonly classe: ClasseDePersonagem;
  readonly nomeExibido: string;
  readonly descricao: string;
  readonly papel: string;
  readonly requisitos: readonly RequisitoDeDesbloqueio[];
  readonly criar: (nome: string, nivelInicial?: number) => Personagem;
}

/** Classe listada pela fábrica, já com o estado de desbloqueio calculado. */
export interface ClasseListada {
  readonly metadados: MetadadosDeClasse;
  readonly desbloqueada: boolean;
}

/** Congela os metadados e a lista de requisitos para evitar mutação externa. */
function congelar(metadados: MetadadosDeClasse): MetadadosDeClasse {
  return Object.freeze({
    ...metadados,
    requisitos: Object.freeze([...metadados.requisitos]),
  });
}

/** Registro central: única fonte de verdade para criação e listagem. */
export const REGISTRO_DE_CLASSES: Readonly<
  Record<ClasseDePersonagem, MetadadosDeClasse>
> = Object.freeze({
  [ClasseDePersonagem.BARBARO]: congelar({
    classe: ClasseDePersonagem.BARBARO,
    nomeExibido: 'Bárbaro',
    descricao:
      'Dano crescente conforme perde vida, resistência baixa e cooldowns longos.',
    papel: 'Dano corpo a corpo / risco',
    requisitos: CONFIG.requisitosDeDesbloqueio[ClasseDePersonagem.BARBARO],
    criar: (nome, nivelInicial = 1) => new Barbaro(nome, nivelInicial),
  }),
  [ClasseDePersonagem.PALADINO]: congelar({
    classe: ClasseDePersonagem.PALADINO,
    nomeExibido: 'Paladino',
    descricao:
      'Tanque sagrado que converte ouro em escudo e vida máxima para proteger o grupo.',
    papel: 'Tanque / proteção',
    requisitos: CONFIG.requisitosDeDesbloqueio[ClasseDePersonagem.PALADINO],
    criar: (nome, nivelInicial = 1) => new Paladino(nome, nivelInicial),
  }),
  [ClasseDePersonagem.ARQUEIRO]: congelar({
    classe: ClasseDePersonagem.ARQUEIRO,
    nomeExibido: 'Arqueiro',
    descricao:
      'Ataque à distância, críticos frequentes e controle por armadilhas.',
    papel: 'Dano à distância',
    requisitos: CONFIG.requisitosDeDesbloqueio[ClasseDePersonagem.ARQUEIRO],
    criar: (nome, nivelInicial = 1) => new Arqueiro(nome, nivelInicial),
  }),
  [ClasseDePersonagem.ALQUIMISTA]: congelar({
    classe: ClasseDePersonagem.ALQUIMISTA,
    nomeExibido: 'Alquimista',
    descricao:
      'Usa munição alquímica para dano contínuo, cura e buffs temporários.',
    papel: 'Dano em área / suporte',
    requisitos: CONFIG.requisitosDeDesbloqueio[ClasseDePersonagem.ALQUIMISTA],
    criar: (nome, nivelInicial = 1) => new Alquimista(nome, nivelInicial),
  }),
  [ClasseDePersonagem.INVOCADOR]: congelar({
    classe: ClasseDePersonagem.INVOCADOR,
    nomeExibido: 'Invocador',
    descricao:
      'Conjura criaturas com vida e duração próprias; o poder escala com elas.',
    papel: 'Invocação / dano mágico',
    requisitos: CONFIG.requisitosDeDesbloqueio[ClasseDePersonagem.INVOCADOR],
    criar: (nome, nivelInicial = 1) => new Invocador(nome, nivelInicial),
  }),
  [ClasseDePersonagem.VAMPIRO]: congelar({
    classe: ClasseDePersonagem.VAMPIRO,
    nomeExibido: 'Vampiro',
    descricao:
      'Drena vida a cada golpe e troca parte dos próprios PV por poder.',
    papel: 'Dano corpo a corpo / sustentação',
    requisitos: CONFIG.requisitosDeDesbloqueio[ClasseDePersonagem.VAMPIRO],
    criar: (nome, nivelInicial = 1) => new Vampiro(nome, nivelInicial),
  }),
});

/** Fábrica de personagens guiada pelo registro. */
export class FabricaDePersonagens {
  /**
   * Cria um personagem se a classe estiver desbloqueada no progresso.
   * Lança erro descritivo quando a classe ainda está bloqueada.
   */
  public static criar(
    classe: ClasseDePersonagem,
    nome: string,
    progresso: ProgressoDoJogador,
    nivelInicial = 1,
  ): Personagem {
    const metadados = REGISTRO_DE_CLASSES[classe];
    if (metadados === undefined) {
      throw new Error(`Classe desconhecida: ${String(classe)}.`);
    }
    if (!progresso.classeDesbloqueada(classe)) {
      throw new Error(
        `A classe ${metadados.nomeExibido} está bloqueada. Requisitos: ${descreverRequisitos(
          metadados.requisitos,
        )}.`,
      );
    }
    return metadados.criar(nome, nivelInicial);
  }

  /** Lista todas as classes, marcando disponibilidade quando há progresso. */
  public static listarClasses(
    progresso?: ProgressoDoJogador,
  ): readonly ClasseListada[] {
    return Object.freeze(
      TODAS_AS_CLASSES.map((classe) => {
        const metadados = REGISTRO_DE_CLASSES[classe];
        return Object.freeze({
          metadados,
          desbloqueada:
            progresso === undefined
              ? metadados.requisitos.length === 0
              : progresso.classeDesbloqueada(metadados.classe),
        });
      }),
    );
  }

  /** Devolve os metadados de uma classe, lançando erro se ela não existir. */
  public static metadados(classe: ClasseDePersonagem): MetadadosDeClasse {
    const metadados = REGISTRO_DE_CLASSES[classe];
    if (metadados === undefined) {
      throw new Error(`Classe desconhecida: ${String(classe)}.`);
    }
    return metadados;
  }
}

/**
 * Monta a descrição textual dos requisitos de uma classe.
 * É usada na mensagem de erro da fábrica quando a classe ainda está bloqueada.
 */
function descreverRequisitos(
  requisitos: readonly RequisitoDeDesbloqueio[],
): string {
  if (requisitos.length === 0) return 'nenhum';
  return requisitos
    .map((requisito) => {
      const nome =
        REGISTRO_DE_CLASSES[requisito.classe]?.nomeExibido ?? requisito.classe;
      return `${requisito.runs} run(s) com ${nome}`;
    })
    .join(' e ');
}
