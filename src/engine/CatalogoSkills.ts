import { DadosSkillPassiva, SkillPassiva } from '../models/SkillPassiva.js';

export const DADOS_20_SKILLS_PASSIVAS: readonly DadosSkillPassiva[] = [
  {
    id: 'skill_01',
    nome: 'Mão Direita Pesada',
    raridade: 'Bronze',
    foco: 'Posição',
    gatilho: 'onBattleStart',
    icone: '⚔',
    efeito: 'O item mais à direita do tabuleiro ganha +15 de Ataque/Poder na luta.',
  },
  {
    id: 'skill_02',
    nome: 'Olho de Falcão',
    raridade: 'Bronze',
    foco: 'Crítico / Arqueiro',
    gatilho: 'passive',
    icone: '🎯',
    efeito: 'Todos os seus itens ganham +15% de chance de Crítico.',
  },
  {
    id: 'skill_03',
    nome: 'Fúria Incontrolável',
    raridade: 'Prata',
    foco: 'Bárbaro',
    gatilho: 'onHpBelow50',
    icone: '💢',
    efeito: 'Ao cair abaixo de 50% de Vida, ganha +8 de Fúria e +25% de Aceleração por 4s (1x/luta).',
  },
  {
    id: 'skill_04',
    nome: 'Casco Duro',
    raridade: 'Prata',
    foco: 'Paladino / Defesa',
    gatilho: 'onHpBelow70',
    icone: '🛡',
    efeito: 'Primeira vez que cair abaixo de 70% de Vida, ganha Escudo igual a 20% da Vida Máxima.',
  },
  {
    id: 'skill_05',
    nome: 'Mestre dos Frascos',
    raridade: 'Prata',
    foco: 'Alquimista / Munição',
    gatilho: 'onBattleStart',
    icone: '⚗',
    efeito: 'Todos os seus itens com Munição começam a batalha com +1 de Munição máxima.',
  },
  {
    id: 'skill_06',
    nome: 'Pacto da Matilha',
    raridade: 'Prata',
    foco: 'Invocador / Amigos',
    gatilho: 'passive',
    icone: '🐺',
    efeito: 'Cada item com tag Amigo no tabuleiro concede +6% de Aceleração a todos os Amigos.',
  },
  {
    id: 'skill_07',
    nome: 'Sede Ancestral',
    raridade: 'Bronze',
    foco: 'Vampiro / Cura',
    gatilho: 'passive',
    icone: '🩸',
    efeito: 'Aumenta todo Roubo de Vida e Cura recebida em +25%.',
  },
  {
    id: 'skill_08',
    nome: 'Juros Compostos',
    raridade: 'Prata',
    foco: 'Economia',
    gatilho: 'onDayStart',
    icone: '🪙',
    efeito: 'No início de cada Dia, ganha +1 de Ouro extra para cada 10 de Ouro acumulados (máx. +5g).',
  },
  {
    id: 'skill_09',
    nome: 'Barganha de Mercado',
    raridade: 'Bronze',
    foco: 'Venda / Economia',
    gatilho: 'onSellItem',
    icone: '⚖',
    efeito: 'Vender qualquer item concede +1 de Ouro extra e +2 de Vida Máxima permanente.',
  },
  {
    id: 'skill_10',
    nome: 'Ritmo Frenético',
    raridade: 'Prata',
    foco: 'Aceleração',
    gatilho: 'onBattleStart',
    icone: '⚡',
    efeito: 'Nos primeiros 4 segundos da batalha, todos os seus itens recarregam 30% mais rápido.',
  },
  {
    id: 'skill_11',
    nome: 'Chama Persistente',
    raridade: 'Bronze',
    foco: 'DOT / Queimadura',
    gatilho: 'onApplyBurn',
    icone: '🔥',
    efeito: 'Sempre que aplicar Queimadura, aplica +2 acúmulos extras.',
  },
  {
    id: 'skill_12',
    nome: 'Toxina Corrosiva',
    raridade: 'Prata',
    foco: 'DOT / Veneno',
    gatilho: 'onPoisonTick',
    icone: '☠',
    efeito: 'Sempre que o inimigo sofrer dano de Veneno, reduz a Defesa dele em 1 até o fim da luta.',
  },
  {
    id: 'skill_13',
    nome: 'Ferro Afia Ferro',
    raridade: 'Prata',
    foco: 'Armas / Posição',
    gatilho: 'onBuyWeapon',
    icone: '⚒',
    efeito: 'Toda vez que comprar uma Arma, o item mais à esquerda ganha +4 de Ataque permanente.',
  },
  {
    id: 'skill_14',
    nome: 'Sobrecarga Vital',
    raridade: 'Ouro',
    foco: 'Cura / Overheal',
    gatilho: 'onOverheal',
    icone: '💚',
    efeito: 'Primeira vez que curar acima da Vida Máxima na luta, acelera todo o tabuleiro em +40% por 2s.',
  },
  {
    id: 'skill_15',
    nome: 'Calafrio Tático',
    raridade: 'Ouro',
    foco: 'Controle / Freeze',
    gatilho: 'onHpBelow50',
    icone: '❄',
    efeito: 'Primeira vez que cair abaixo de 50% de Vida, congela (pausa recarga) 2 itens inimigos por 2s.',
  },
  {
    id: 'skill_16',
    nome: 'Arsenal Cheio',
    raridade: 'Bronze',
    foco: 'Tabuleiro',
    gatilho: 'onBattleStart',
    icone: '📦',
    efeito: 'Se todos os slots do seu tabuleiro estiverem ocupados, todos os itens ganham +10 de poder.',
  },
  {
    id: 'skill_17',
    nome: 'Recarga Relâmpago',
    raridade: 'Ouro',
    foco: 'Crítico / Combo',
    gatilho: 'onCrit',
    icone: '🌩',
    efeito: 'Sempre que um item acertar Crítico, reduz em 0,8s a recarga do item à direita.',
  },
  {
    id: 'skill_18',
    nome: 'Bênção Solar',
    raridade: 'Bronze',
    foco: 'Dia/Noite',
    gatilho: 'onBattleStart',
    icone: '☀',
    efeito: 'Durante o Dia, inicia o combate com +20 de Escudo e +10% de Defesa.',
  },
  {
    id: 'skill_19',
    nome: 'Caçador Noturno',
    raridade: 'Prata',
    foco: 'Dia/Noite',
    gatilho: 'onBattleStart',
    icone: '🌙',
    efeito: 'Durante a Noite, ganha +15% de Aceleração e +15% de Roubo de Vida em ataques.',
  },
  {
    id: 'skill_20',
    nome: 'Último Fôlego',
    raridade: 'Diamante',
    foco: 'Sobrevivência',
    gatilho: 'onFatalDamage',
    icone: '💎',
    efeito: 'Ao receber golpe fatal, sobrevive com 1 de Vida e ganha Escudo igual a 25% da Vida Máxima (1x/luta).',
  },
];

/**
 * Catálogo central das 20 Skills Passivas obrigatórias (medalhões circulares).
 */
export class CatalogoSkills {
  public static listarTodas(): SkillPassiva[] {
    return DADOS_20_SKILLS_PASSIVAS.map((d) => new SkillPassiva(d));
  }

  public static buscarPorId(id: string): SkillPassiva | null {
    const dado = DADOS_20_SKILLS_PASSIVAS.find((d) => d.id === id.trim());
    return dado ? new SkillPassiva(dado) : null;
  }

  public static sortearSkills(
    quantidade = 3,
    excluirIds: readonly string[] = [],
  ): SkillPassiva[] {
    const bloqueados = new Set(excluirIds);
    const candidatos = DADOS_20_SKILLS_PASSIVAS.filter((d) => !bloqueados.has(d.id)).map(
      (d) => new SkillPassiva(d),
    );

    for (let i = candidatos.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [candidatos[i], candidatos[j]] = [candidatos[j], candidatos[i]];
    }

    return candidatos.slice(0, Math.max(0, Math.min(quantidade, candidatos.length)));
  }
}
