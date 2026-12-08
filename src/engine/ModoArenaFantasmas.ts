import {
  BatalhaInvalidaError,
  FantasmaInvalidoError,
  JogadorDerrotadoError,
} from '../errors/index.js';
import { Item, Personagem, SnapshotPersonagem } from '../models/index.js';
import { ModoBatalha } from './ModoBatalha.js';
import { MotorBatalhaTicks, OpcoesMotorTicks, ResultadoTick } from './MotorBatalhaTicks.js';
import { SistemaOuro } from './SistemaOuro.js';

const CHAVE_FANTASMAS_STORAGE = 'arena_batalha_fantasmas_v1';

/** Pool de 6 Fantasmas pré-prontos (1 por classe) usados quando o localStorage estiver vazio. */
const FANTASMAS_PRE_PRONTOS: readonly SnapshotPersonagem[] = [
  {
    id: 'ghost-preset-barbaro',
    nome: 'Ragnar, Fantasma da Fúria',
    classe: 'Bárbaro',
    vidaMaxima: 120,
    ataque: 18,
    defesa: 5,
    aceleracao: 10,
    escudo: 0,
    ouro: 5,
    cartasIds: [],
    itens: [
      { id: 'neutro_03', raridade: 'Bronze' },
      { id: 'neutro_07', raridade: 'Prata' },
    ],
    skillsIds: ['skill_03'],
  },
  {
    id: 'ghost-preset-paladino',
    nome: 'Seraphina, Fantasma Solar',
    classe: 'Paladino',
    vidaMaxima: 130,
    ataque: 13,
    defesa: 9,
    aceleracao: 8,
    escudo: 10,
    ouro: 5,
    cartasIds: [],
    itens: [
      { id: 'neutro_04', raridade: 'Prata' },
      { id: 'neutro_05', raridade: 'Bronze' },
    ],
    skillsIds: ['skill_04', 'skill_18'],
  },
  {
    id: 'ghost-preset-arqueiro',
    nome: 'Sylvan, Fantasma Preciso',
    classe: 'Arqueiro',
    vidaMaxima: 95,
    ataque: 16,
    defesa: 4,
    aceleracao: 25,
    escudo: 0,
    ouro: 5,
    cartasIds: [],
    itens: [
      { id: 'neutro_06', raridade: 'Prata' },
      { id: 'neutro_07', raridade: 'Bronze' },
    ],
    skillsIds: ['skill_02', 'skill_17'],
  },
  {
    id: 'ghost-preset-alquimista',
    nome: 'Morvus, Fantasma Tóxico',
    classe: 'Alquimista',
    vidaMaxima: 100,
    ataque: 12,
    defesa: 5,
    aceleracao: 16,
    escudo: 4,
    ouro: 5,
    cartasIds: [],
    itens: [
      { id: 'neutro_05', raridade: 'Prata' },
      { id: 'neutro_07', raridade: 'Prata', encantamento: 'Toxico' },
    ],
    skillsIds: ['skill_05', 'skill_12'],
  },
  {
    id: 'ghost-preset-invocador',
    nome: 'Vael, Fantasma da Matilha',
    classe: 'Invocador',
    vidaMaxima: 95,
    ataque: 11,
    defesa: 4,
    aceleracao: 14,
    escudo: 5,
    ouro: 5,
    cartasIds: [],
    itens: [
      { id: 'neutro_01', raridade: 'Bronze' },
      { id: 'neutro_04', raridade: 'Bronze' },
    ],
    skillsIds: ['skill_06'],
  },
  {
    id: 'ghost-preset-vampiro',
    nome: 'Vladmir, Fantasma Noturno',
    classe: 'Vampiro',
    vidaMaxima: 105,
    ataque: 15,
    defesa: 5,
    aceleracao: 15,
    escudo: 0,
    ouro: 5,
    cartasIds: [],
    itens: [
      { id: 'neutro_07', raridade: 'Prata' },
      { id: 'neutro_01', raridade: 'Bronze' },
    ],
    skillsIds: ['skill_07', 'skill_19'],
  },
];

/**
 * Modo Arena de Fantasmas (PvP Assíncrono).
 * Executa batalhas noturnas via `MotorBatalhaTicks`, possui pool de Fantasmas
 * pré-prontos, salva snapshots no `localStorage` e suporta Base64 com `FantasmaInvalidoError`.
 */
export class ModoArenaFantasmas extends ModoBatalha {
  private readonly _jogador: Personagem;
  private readonly _fantasmaOponente: Personagem;
  private readonly _sistemaOuro: SistemaOuro;
  private readonly _itensJogador: readonly { instanciaId: string; item: Item }[];
  private readonly _itensFantasma: readonly { instanciaId: string; item: Item }[];
  private readonly _opcoesTicks: OpcoesMotorTicks;
  private _emAndamento: boolean;
  private _vencedorFinal: Personagem | null;

  constructor(
    jogador: Personagem,
    fantasmaOponente: Personagem,
    sistemaOuro = new SistemaOuro(6),
    limiteTurnos = 30,
    itensJogador: readonly { instanciaId: string; item: Item }[] = [],
    itensFantasma: readonly { instanciaId: string; item: Item }[] = [],
    opcoesTicks: OpcoesMotorTicks = { periodo: 'NOITE' },
  ) {
    super(
      'Arena de Fantasmas',
      'Enfrente builds Fantasma salvas localmente ou importadas e ganhe Ouro ao vencer.',
      limiteTurnos,
    );
    this._jogador = jogador;
    this._fantasmaOponente = fantasmaOponente;
    this._sistemaOuro = sistemaOuro;
    this._itensJogador = [...itensJogador];
    this._itensFantasma = [...itensFantasma];
    this._opcoesTicks = { periodo: 'NOITE', ...opcoesTicks };
    this._emAndamento = false;
    this._vencedorFinal = null;
  }

  public get jogador(): Personagem {
    return this._jogador;
  }

  public get fantasmaOponente(): Personagem {
    return this._fantasmaOponente;
  }

  public override iniciarBatalha(): void {
    if (!this._jogador.estaVivo() || !this._fantasmaOponente.estaVivo()) {
      throw new JogadorDerrotadoError(
        'Jogador e Fantasma precisam estar vivos para iniciar a Arena de Fantasmas.',
      );
    }

    this.reiniciarEstado();
    this._vencedorFinal = null;
    this._emAndamento = true;
    this.definirMotorTicks(
      new MotorBatalhaTicks(
        this._jogador,
        this._itensJogador,
        this._fantasmaOponente,
        this._itensFantasma,
        this._opcoesTicks,
      ),
    );
    this.registrarLog(
      `Arena de Fantasmas iniciada: ${this._jogador.nome} vs ${this._fantasmaOponente.nome}.`,
    );
  }

  public override avancarTick(deltaSegundos = 0.1): ResultadoTick | null {
    if (!this._emAndamento || !this.motorTicks) {
      throw new BatalhaInvalidaError('A Arena de Fantasmas ainda não foi iniciada.');
    }
    const res = super.avancarTick(deltaSegundos);
    if (res?.encerrada) {
      this._vencedorFinal = res.vencedor;
      this.finalizarConfronto();
    }
    return res;
  }

  public override executarTurno(): void {
    if (!this._emAndamento) {
      throw new BatalhaInvalidaError('A Arena de Fantasmas ainda não foi iniciada.');
    }
    if (this.turnoAtual >= this.limiteTurnos || this.verificarVencedor() !== null) {
      this.finalizarConfronto();
      return;
    }

    this.avancarTurno();
    const res = this.avancarTick(1.0);
    if (!res?.encerrada && this.turnoAtual >= this.limiteTurnos) {
      this._vencedorFinal = this.motorTicks?.verificarVencedor() ?? null;
      this.finalizarConfronto();
    }
  }

  public override verificarVencedor(): Personagem | null {
    if (this._vencedorFinal) return this._vencedorFinal;
    if (this._jogador.estaVivo() && !this._fantasmaOponente.estaVivo()) {
      return this._jogador;
    }
    if (!this._jogador.estaVivo() && this._fantasmaOponente.estaVivo()) {
      return this._fantasmaOponente;
    }
    return null;
  }

  private finalizarConfronto(): void {
    const vencedor = this.verificarVencedor();
    if (vencedor?.id === this._jogador.id) {
      const ouroGanho = this._sistemaOuro.concederRecompensaVitoria(this._jogador);
      ModoArenaFantasmas.salvarFantasmaLocal(this._jogador.toSnapshot());
      this.registrarLog(
        `Vitória na Arena de Fantasmas! +${ouroGanho}g e build salva como Fantasma.`,
      );
    } else if (vencedor) {
      this.registrarLog(`Derrota para o Fantasma ${this._fantasmaOponente.nome}.`);
    } else {
      this.registrarLog('Confronto encerrado por limite de turnos.');
    }
    this._emAndamento = false;
  }

  /** Retorna o pool de 6 Fantasmas pré-prontos (1 por classe). */
  public static obterFantasmasPreProntos(): readonly SnapshotPersonagem[] {
    return FANTASMAS_PRE_PRONTOS;
  }

  /** Sorteia um Fantasma salvo localmente ou do pool pré-pronto caso não haja salvos. */
  public static sortearFantasmaOponente(): SnapshotPersonagem {
    const locais = ModoArenaFantasmas.listarFantasmasLocais();
    const pool = locais.length > 0 ? locais : FANTASMAS_PRE_PRONTOS;
    return pool[Math.floor(Math.random() * pool.length)];
  }

  public static salvarFantasmaLocal(snapshot: SnapshotPersonagem): void {
    if (typeof localStorage === 'undefined') return;
    try {
      const listaAtual = ModoArenaFantasmas.listarFantasmasLocais();
      listaAtual.push(snapshot);
      localStorage.setItem(CHAVE_FANTASMAS_STORAGE, JSON.stringify(listaAtual.slice(-20)));
    } catch {
      // Protege modo privado / cota excedida
    }
  }

  public static listarFantasmasLocais(): SnapshotPersonagem[] {
    if (typeof localStorage === 'undefined') return [];
    try {
      const bruto = localStorage.getItem(CHAVE_FANTASMAS_STORAGE);
      if (!bruto) return [];
      const dados = JSON.parse(bruto) as SnapshotPersonagem[];
      return Array.isArray(dados) ? dados : [];
    } catch {
      return [];
    }
  }

  public static exportarCodigoFantasma(snapshot: SnapshotPersonagem): string {
    const json = JSON.stringify(snapshot);
    return typeof btoa !== 'undefined' ? btoa(unescape(encodeURIComponent(json))) : json;
  }

  public static importarCodigoFantasma(codigo: string): SnapshotPersonagem {
    const limpo = codigo.trim();
    if (!limpo) {
      throw new FantasmaInvalidoError('O código do Fantasma não pode ser vazio.');
    }

    let parsed: unknown;
    try {
      const json =
        typeof atob !== 'undefined' ? decodeURIComponent(escape(atob(limpo))) : limpo;
      parsed = JSON.parse(json);
    } catch {
      try {
        parsed = JSON.parse(limpo);
      } catch {
        throw new FantasmaInvalidoError(
          'Não foi possível decodificar o código Base64 do Fantasma.',
        );
      }
    }

    if (
      typeof parsed !== 'object' ||
      parsed === null ||
      typeof (parsed as SnapshotPersonagem).nome !== 'string' ||
      typeof (parsed as SnapshotPersonagem).classe !== 'string' ||
      typeof (parsed as SnapshotPersonagem).vidaMaxima !== 'number' ||
      (parsed as SnapshotPersonagem).vidaMaxima <= 0
    ) {
      throw new FantasmaInvalidoError(
        'O snapshot do Fantasma não contém nome, classe ou vidaMaxima válidos.',
      );
    }

    return parsed as SnapshotPersonagem;
  }
}
