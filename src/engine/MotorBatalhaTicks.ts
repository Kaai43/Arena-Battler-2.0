import { Item, Personagem, SkillPassiva } from '../models/index.js';

export type PeriodoCombate = 'DIA' | 'NOITE';

export interface EstadoItemTick {
  readonly instanciaId: string;
  readonly item: Item;
  readonly tempoRecarga: number;
  tempoRestante: number;
  congeladoRestante: number;
  municaoAtual: number | null;
  bonusPoderCombate: number;
  disparouNesteTick: boolean;
}

export interface EventoFlutuanteTick {
  readonly alvo: 'JOGADOR' | 'INIMIGO';
  readonly texto: string;
  readonly tipo: 'dano' | 'critico' | 'escudo' | 'cura' | 'veneno' | 'queimadura' | 'controle';
}

export interface ResultadoTick {
  readonly tempoDecorrido: number;
  readonly encerrada: boolean;
  readonly tempestadeAtiva: boolean;
  readonly vencedor: Personagem | null;
  readonly eventos: readonly string[];
  readonly flutuantes: readonly EventoFlutuanteTick[];
  readonly skillsDisparadasJogador: readonly string[];
  readonly skillsDisparadasInimigo: readonly string[];
  readonly itensJogador: readonly EstadoItemTick[];
  readonly itensInimigo: readonly EstadoItemTick[];
}

interface EstadoLadoCombate {
  readonly dono: Personagem;
  readonly itens: EstadoItemTick[];
  readonly skills: readonly SkillPassiva[];
  readonly capacidadeTabuleiro: number;
  chanceCriticoBonus: number;
  rouboVidaBonus: number;
  multiplicadorCura: number;
  hasteTempBonusPct: number;
  hasteTempRestante: number;
  ritmoFreneticoRestante: number;
  defesaReduzidaCombate: number;
  ativouHp70: boolean;
  ativouHp50Furia: boolean;
  ativouHp50Freeze: boolean;
  ativouOverheal: boolean;
  ativouUltimoFolego: boolean;
  tempoAtaqueBasico: number;
}

export interface OpcoesMotorTicks {
  readonly periodo?: PeriodoCombate;
  readonly skillsJogador?: readonly SkillPassiva[];
  readonly skillsInimigo?: readonly SkillPassiva[];
  readonly capacidadeTabuleiroJogador?: number;
  readonly tempoLimiteSegundos?: number;
}

/**
 * Motor de batalha automática por Ticks (estilo The Bazaar).
 * Processa recargas escaladas por Aceleração (Haste), Munição, Críticos,
 * Veneno, Queimadura, Congelamento (Freeze), impacto Dia/Noite, todas as
 * Skills Passivas de combate e Tempestade de Areia em overtime (após 28s).
 */
export class MotorBatalhaTicks {
  private readonly _ladoJogador: EstadoLadoCombate;
  private readonly _ladoInimigo: EstadoLadoCombate;
  private readonly _periodo: PeriodoCombate;
  private readonly _tempoInicioTempestade: number;
  private readonly _tempoLimiteSegundos: number;
  private _tempoDecorrido: number;
  private _acumuladorSegundoDoT: number;
  private _acumuladorMeioSegundoBurn: number;
  private _danoTempestadeAtual: number;
  private _tempestadeAtiva: boolean;
  private _iniciouHooks: boolean;
  private _encerrada: boolean;

  constructor(
    jogador: Personagem,
    itensJogador: readonly { instanciaId: string; item: Item }[],
    inimigo: Personagem,
    itensInimigo: readonly { instanciaId: string; item: Item }[],
    opcoesOuLimite: number | OpcoesMotorTicks = {},
  ) {
    const opcoes: OpcoesMotorTicks =
      typeof opcoesOuLimite === 'number'
        ? { tempoLimiteSegundos: opcoesOuLimite }
        : opcoesOuLimite;

    this._periodo = opcoes.periodo ?? 'DIA';
    this._tempoInicioTempestade = 28;
    this._tempoLimiteSegundos = Math.max(12, opcoes.tempoLimiteSegundos ?? 45);
    this._tempoDecorrido = 0;
    this._acumuladorSegundoDoT = 0;
    this._acumuladorMeioSegundoBurn = 0;
    this._danoTempestadeAtual = 4;
    this._tempestadeAtiva = false;
    this._iniciouHooks = false;
    this._encerrada = false;

    jogador.limparStatusCombate();
    inimigo.limparStatusCombate();

    this._ladoJogador = this.criarEstadoLado(
      jogador,
      itensJogador,
      opcoes.skillsJogador ?? [],
      opcoes.capacidadeTabuleiroJogador ?? 10,
      2.4,
    );
    this._ladoInimigo = this.criarEstadoLado(
      inimigo,
      itensInimigo,
      opcoes.skillsInimigo ?? [],
      10,
      2.7,
    );
  }

  public get jogador(): Personagem {
    return this._ladoJogador.dono;
  }

  public get inimigo(): Personagem {
    return this._ladoInimigo.dono;
  }

  public get encerrada(): boolean {
    return this._encerrada;
  }

  public get tempestadeAtiva(): boolean {
    return this._tempestadeAtiva;
  }

  public get itensJogador(): readonly EstadoItemTick[] {
    return this._ladoJogador.itens;
  }

  public get itensInimigo(): readonly EstadoItemTick[] {
    return this._ladoInimigo.itens;
  }

  private criarEstadoLado(
    dono: Personagem,
    itensEntrada: readonly { instanciaId: string; item: Item }[],
    skills: readonly SkillPassiva[],
    capacidadeTabuleiro: number,
    tempoBasico: number,
  ): EstadoLadoCombate {
    const itens: EstadoItemTick[] = itensEntrada
      .filter((e) => e.item.tipo === 'Ativo' || e.item.recargaSegundos !== null)
      .map((e) => {
        const recarga = Math.max(1.0, e.item.recargaSegundos ?? 4.0);
        return {
          instanciaId: e.instanciaId,
          item: e.item,
          tempoRecarga: recarga,
          tempoRestante: recarga,
          congeladoRestante: 0,
          municaoAtual: e.item.municao,
          bonusPoderCombate: 0,
          disparouNesteTick: false,
        };
      });

    return {
      dono,
      itens,
      skills,
      capacidadeTabuleiro,
      chanceCriticoBonus: dono.classe === 'Arqueiro' ? 0.25 : 0.08,
      rouboVidaBonus: dono.classe === 'Vampiro' ? 0.3 : 0,
      multiplicadorCura: 1,
      hasteTempBonusPct: 0,
      hasteTempRestante: 0,
      ritmoFreneticoRestante: 0,
      defesaReduzidaCombate: 0,
      ativouHp70: false,
      ativouHp50Furia: false,
      ativouHp50Freeze: false,
      ativouOverheal: false,
      ativouUltimoFolego: false,
      tempoAtaqueBasico: tempoBasico,
    };
  }

  /** Executa todos os gatilhos `onBattleStart` e `passive` no instante 0 da luta. */
  private processarInicioDeBatalha(
    lado: EstadoLadoCombate,
    alvoTag: 'JOGADOR' | 'INIMIGO',
    eventos: string[],
    flutuantes: EventoFlutuanteTick[],
    skillsDisparadas: string[],
  ): void {
    // Bônus ambiental Dia vs Noite
    if (this._periodo === 'DIA' && lado.dono.classe === 'Paladino') {
      const esc = lado.dono.adicionarEscudo(12);
      eventos.push(`☀ Luz do Dia concedeu +${esc} de Escudo a ${lado.dono.nome}.`);
    } else if (this._periodo === 'NOITE' && lado.dono.classe === 'Vampiro') {
      lado.rouboVidaBonus += 0.15;
      eventos.push(`🌙 Luar Noturno ampliou o Roubo de Vida de ${lado.dono.nome}.`);
    }

    const espacosOcupados = lado.itens.reduce((s, e) => s + e.item.tamanhoEspacos, 0);

    for (const skill of lado.skills) {
      const mult = skill.multiplicadorRaridade;
      switch (skill.id) {
        case 'skill_01': {
          // Mão Direita Pesada
          if (lado.itens.length > 0) {
            const ultimo = lado.itens[lado.itens.length - 1];
            const bonus = Math.round(15 * mult);
            ultimo.bonusPoderCombate += bonus;
            skillsDisparadas.push(skill.id);
            eventos.push(`${skill.nome}: ${ultimo.item.nome} ganhou +${bonus} de Poder.`);
          }
          break;
        }
        case 'skill_02': {
          // Olho de Falcão
          lado.chanceCriticoBonus += 0.15 * mult;
          skillsDisparadas.push(skill.id);
          break;
        }
        case 'skill_05': {
          // Mestre dos Frascos
          let afetou = false;
          const extra = Math.max(1, Math.round(1 * mult));
          for (const it of lado.itens) {
            if (it.municaoAtual !== null) {
              it.municaoAtual += extra;
              afetou = true;
            }
          }
          if (afetou) {
            skillsDisparadas.push(skill.id);
            eventos.push(`${skill.nome}: +${extra} de Munição nos itens de ${lado.dono.nome}.`);
          }
          break;
        }
        case 'skill_07': {
          // Sede Ancestral
          lado.multiplicadorCura += 0.25 * mult;
          lado.rouboVidaBonus += 0.08 * mult;
          skillsDisparadas.push(skill.id);
          break;
        }
        case 'skill_10': {
          // Ritmo Frenético
          lado.ritmoFreneticoRestante = 4.0;
          skillsDisparadas.push(skill.id);
          eventos.push(`${skill.nome}: itens de ${lado.dono.nome} +30% mais rápidos por 4s!`);
          break;
        }
        case 'skill_16': {
          // Arsenal Cheio
          if (espacosOcupados >= lado.capacidadeTabuleiro && lado.itens.length > 0) {
            const bonus = Math.round(10 * mult);
            for (const it of lado.itens) {
              it.bonusPoderCombate += bonus;
            }
            skillsDisparadas.push(skill.id);
            eventos.push(`${skill.nome}: tabuleiro cheio concedeu +${bonus} de Poder a tudo!`);
          }
          break;
        }
        case 'skill_18': {
          // Bênção Solar (Dia)
          if (this._periodo === 'DIA') {
            const esc = lado.dono.adicionarEscudo(Math.round(20 * mult));
            skillsDisparadas.push(skill.id);
            flutuantes.push({ alvo: alvoTag, texto: `+${esc} Escudo`, tipo: 'escudo' });
            eventos.push(`☀ ${skill.nome}: ${lado.dono.nome} iniciou com +${esc} de Escudo.`);
          }
          break;
        }
        case 'skill_19': {
          // Caçador Noturno (Noite)
          if (this._periodo === 'NOITE') {
            lado.hasteTempBonusPct += 0.15 * mult;
            lado.hasteTempRestante = 99;
            lado.rouboVidaBonus += 0.15 * mult;
            skillsDisparadas.push(skill.id);
            eventos.push(`🌙 ${skill.nome}: ${lado.dono.nome} ganhou Aceleração e Roubo de Vida!`);
          }
          break;
        }
      }
    }
  }

  /** Avança a luta em `deltaSegundos` (ex.: 0.1s em 1x ou 0.2s em 2x). */
  public avancarTick(deltaSegundos = 0.1): ResultadoTick {
    const eventos: string[] = [];
    const flutuantes: EventoFlutuanteTick[] = [];
    const skillsJogador: string[] = [];
    const skillsInimigo: string[] = [];

    if (this._encerrada) {
      return this.montarResultado(eventos, flutuantes, skillsJogador, skillsInimigo);
    }

    if (!this._iniciouHooks) {
      this._iniciouHooks = true;
      this.processarInicioDeBatalha(
        this._ladoJogador,
        'JOGADOR',
        eventos,
        flutuantes,
        skillsJogador,
      );
      this.processarInicioDeBatalha(
        this._ladoInimigo,
        'INIMIGO',
        eventos,
        flutuantes,
        skillsInimigo,
      );
    }

    this._tempoDecorrido = Number((this._tempoDecorrido + deltaSegundos).toFixed(2));
    this._acumuladorSegundoDoT += deltaSegundos;
    this._acumuladorMeioSegundoBurn += deltaSegundos;

    // Processa ações dos dois lados
    this.processarLado(
      this._ladoJogador,
      this._ladoInimigo,
      'JOGADOR',
      'INIMIGO',
      deltaSegundos,
      eventos,
      flutuantes,
      skillsJogador,
      skillsInimigo,
    );

    if (this._ladoInimigo.dono.estaVivo()) {
      this.processarLado(
        this._ladoInimigo,
        this._ladoJogador,
        'INIMIGO',
        'JOGADOR',
        deltaSegundos,
        eventos,
        flutuantes,
        skillsInimigo,
        skillsJogador,
      );
    }

    // Queimadura a cada 0.5s
    if (this._acumuladorMeioSegundoBurn >= 0.5) {
      this._acumuladorMeioSegundoBurn -= 0.5;
      this.processarTickQueimadura(this._ladoJogador, 'JOGADOR', this._ladoInimigo, flutuantes, skillsInimigo);
      this.processarTickQueimadura(this._ladoInimigo, 'INIMIGO', this._ladoJogador, flutuantes, skillsJogador);
    }

    // Veneno e Tempestade de Areia a cada 1.0s
    if (this._acumuladorSegundoDoT >= 1.0) {
      this._acumuladorSegundoDoT -= 1.0;
      this.processarTickVeneno(
        this._ladoJogador,
        'JOGADOR',
        this._ladoInimigo,
        eventos,
        flutuantes,
        skillsInimigo,
        skillsJogador,
      );
      this.processarTickVeneno(
        this._ladoInimigo,
        'INIMIGO',
        this._ladoJogador,
        eventos,
        flutuantes,
        skillsJogador,
        skillsInimigo,
      );

      if (this._tempoDecorrido >= this._tempoInicioTempestade) {
        if (!this._tempestadeAtiva) {
          this._tempestadeAtiva = true;
          eventos.push('🌪 Tempestade de Areia iniciada! Dano crescente a cada segundo!');
        }
        this.aplicarDanoComFatalCheck(
          this._ladoJogador,
          'JOGADOR',
          this._danoTempestadeAtual,
          true,
          eventos,
          flutuantes,
          skillsJogador,
        );
        this.aplicarDanoComFatalCheck(
          this._ladoInimigo,
          'INIMIGO',
          this._danoTempestadeAtual,
          true,
          eventos,
          flutuantes,
          skillsInimigo,
        );
        this._danoTempestadeAtual += 4;
      }
    }

    // Checa limiares de Vida (<70% e <50%) após os danos do tick
    this.verificarLimiaresDeVida(
      this._ladoJogador,
      this._ladoInimigo,
      'JOGADOR',
      'INIMIGO',
      eventos,
      flutuantes,
      skillsJogador,
    );
    this.verificarLimiaresDeVida(
      this._ladoInimigo,
      this._ladoJogador,
      'INIMIGO',
      'JOGADOR',
      eventos,
      flutuantes,
      skillsInimigo,
    );

    if (
      !this._ladoJogador.dono.estaVivo() ||
      !this._ladoInimigo.dono.estaVivo() ||
      this._tempoDecorrido >= this._tempoLimiteSegundos
    ) {
      this._encerrada = true;
      const vencedor = this.verificarVencedor();
      eventos.push(
        vencedor
          ? `🏆 Fim da batalha! Vencedor: ${vencedor.nome}.`
          : '⚖ Fim da batalha por limite de tempo (empate).',
      );
    }

    return this.montarResultado(eventos, flutuantes, skillsJogador, skillsInimigo);
  }

  public verificarVencedor(): Personagem | null {
    const jVivo = this._ladoJogador.dono.estaVivo();
    const iVivo = this._ladoInimigo.dono.estaVivo();
    if (jVivo && !iVivo) return this._ladoJogador.dono;
    if (!jVivo && iVivo) return this._ladoInimigo.dono;
    if (this._encerrada) {
      if (this._ladoJogador.dono.vida > this._ladoInimigo.dono.vida) {
        return this._ladoJogador.dono;
      }
      if (this._ladoInimigo.dono.vida > this._ladoJogador.dono.vida) {
        return this._ladoInimigo.dono;
      }
    }
    return null;
  }

  private processarLado(
    origem: EstadoLadoCombate,
    alvo: EstadoLadoCombate,
    tagOrigem: 'JOGADOR' | 'INIMIGO',
    tagAlvo: 'JOGADOR' | 'INIMIGO',
    delta: number,
    eventos: string[],
    flutuantes: EventoFlutuanteTick[],
    skillsOrigem: string[],
    skillsAlvo: string[],
  ): void {
    if (origem.hasteTempRestante > 0) {
      origem.hasteTempRestante = Math.max(0, origem.hasteTempRestante - delta);
      if (origem.hasteTempRestante === 0) {
        origem.hasteTempBonusPct = 0;
      }
    }
    if (origem.ritmoFreneticoRestante > 0) {
      origem.ritmoFreneticoRestante = Math.max(0, origem.ritmoFreneticoRestante - delta);
    }

    const bonusFrenetico = origem.ritmoFreneticoRestante > 0 ? 0.3 : 0;
    const fatorBaseHaste =
      1 + Math.max(0, origem.dono.aceleracao) / 100 + origem.hasteTempBonusPct + bonusFrenetico;

    // Pacto da Matilha (skill_06): conta quantos itens com tag Amigo estão no tabuleiro
    const qtdAmigos = origem.itens.filter((i) => i.item.possuiTag('Amigo')).length;
    const skillMatilha = origem.skills.find((s) => s.id === 'skill_06');

    if (origem.itens.length === 0) {
      origem.tempoAtaqueBasico -= delta * fatorBaseHaste;
      if (origem.tempoAtaqueBasico <= 0 && origem.dono.estaVivo() && alvo.dono.estaVivo()) {
        const danoBruto = origem.dono.calcularDano() + alvo.defesaReduzidaCombate;
        const causado = this.aplicarDanoComFatalCheck(
          alvo,
          tagAlvo,
          danoBruto,
          false,
          eventos,
          flutuantes,
          skillsAlvo,
        );
        eventos.push(`[${this._tempoDecorrido.toFixed(1)}s] ${origem.dono.nome} atacou (-${causado}).`);
        origem.tempoAtaqueBasico = 2.4;
      }
      return;
    }

    for (let idx = 0; idx < origem.itens.length; idx += 1) {
      const est = origem.itens[idx];
      est.disparouNesteTick = false;
      if (!origem.dono.estaVivo() || !alvo.dono.estaVivo()) continue;

      if (est.congeladoRestante > 0) {
        est.congeladoRestante = Math.max(0, est.congeladoRestante - delta);
        continue;
      }

      if (est.municaoAtual !== null && est.municaoAtual <= 0) {
        continue;
      }

      let fatorItem = fatorBaseHaste;
      if (skillMatilha && est.item.possuiTag('Amigo') && qtdAmigos > 0) {
        fatorItem += 0.06 * qtdAmigos * skillMatilha.multiplicadorRaridade;
      }

      est.tempoRestante = Math.max(0, est.tempoRestante - delta * fatorItem);
      if (est.tempoRestante <= 0) {
        if (est.municaoAtual !== null) {
          est.municaoAtual -= 1;
        }
        est.disparouNesteTick = true;
        est.tempoRestante = est.tempoRecarga;

        this.dispararEfeitoDoItem(
          est,
          idx,
          qtdAmigos,
          origem,
          alvo,
          tagOrigem,
          tagAlvo,
          eventos,
          flutuantes,
          skillsOrigem,
          skillsAlvo,
        );
      }
    }
  }

  private dispararEfeitoDoItem(
    est: EstadoItemTick,
    indiceNoTabuleiro: number,
    qtdAmigos: number,
    origem: EstadoLadoCombate,
    alvo: EstadoLadoCombate,
    tagOrigem: 'JOGADOR' | 'INIMIGO',
    tagAlvo: 'JOGADOR' | 'INIMIGO',
    eventos: string[],
    flutuantes: EventoFlutuanteTick[],
    skillsOrigem: string[],
    skillsAlvo: string[],
  ): void {
    const item = est.item;
    const texto = `${item.tags.join(' ')} ${item.efeito}`.toLowerCase();
    const multTier = item.multiplicadorRaridade;
    const bonusInvocador = origem.dono.classe === 'Invocador' ? qtdAmigos * 3 : 0;
    const poderBase =
      (item.custoOuro * 2.2 + item.bonusPoderPermanente + est.bonusPoderCombate + bonusInvocador) *
      multTier;

    const ehCritico = Math.random() < Math.min(0.85, origem.chanceCriticoBonus);
    const multCrit = ehCritico ? 2 : 1;

    // Skill 17 — Recarga Relâmpago (onCrit): reduz 0.8s da recarga do item à direita
    if (ehCritico) {
      const recargaRelampago = origem.skills.find((s) => s.id === 'skill_17');
      if (recargaRelampago && indiceNoTabuleiro + 1 < origem.itens.length) {
        const vizinhoDireita = origem.itens[indiceNoTabuleiro + 1];
        const reducao = 0.8 * recargaRelampago.multiplicadorRaridade;
        vizinhoDireita.tempoRestante = Math.max(0.1, vizinhoDireita.tempoRestante - reducao);
        skillsOrigem.push(recargaRelampago.id);
      }
    }

    // Encantamentos extras
    if (item.encantamento === 'Ardente') {
      this.aplicarQueimaduraComHooks(origem, alvo, tagAlvo, 3, flutuantes, skillsOrigem);
    } else if (item.encantamento === 'Toxico') {
      alvo.dono.aplicarVeneno(3);
      flutuantes.push({ alvo: tagAlvo, texto: '+3 Veneno', tipo: 'veneno' });
    }

    // 1. Item de Cura
    if (texto.includes('cura') || texto.includes('restaura')) {
      const curaBruta = Math.max(8, Math.round((10 + poderBase) * origem.multiplicadorCura * multCrit));
      const excessoPotencial = origem.dono.vida + curaBruta - origem.dono.vidaMaxima;
      const curado = origem.dono.curar(curaBruta);
      flutuantes.push({ alvo: tagOrigem, texto: `+${curado} Cura`, tipo: 'cura' });
      eventos.push(
        `[${this._tempoDecorrido.toFixed(1)}s] ${origem.dono.nome} usou ${item.nome} (+${curado} Vida).`,
      );
      if (excessoPotencial > 0) {
        this.verificarOverheal(origem, eventos, skillsOrigem);
      }
      return;
    }

    // 2. Item puro de Escudo
    if (texto.includes('escudo') && !texto.includes('dano') && !texto.includes('causa')) {
      const fatorDia = this._periodo === 'DIA' ? 1.1 : 1.0;
      const escudoBruto = Math.max(
        8,
        Math.round((8 + origem.dono.defesa + poderBase) * fatorDia * multCrit),
      );
      const ganho = origem.dono.adicionarEscudo(escudoBruto);
      flutuantes.push({ alvo: tagOrigem, texto: `+${ganho} Escudo`, tipo: 'escudo' });
      eventos.push(
        `[${this._tempoDecorrido.toFixed(1)}s] ${origem.dono.nome} ativou ${item.nome} (+${ganho} Escudo).`,
      );
      return;
    }

    // 3. Veneno / Queimadura dedicados ou ataque ofensivo
    if (texto.includes('veneno')) {
      const acumulos = Math.max(2, Math.round((2 + item.custoOuro * 0.5) * multTier * multCrit));
      alvo.dono.aplicarVeneno(acumulos);
      flutuantes.push({ alvo: tagAlvo, texto: `+${acumulos} Veneno`, tipo: 'veneno' });
    }
    if (texto.includes('queimadura') || texto.includes('incendi')) {
      const acumulos = Math.max(2, Math.round((2 + item.custoOuro * 0.5) * multTier * multCrit));
      this.aplicarQueimaduraComHooks(origem, alvo, tagAlvo, acumulos, flutuantes, skillsOrigem);
    }

    const danoBruto = Math.max(
      5,
      Math.round(
        (origem.dono.calcularDano() * 0.65 + poderBase + alvo.defesaReduzidaCombate) * multCrit,
      ),
    );
    const causado = this.aplicarDanoComFatalCheck(
      alvo,
      tagAlvo,
      danoBruto,
      false,
      eventos,
      flutuantes,
      skillsAlvo,
      ehCritico,
    );

    // Roubo de Vida (Vampiro / Caçador Noturno / Sede Ancestral)
    if (causado > 0 && (origem.rouboVidaBonus > 0 || texto.includes('roubo') || texto.includes('drena'))) {
      const taxa = Math.max(0.2, origem.rouboVidaBonus);
      const curaBruta = Math.max(1, Math.round(causado * taxa * origem.multiplicadorCura));
      const excesso = origem.dono.vida + curaBruta - origem.dono.vidaMaxima;
      const curado = origem.dono.curar(curaBruta);
      if (curado > 0) {
        flutuantes.push({ alvo: tagOrigem, texto: `+${curado} Vida`, tipo: 'cura' });
      }
      if (excesso > 0) {
        this.verificarOverheal(origem, eventos, skillsOrigem);
      }
    }

    const prefixoCrit = ehCritico ? 'CRIT! ' : '';
    eventos.push(
      `[${this._tempoDecorrido.toFixed(1)}s] ${prefixoCrit}${origem.dono.nome} disparou ${item.nome} (-${causado}).`,
    );
  }

  private aplicarQueimaduraComHooks(
    origem: EstadoLadoCombate,
    alvo: EstadoLadoCombate,
    tagAlvo: 'JOGADOR' | 'INIMIGO',
    base: number,
    flutuantes: EventoFlutuanteTick[],
    skillsOrigem: string[],
  ): void {
    let total = base;
    const chama = origem.skills.find((s) => s.id === 'skill_11');
    if (chama) {
      total += Math.round(2 * chama.multiplicadorRaridade);
      skillsOrigem.push(chama.id);
    }
    alvo.dono.aplicarQueimadura(total);
    flutuantes.push({ alvo: tagAlvo, texto: `+${total} Fogo`, tipo: 'queimadura' });
  }

  private verificarOverheal(
    lado: EstadoLadoCombate,
    eventos: string[],
    skillsDisparadas: string[],
  ): void {
    if (lado.ativouOverheal) return;
    const sobrecarga = lado.skills.find((s) => s.id === 'skill_14');
    if (sobrecarga) {
      lado.ativouOverheal = true;
      lado.hasteTempBonusPct += 0.4 * sobrecarga.multiplicadorRaridade;
      lado.hasteTempRestante = Math.max(lado.hasteTempRestante, 2.0);
      skillsDisparadas.push(sobrecarga.id);
      eventos.push(`${sobrecarga.nome}: Overheal acelerou o tabuleiro de ${lado.dono.nome} em +40%!`);
    }
  }

  private processarTickQueimadura(
    vitima: EstadoLadoCombate,
    tagVitima: 'JOGADOR' | 'INIMIGO',
    _oponente: EstadoLadoCombate,
    flutuantes: EventoFlutuanteTick[],
    skillsVitima: string[],
  ): void {
    if (!vitima.dono.estaVivo() || vitima.dono.queimadura <= 0) return;
    const q = vitima.dono.queimadura;
    const eventosIgnorados: string[] = [];
    const res = vitima.dono.receberDanoQueimadura(q);
    this.checarUltimoFolego(vitima, tagVitima, eventosIgnorados, flutuantes, skillsVitima);

    if (res.danoTotal > 0) {
      const sufixoEsc = res.danoEscudo > 0 ? ` (${res.danoEscudo} 2x Escudo)` : '';
      flutuantes.push({
        alvo: tagVitima,
        texto: `🔥 -${res.danoTotal}${sufixoEsc}`,
        tipo: 'queimadura',
      });
    }
  }

  private processarTickVeneno(
    vitima: EstadoLadoCombate,
    tagVitima: 'JOGADOR' | 'INIMIGO',
    atacante: EstadoLadoCombate,
    eventos: string[],
    flutuantes: EventoFlutuanteTick[],
    skillsAtacante: string[],
    skillsVitima: string[],
  ): void {
    if (!vitima.dono.estaVivo() || vitima.dono.veneno <= 0) return;
    const v = vitima.dono.veneno;
    const dano = vitima.dono.receberDanoVeneno(v);
    this.checarUltimoFolego(vitima, tagVitima, eventos, flutuantes, skillsVitima);

    if (dano > 0) {
      flutuantes.push({ alvo: tagVitima, texto: `☠ -${dano}`, tipo: 'veneno' });
      const toxina = atacante.skills.find((s) => s.id === 'skill_12');
      if (toxina) {
        vitima.defesaReduzidaCombate += Math.max(1, Math.round(1 * toxina.multiplicadorRaridade));
        skillsAtacante.push(toxina.id);
      }
    }
  }

  private aplicarDanoComFatalCheck(
    alvo: EstadoLadoCombate,
    tagAlvo: 'JOGADOR' | 'INIMIGO',
    valor: number,
    ignorarDefesa: boolean,
    eventos: string[],
    flutuantes: EventoFlutuanteTick[],
    skillsAlvo: string[],
    ehCritico = false,
  ): number {
    const causado = alvo.dono.receberDano(valor, ignorarDefesa);
    if (causado > 0) {
      flutuantes.push({
        alvo: tagAlvo,
        texto: ehCritico ? `CRIT! -${causado}` : `-${causado}`,
        tipo: ehCritico ? 'critico' : 'dano',
      });
    }
    this.checarUltimoFolego(alvo, tagAlvo, eventos, flutuantes, skillsAlvo);
    return causado;
  }

  private checarUltimoFolego(
    lado: EstadoLadoCombate,
    tagLado: 'JOGADOR' | 'INIMIGO',
    eventos: string[],
    flutuantes: EventoFlutuanteTick[],
    skillsLado: string[],
  ): void {
    if (lado.dono.estaVivo() || lado.ativouUltimoFolego) return;
    const ultimoFolego = lado.skills.find((s) => s.id === 'skill_20');
    if (ultimoFolego) {
      lado.ativouUltimoFolego = true;
      lado.dono.sobreviverFatalComUmDeVida();
      const escudo = lado.dono.adicionarEscudo(
        Math.round(lado.dono.vidaMaxima * 0.25 * ultimoFolego.multiplicadorRaridade),
      );
      skillsLado.push(ultimoFolego.id);
      flutuantes.push({ alvo: tagLado, texto: `💎 Último Fôlego! +${escudo}`, tipo: 'escudo' });
      eventos.push(`💎 ${ultimoFolego.nome} salvou ${lado.dono.nome} com 1 PV e +${escudo} Escudo!`);
    }
  }

  private verificarLimiaresDeVida(
    lado: EstadoLadoCombate,
    oponente: EstadoLadoCombate,
    tagLado: 'JOGADOR' | 'INIMIGO',
    tagOponente: 'JOGADOR' | 'INIMIGO',
    eventos: string[],
    flutuantes: EventoFlutuanteTick[],
    skillsLado: string[],
  ): void {
    if (!lado.dono.estaVivo()) return;
    const ratio = lado.dono.vida / lado.dono.vidaMaxima;

    if (ratio < 0.7 && !lado.ativouHp70) {
      const casco = lado.skills.find((s) => s.id === 'skill_04');
      if (casco) {
        lado.ativouHp70 = true;
        const esc = lado.dono.adicionarEscudo(
          Math.round(lado.dono.vidaMaxima * 0.2 * casco.multiplicadorRaridade),
        );
        skillsLado.push(casco.id);
        flutuantes.push({ alvo: tagLado, texto: `+${esc} Escudo`, tipo: 'escudo' });
        eventos.push(`🛡 ${casco.nome}: ${lado.dono.nome} ganhou +${esc} de Escudo!`);
      }
    }

    if (ratio < 0.5) {
      if (!lado.ativouHp50Furia) {
        const furiaSkill = lado.skills.find((s) => s.id === 'skill_03');
        if (furiaSkill) {
          lado.ativouHp50Furia = true;
          const ganhoFuria = Math.round(8 * furiaSkill.multiplicadorRaridade);
          lado.dono.adicionarFuria(ganhoFuria);
          lado.hasteTempBonusPct += 0.25;
          lado.hasteTempRestante = Math.max(lado.hasteTempRestante, 4.0);
          skillsLado.push(furiaSkill.id);
          eventos.push(`💢 ${furiaSkill.nome}: +${ganhoFuria} Fúria e +25% Haste por 4s!`);
        }
      }

      if (!lado.ativouHp50Freeze) {
        const calafrio = lado.skills.find((s) => s.id === 'skill_15');
        if (calafrio && oponente.itens.length > 0) {
          lado.ativouHp50Freeze = true;
          const duracao = 2.0 * calafrio.multiplicadorRaridade;
          const alvosFreeze = oponente.itens.slice(0, 2);
          for (const it of alvosFreeze) {
            it.congeladoRestante = Math.max(it.congeladoRestante, duracao);
          }
          skillsLado.push(calafrio.id);
          flutuantes.push({ alvo: tagOponente, texto: '❄ Congelado!', tipo: 'controle' });
          eventos.push(`❄ ${calafrio.nome}: congelou ${alvosFreeze.length} item(ns) de ${oponente.dono.nome}!`);
        }
      }
    }
  }

  private montarResultado(
    eventos: string[],
    flutuantes: EventoFlutuanteTick[],
    skillsDisparadasJogador: string[],
    skillsDisparadasInimigo: string[],
  ): ResultadoTick {
    return {
      tempoDecorrido: this._tempoDecorrido,
      encerrada: this._encerrada,
      tempestadeAtiva: this._tempestadeAtiva,
      vencedor: this.verificarVencedor(),
      eventos,
      flutuantes,
      skillsDisparadasJogador,
      skillsDisparadasInimigo,
      itensJogador: this._ladoJogador.itens,
      itensInimigo: this._ladoInimigo.itens,
    };
  }
}
