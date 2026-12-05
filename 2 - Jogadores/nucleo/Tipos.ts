/**
 * Tipos compartilhados do sistema de personagens.
 *
 * Este arquivo concentra enums e interfaces que atravessam várias camadas do
 * projeto. Ele não deve conhecer regras de negócio: apenas contratos.
 */

import type { EfeitoDeStatus } from './EfeitoDeStatus';
import type { Personagem } from './Personagem';

// ---------------------------------------------------------------------------
// Atributos e classes
// ---------------------------------------------------------------------------

/** Atributos gerais de um personagem. FE é exclusivo do Clérigo. */
export enum Atributo {
  FORCA = 'FORCA',
  AGILIDADE = 'AGILIDADE',
  RESISTENCIA = 'RESISTENCIA',
  VITALIDADE = 'VITALIDADE',
  INTELIGENCIA = 'INTELIGENCIA',
  CARISMA = 'CARISMA',
  FE = 'FE',
}

/** Classes jogáveis do RPG. */
export enum ClasseDePersonagem {
  GUERREIRO = 'GUERREIRO',
  MAGO = 'MAGO',
  INVOCADOR = 'INVOCADOR',
  NECROMANTE = 'NECROMANTE',
  ARQUEIRO = 'ARQUEIRO',
  CURANDEIRO = 'CURANDEIRO',
  CLERIGO = 'CLERIGO',
  BARBARO = 'BARBARO',
  PALADINO = 'PALADINO',
}

/** Lista ordenada de todas as classes jogáveis. */
export const TODAS_AS_CLASSES: readonly ClasseDePersonagem[] = Object.freeze([
  ClasseDePersonagem.GUERREIRO,
  ClasseDePersonagem.MAGO,
  ClasseDePersonagem.INVOCADOR,
  ClasseDePersonagem.NECROMANTE,
  ClasseDePersonagem.ARQUEIRO,
  ClasseDePersonagem.CURANDEIRO,
  ClasseDePersonagem.CLERIGO,
  ClasseDePersonagem.BARBARO,
  ClasseDePersonagem.PALADINO,
]);

/** Modo de jogo. Em SOLO, o próprio personagem ocupa o papel de aliado. */
export enum ModoDeJogo {
  SOLO = 'SOLO',
  PARTY = 'PARTY',
}

/** Elementos usados pelas magias do Mago. */
export enum Elemento {
  FOGO = 'FOGO',
  GELO = 'GELO',
  RAIO = 'RAIO',
}

// ---------------------------------------------------------------------------
// Combate
// ---------------------------------------------------------------------------

/** Tipos de dano aceitos pelas habilidades e ataques. */
export enum TipoDeDano {
  FISICO = 'FISICO',
  MAGICO = 'MAGICO',
  SAGRADO = 'SAGRADO',
  FOGO = 'FOGO',
  GELO = 'GELO',
  RAIO = 'RAIO',
  VENENO = 'VENENO',
  SANGRAMENTO = 'SANGRAMENTO',
}

/** Distância do ataque, usada por Postura Defensiva, Arqueiro e Mão de Deus. */
export enum Distancia {
  CORPO_A_CORPO = 'CORPO_A_CORPO',
  DISTANCIA = 'DISTANCIA',
}

/** Tags de combate consultadas por habilidades sagradas e por efeitos. */
export enum TagDeCombate {
  MORTO_VIVO = 'MORTO_VIVO',
  DEMONIO = 'DEMONIO',
  FRACO = 'FRACO',
  FRACO_A_SAGRADO = 'FRACO_A_SAGRADO',
  CHEFE = 'CHEFE',
  MOLHADO = 'MOLHADO',
  ATORDOADO = 'ATORDOADO',
}

/** Tipos de alvo que uma habilidade pode declarar. */
export enum TipoDeAlvo {
  SI_MESMO = 'SI_MESMO',
  ALIADO = 'ALIADO',
  ALIADOS_EM_GRUPO = 'ALIADOS_EM_GRUPO',
  INIMIGO = 'INIMIGO',
  INIMIGOS_EM_AREA = 'INIMIGOS_EM_AREA',
}

/** Flags opcionais que alteram a resolução de um ataque. */
export interface FlagsDeAtaque {
  /** Ignora completamente a defesa do alvo. */
  readonly ignorarDefesa?: boolean;
  /** Marca um dano que já foi redirecionado pelo Paladino (evita recursão). */
  readonly danoRedirecionado?: boolean;
  /** Impede que o ataque dispare outro contra-ataque. */
  readonly contraAtaque?: boolean;
  /** Ignora a rolagem de acerto (usado por efeitos internos). */
  readonly ignorarAcerto?: boolean;
  /** Impede a rolagem de crítico. */
  readonly semCritico?: boolean;
  /** Marca dano devolvido/refletido para evitar cadeias de reação. */
  readonly devolvido?: boolean;
}

/** Estrutura de um ataque, produzida por ataques básicos ou habilidades. */
export interface Ataque {
  readonly origem: Combatente;
  readonly danoBruto: number;
  readonly tipo: TipoDeDano;
  readonly distancia: Distancia;
  /** Chance de acerto já calculada pelo atacante (0 a 1). */
  readonly chanceDeAcerto: number;
  /** Chance de crítico já calculada pelo atacante (0 a 1). */
  readonly chanceDeCritico: number;
  /** Multiplicador aplicado quando o ataque é crítico. */
  readonly multiplicadorCritico: number;
  readonly flags?: FlagsDeAtaque;
}

/** Opções para o Personagem montar um Ataque com os modificadores corretos. */
export interface OpcoesDeAtaque {
  readonly alvo: Combatente;
  readonly danoBruto: number;
  readonly tipo: TipoDeDano;
  readonly distancia?: Distancia;
  readonly chanceDeCritico?: number;
  readonly multiplicadorCritico?: number;
  readonly flags?: FlagsDeAtaque;
}

/** Resultado detalhado de um ataque recebido. */
export interface ResultadoDeDano {
  /** Dano antes de defesa, mitigação e interceptação. */
  readonly danoBruto: number;
  /** Dano evitado por defesa/efeitos do próprio alvo. */
  readonly danoMitigado: number;
  /** Dano desviado para outro membro da equipe. */
  readonly danoInterceptado: number;
  /** Dano efetivamente descontado da vida. */
  readonly danoFinal: number;
  /** Verdadeiro quando a rolagem de acerto falhou. */
  readonly esquivou: boolean;
  /** Verdadeiro quando a rolagem de crítico foi bem-sucedida. */
  readonly critico: boolean;
  /** Verdadeiro quando o ataque zerou a vida do alvo. */
  readonly morreu: boolean;
}

/** Resultado de uma tentativa de usar habilidade. */
export interface ResultadoDeHabilidade {
  /** Falso quando a validação ou a execução falhou. */
  readonly sucesso: boolean;
  /** Texto pronto para exibição no log/interface. */
  readonly mensagem: string;
  /** Efeitos aplicados com sucesso. */
  readonly efeitos: readonly EfeitoDeStatus[];
  /** Soma do dano efetivo causado pela habilidade. */
  readonly danoCausado: number;
  /** Soma da cura efetiva realizada pela habilidade. */
  readonly curaRealizada: number;
  /** Nomes dos alvos afetados, na ordem de aplicação. */
  readonly alvosAfetados: readonly string[];
}

/**
 * Contrato mínimo de qualquer ser que participa do combate.
 *
 * O módulo de personagens fornece a implementação `Personagem`; os demais
 * combatentes (inimigos, invocações, etc.) são implementados pelo módulo de
 * combate do jogo e apenas precisam respeitar este contrato.
 */
export interface Combatente {
  readonly nome: string;
  readonly tags: ReadonlySet<TagDeCombate>;
  readonly pontosDeVida: number;
  readonly pontosDeVidaMaximos: number;
  readonly defesaFisica: number;
  readonly defesaMagica: number;
  readonly esquiva: number;

  estaVivo(): boolean;
  temTag(tag: TagDeCombate): boolean;
  receberDano(ataque: Ataque, contexto: ContextoDeHabilidade): ResultadoDeDano;
  sofrerDanoDireto(quantidade: number, tipo?: TipoDeDano, origem?: Combatente): number;
  aplicarEfeito(efeito: EfeitoDeStatus): boolean;
  removerEfeito(tipo: TipoDeEfeito): boolean;

  /** Cura opcional: combatentes que não possuem vida curável podem omitir. */
  curar?(quantidade: number, origem?: Combatente): number;

  /** Consulta opcional de efeito ativo. */
  temEfeito?(tipo: TipoDeEfeito): boolean;

  /** Consulta opcional do efeito ativo (necessária para consumir Queimadura). */
  obterEfeito?(tipo: TipoDeEfeito): EfeitoDeStatus | undefined;

  /**
   * Registro opcional de dano causado. Usado por efeitos como Berserk, mas
   * não é obrigatório para todo combatente.
   */
  registrarDanoCausado?(quantidade: number): void;

  /** Empurra o combatente (Mão de Deus). */
  empurrar?(): void;
}

/**
 * Contrato mínimo consumido pelas habilidades.
 *
 * O módulo de personagens NÃO implementa contexto de combate, fila de turnos
 * nem gerador aleatório. Ele apenas declara o que precisa receber do módulo de
 * combate: o modo (SOLO/PARTY), os aliados, os inimigos e uma fonte de números
 * aleatórios. A implementação concreta fica fora deste módulo; `demo.ts`
 * fornece apenas uma simulação local para exercitar as habilidades.
 */
export interface ContextoDeHabilidade {
  readonly modo: ModoDeJogo;
  readonly aliados: readonly Personagem[];
  readonly inimigos: readonly Combatente[];
  /** Retorna um número em [0, 1). Fornecido pelo módulo de combate. */
  proximoAleatorio(): number;
  /**
   * Marca a ação do turno como consumida (Meditação).
   * Opcional: sem um loop de combate, o módulo externo decide como reagir.
   */
  consumirAcao?(): void;
}

// ---------------------------------------------------------------------------
// Efeitos de status
// ---------------------------------------------------------------------------

/** Identificador estável de cada efeito. Usado por removerEfeito(). */
export enum TipoDeEfeito {
  QUEIMADURA = 'QUEIMADURA',
  SANGRAMENTO = 'SANGRAMENTO',
  VENENO = 'VENENO',
  LENTIDAO = 'LENTIDAO',
  ATORDOADO = 'ATORDOADO',
  MOLHADO = 'MOLHADO',
  REGENERACAO = 'REGENERACAO',
  BENCAO = 'BENCAO',
  POSTURA_DEFENSIVA = 'POSTURA_DEFENSIVA',
  GOLPE_PRECISO = 'GOLPE_PRECISO',
  BERSERK = 'BERSERK',
  PROTECAO_DIVINA = 'PROTECAO_DIVINA',
  CONGELADO = 'CONGELADO',
  IMOBILIZADO = 'IMOBILIZADO',
  ARMADURA_QUEBRADA = 'ARMADURA_QUEBRADA',
  ARMADILHA = 'ARMADILHA',
  INTIMIDADO = 'INTIMIDADO',
  MARCADO_PELO_JULGAMENTO = 'MARCADO_PELO_JULGAMENTO',
  BARREIRA_ARCANA = 'BARREIRA_ARCANA',
  BARREIRA_DE_LUZ = 'BARREIRA_DE_LUZ',
  MIRA_AFIADA = 'MIRA_AFIADA',
  SEDE_DE_SANGUE = 'SEDE_DE_SANGUE',
  PROVOCADO = 'PROVOCADO',
  IMUNIDADE_A_DEBUFFS = 'IMUNIDADE_A_DEBUFFS',
  ESQUIVA_AUMENTADA = 'ESQUIVA_AUMENTADA',
  IMUNIDADE_A_CONTROLE = 'IMUNIDADE_A_CONTROLE',
}

/** Política de empilhamento quando o mesmo efeito é aplicado novamente. */
export enum Empilhamento {
  /** Mantém a maior duração existente. */
  NENHUM = 'NENHUM',
  /** Soma a nova duração à duração restante. */
  RENOVAR_DURACAO = 'RENOVAR_DURACAO',
  /** Acumula potência e soma a duração. */
  ACUMULAR = 'ACUMULAR',
}

// ---------------------------------------------------------------------------
// Progressão
// ---------------------------------------------------------------------------

/** Requisito para desbloquear uma classe. */
export interface RequisitoDeDesbloqueio {
  readonly classe: ClasseDePersonagem;
  readonly runs: number;
}
