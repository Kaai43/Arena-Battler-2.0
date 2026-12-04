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

import { Guerreiro } from './Guerreiro';
import { Mago } from './Mago';
import { Arqueiro } from './Arqueiro';
import { Curandeiro } from './Curandeiro';
import { Clerigo } from './Clerigo';
import { Barbaro } from './Barbaro';
import { Paladino } from './Paladino';
import { Invocador } from './Invocador';
import { Necromante } from './Necromante';

export { Personagem } from '../nucleo/Personagem';
export { Guerreiro } from './Guerreiro';
export { Mago } from './Mago';
export { Invocador } from './Invocador';
export { Necromante } from './Necromante';
export { Arqueiro } from './Arqueiro';
export { Curandeiro } from './Curandeiro';
export { Clerigo } from './Clerigo';
export { Barbaro } from './Barbaro';
export { Paladino } from './Paladino';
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
  [ClasseDePersonagem.GUERREIRO]: congelar({
    classe: ClasseDePersonagem.GUERREIRO,
    nomeExibido: 'Guerreiro',
    descricao: 'Combatente melee equilibrado, resistente e consistente.',
    papel: 'Melee / equilíbrio',
    requisitos: CONFIG.requisitosDeDesbloqueio[ClasseDePersonagem.GUERREIRO],
    criar: (nome, nivelInicial = 1) => new Guerreiro(nome, nivelInicial),
  }),
  [ClasseDePersonagem.MAGO]: congelar({
    classe: ClasseDePersonagem.MAGO,
    nomeExibido: 'Mago',
    descricao:
      'Dano elemental em área com pouca defesa e gestão de mana.',
    papel: 'Dano mágico / área',
    requisitos: CONFIG.requisitosDeDesbloqueio[ClasseDePersonagem.MAGO],
    criar: (nome, nivelInicial = 1) => new Mago(nome, nivelInicial),
  }),
  [ClasseDePersonagem.INVOCADOR]: congelar({
    classe: ClasseDePersonagem.INVOCADOR,
    nomeExibido: 'Invocador',
    descricao:
      'Subclasse de Mago que conjura familiares arcanos para ampliar seus ataques.',
    papel: 'Dano mágico / invocações',
    requisitos: CONFIG.requisitosDeDesbloqueio[ClasseDePersonagem.INVOCADOR],
    criar: (nome, nivelInicial = 1) => new Invocador(nome, nivelInicial),
  }),
  [ClasseDePersonagem.NECROMANTE]: congelar({
    classe: ClasseDePersonagem.NECROMANTE,
    nomeExibido: 'Necromante',
    descricao:
      'Subclasse de Mago focada em drenar vida e espalhar peste sombria.',
    papel: 'Dano mágico / drenagem',
    requisitos: CONFIG.requisitosDeDesbloqueio[ClasseDePersonagem.NECROMANTE],
    criar: (nome, nivelInicial = 1) => new Necromante(nome, nivelInicial),
  }),
  [ClasseDePersonagem.ARQUEIRO]: congelar({
    classe: ClasseDePersonagem.ARQUEIRO,
    nomeExibido: 'Arqueiro',
    descricao: 'Ataque à distância, precisão e picos de dano crítico.',
    papel: 'Dano à distância',
    requisitos: CONFIG.requisitosDeDesbloqueio[ClasseDePersonagem.ARQUEIRO],
    criar: (nome, nivelInicial = 1) => new Arqueiro(nome, nivelInicial),
  }),
  [ClasseDePersonagem.CURANDEIRO]: congelar({
    classe: ClasseDePersonagem.CURANDEIRO,
    nomeExibido: 'Curandeiro',
    descricao: 'Suporte direto, cura e sustentação de grupo.',
    papel: 'Suporte / cura',
    requisitos: CONFIG.requisitosDeDesbloqueio[ClasseDePersonagem.CURANDEIRO],
    criar: (nome, nivelInicial = 1) => new Curandeiro(nome, nivelInicial),
  }),
  [ClasseDePersonagem.CLERIGO]: congelar({
    classe: ClasseDePersonagem.CLERIGO,
    nomeExibido: 'Clérigo',
    descricao:
      'Buffs divinos, cura e ataques sagrados contra mortos-vivos e demônios.',
    papel: 'Suporte / sagrado',
    requisitos: CONFIG.requisitosDeDesbloqueio[ClasseDePersonagem.CLERIGO],
    criar: (nome, nivelInicial = 1) => new Clerigo(nome, nivelInicial),
  }),
  [ClasseDePersonagem.BARBARO]: congelar({
    classe: ClasseDePersonagem.BARBARO,
    nomeExibido: 'Bárbaro',
    descricao:
      'Dano altíssimo, resistência nula e cooldowns longos. Berserk custa vida.',
    papel: 'Dano melee / risco',
    requisitos: CONFIG.requisitosDeDesbloqueio[ClasseDePersonagem.BARBARO],
    criar: (nome, nivelInicial = 1) => new Barbaro(nome, nivelInicial),
  }),
  [ClasseDePersonagem.PALADINO]: congelar({
    classe: ClasseDePersonagem.PALADINO,
    nomeExibido: 'Paladino',
    descricao:
      'Tanque sagrado que absorve dano dos aliados até um teto.',
    papel: 'Tanque / proteção',
    requisitos: CONFIG.requisitosDeDesbloqueio[ClasseDePersonagem.PALADINO],
    criar: (nome, nivelInicial = 1) => new Paladino(nome, nivelInicial),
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
