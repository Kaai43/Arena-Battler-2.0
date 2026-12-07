import { ClasseItem } from '../models/index.js';

/**
 * Representa uma habilidade exclusiva de classe originada da PR #9 (src/dominio/),
 * exposta na tela de batalha para visualização no tabuleiro e futura ativação em combate.
 */
export interface HabilidadeDeClasseResumo {
  readonly id: string;
  readonly nome: string;
  readonly classe: Exclude<ClasseItem, 'Neutro'>;
  readonly recurso: string;
  readonly descricao: string;
}

const HABILIDADES_POR_CLASSE: Readonly<
  Record<Exclude<ClasseItem, 'Neutro'>, readonly HabilidadeDeClasseResumo[]>
> = {
  Barbaro: [
    {
      id: 'hab-barbaro-berserk',
      nome: 'Berserk',
      classe: 'Barbaro',
      recurso: 'Fúria',
      descricao: 'Aumenta drasticamente o ataque conforme a vida perdida (mantendo mínimo de 1 PV).',
    },
    {
      id: 'hab-barbaro-golpe',
      nome: 'Golpe Devastador',
      classe: 'Barbaro',
      recurso: 'Ataque',
      descricao: 'Ataque pesado que escala com o bônus de Fúria do Bárbaro.',
    },
    {
      id: 'hab-barbaro-grito',
      nome: 'Grito Intimidador',
      classe: 'Barbaro',
      recurso: 'Controle',
      descricao: 'Reduz o dano causado pelo adversário nos próximos turnos.',
    },
    {
      id: 'hab-barbaro-sede',
      nome: 'Sede de Sangue',
      classe: 'Barbaro',
      recurso: 'Sustentação',
      descricao: 'Golpe feroz que converte parte do dano causado em recuperação de vida.',
    },
  ],
  Paladino: [
    {
      id: 'hab-paladino-protecao',
      nome: 'Proteção Divina',
      classe: 'Paladino',
      recurso: 'Ouro → Escudo',
      descricao: 'Converte Ouro em barreira de Escudo para absorver dano antes da vida.',
    },
    {
      id: 'hab-paladino-martelo',
      nome: 'Martelo da Justiça',
      classe: 'Paladino',
      recurso: 'Controle',
      descricao: 'Golpe sagrado com chance de atordoar e interromper o oponente.',
    },
    {
      id: 'hab-paladino-provocar',
      nome: 'Provocar',
      classe: 'Paladino',
      recurso: 'Defesa',
      descricao: 'Reforça postura defensiva e atrai ataques protegendo aliados.',
    },
    {
      id: 'hab-paladino-maos',
      nome: 'Imposição de Mãos',
      classe: 'Paladino',
      recurso: 'Ouro → Vida',
      descricao: 'Restaura vida ou expande a vida máxima consumindo Ouro.',
    },
  ],
  Arqueiro: [
    {
      id: 'hab-arqueiro-critico',
      nome: 'Tiro Crítico',
      classe: 'Arqueiro',
      recurso: 'Crítico',
      descricao: 'Disparo de alta precisão com dano crítico ampliado pela Aceleração.',
    },
    {
      id: 'hab-arqueiro-chuva',
      nome: 'Chuva de Flechas',
      classe: 'Arqueiro',
      recurso: 'Rajada',
      descricao: 'Sequência de disparos rápidos favorecida pela Aceleração (Haste).',
    },
    {
      id: 'hab-arqueiro-mira',
      nome: 'Mira Afiada',
      classe: 'Arqueiro',
      recurso: 'Marca',
      descricao: 'Aplica marca no alvo aumentando o dano dos próximos disparos.',
    },
    {
      id: 'hab-arqueiro-armadilha',
      nome: 'Armadilha',
      classe: 'Arqueiro',
      recurso: 'Controle',
      descricao: 'Causa dano e desacelera o oponente ao ativar.',
    },
  ],
  Alquimista: [
    {
      id: 'hab-alquimista-acido',
      nome: 'Frasco Ácido',
      classe: 'Alquimista',
      recurso: 'Munição',
      descricao: 'Consome munição para aplicar Veneno (ignora defesa/escudo).',
    },
    {
      id: 'hab-alquimista-fumaca',
      nome: 'Bomba de Fumaça Tóxica',
      classe: 'Alquimista',
      recurso: 'Munição',
      descricao: 'Aplica Queimadura e Veneno contínuos ao longo dos turnos.',
    },
    {
      id: 'hab-alquimista-elixir',
      nome: 'Elixir Restaurador',
      classe: 'Alquimista',
      recurso: 'Munição',
      descricao: 'Recupera vida e remove efeitos negativos ativos.',
    },
    {
      id: 'hab-alquimista-catalisador',
      nome: 'Catalisador Volátil',
      classe: 'Alquimista',
      recurso: 'Munição',
      descricao: 'Detona acúmulos de Veneno e Queimadura para dano explosivo.',
    },
  ],
  Invocador: [
    {
      id: 'hab-invocador-familiar',
      nome: 'Invocar Familiar',
      classe: 'Invocador',
      recurso: 'Criaturas',
      descricao: 'Invoca criatura auxiliar com vida e ações próprias (Criaturas.ts).',
    },
    {
      id: 'hab-invocador-enxame',
      nome: 'Comandar Enxame',
      classe: 'Invocador',
      recurso: 'Criaturas',
      descricao: 'Ordena ataque coordenado que escala com todas as criaturas ativas.',
    },
    {
      id: 'hab-invocador-vinculo',
      nome: 'Vínculo Arcano',
      classe: 'Invocador',
      recurso: 'Suporte',
      descricao: 'Fortalece o poder de ataque e a duração das criaturas invocadas.',
    },
    {
      id: 'hab-invocador-escudo',
      nome: 'Escudo Espiritual',
      classe: 'Invocador',
      recurso: 'Defesa',
      descricao: 'Gera escudo proporcional à quantidade de criaturas em campo.',
    },
  ],
  Vampiro: [
    {
      id: 'hab-vampiro-sangramento',
      nome: 'Sangramento',
      classe: 'Vampiro',
      recurso: 'DoT',
      descricao: 'Aplica sangramento contínuo no alvo ao longo dos turnos.',
    },
    {
      id: 'hab-vampiro-nevoa',
      nome: 'Forma de Névoa',
      classe: 'Vampiro',
      recurso: 'Defesa',
      descricao: 'Reduz o dano recebido e evita efeitos negativos temporariamente.',
    },
    {
      id: 'hab-vampiro-pacto',
      nome: 'Pacto de Sangue',
      classe: 'Vampiro',
      recurso: 'Sacrifício',
      descricao: 'Sacrifica parte da vida atual para amplificar o poder de ataque.',
    },
    {
      id: 'hab-vampiro-banquete',
      nome: 'Banquete Carmesim',
      classe: 'Vampiro',
      recurso: 'Roubo de Vida',
      descricao: 'Drena grande quantidade de vida do oponente respeitando a vida máxima.',
    },
  ],
};

/**
 * Catálogo que conecta as habilidades detalhadas da PR #9 (src/dominio/)
 * à tela de batalha e ao tabuleiro do jogador.
 */
export class CatalogoHabilidades {
  /**
   * Retorna as habilidades exclusivas da classe escolhida para exibição no tabuleiro.
   */
  public static listarPorClasse(
    classe: Exclude<ClasseItem, 'Neutro'>,
  ): readonly HabilidadeDeClasseResumo[] {
    return [...HABILIDADES_POR_CLASSE[classe]];
  }
}
