import {
  CavaleiroSombrio,
  ClasseItem,
  DragaoDaArena,
  EncantamentoItem,
  GoblinSaqueador,
  InimigoPvE,
  Item,
  Personagem,
  Raridade,
  SkillPassiva,
  SlimeErrante,
} from '../models/index.js';
import { CatalogoItens } from './CatalogoItens.js';
import { CatalogoSkills } from './CatalogoSkills.js';
import { PeriodoCombate } from './MotorBatalhaTicks.js';
import { Tabuleiro } from './Tabuleiro.js';

export type CategoriaEncontro = 'LOJISTA' | 'EVENTO' | 'COMBATE';

export interface ContextoEncontro {
  readonly personagem: Personagem;
  readonly classeItem: Exclude<ClasseItem, 'Neutro'>;
  readonly tabuleiro: Tabuleiro;
  readonly catalogoItens: CatalogoItens;
  readonly periodo: PeriodoCombate;
  readonly modoSobrevivencia?: boolean;
}

export interface ResultadoExecucaoEvento {
  readonly mensagem: string;
  readonly deltaOuro: number;
  readonly skillRecebida?: SkillPassiva;
  readonly itemRecebido?: Item;
  readonly iniciarCombateExtra?: InimigoPvE;
}

export interface OpcaoDeEvento {
  readonly id: string;
  readonly titulo: string;
  readonly descricao: string;
  readonly secreta?: boolean;
  readonly custoOuro?: number;
  executar(ctx: ContextoEncontro): ResultadoExecucaoEvento;
}

/**
 * Classe base abstrata para qualquer carta de encontro escolhida a cada Hora
 * (Polimorfismo: `Encontro` -> `EncontroLojista`, `EncontroEvento`, `EncontroCombate`).
 */
export abstract class Encontro {
  private readonly _id: string;
  private readonly _titulo: string;
  private readonly _subtitulo: string;
  private readonly _descricao: string;
  private readonly _icone: string;
  private readonly _categoria: CategoriaEncontro;

  protected constructor(
    id: string,
    titulo: string,
    subtitulo: string,
    descricao: string,
    icone: string,
    categoria: CategoriaEncontro,
  ) {
    this._id = id;
    this._titulo = titulo;
    this._subtitulo = subtitulo;
    this._descricao = descricao;
    this._icone = icone;
    this._categoria = categoria;
  }

  public get id(): string {
    return this._id;
  }

  public get titulo(): string {
    return this._titulo;
  }

  public get subtitulo(): string {
    return this._subtitulo;
  }

  public get descricao(): string {
    return this._descricao;
  }

  public get icone(): string {
    return this._icone;
  }

  public get categoria(): CategoriaEncontro {
    return this._categoria;
  }

  public abstract obterEtiquetaRodape(): string;
}

export interface OfertaItemLojista {
  readonly item: Item;
  readonly precoFinal: number;
}

/**
 * Subclasse de Encontro para Mercadores/Lojistas:
 * - Mercador de Classe
 * - Mercador Especializado (Armas / Poções / Amigos / Escudos, paga +1g na venda dessa tag)
 * - Mercador de Liquidação (30%-50% desconto, reroll caro/desativado)
 * - Grão-Mestre das Skills (vende ou promove Skills Passivas)
 */
export class EncontroLojista extends Encontro {
  private readonly _nomeLojista: string;
  private readonly _custoReroll: number;
  private readonly _permiteReroll: boolean;
  private readonly _fatorPreco: number;
  private readonly _tagEspecializada?: string;
  private readonly _vendeSkills: boolean;

  constructor(opcoes: {
    id: string;
    titulo: string;
    nomeLojista: string;
    subtitulo: string;
    descricao: string;
    icone: string;
    custoReroll?: number;
    permiteReroll?: boolean;
    fatorPreco?: number;
    tagEspecializada?: string;
    vendeSkills?: boolean;
  }) {
    super(
      opcoes.id,
      opcoes.titulo,
      opcoes.subtitulo,
      opcoes.descricao,
      opcoes.icone,
      'LOJISTA',
    );
    this._nomeLojista = opcoes.nomeLojista;
    this._custoReroll = opcoes.custoReroll ?? 2;
    this._permiteReroll = opcoes.permiteReroll ?? true;
    this._fatorPreco = opcoes.fatorPreco ?? 1;
    this._tagEspecializada = opcoes.tagEspecializada;
    this._vendeSkills = opcoes.vendeSkills ?? false;
  }

  public get nomeLojista(): string {
    return this._nomeLojista;
  }

  public get custoReroll(): number {
    return this._custoReroll;
  }

  public get permiteReroll(): boolean {
    return this._permiteReroll;
  }

  public get tagEspecializada(): string | undefined {
    return this._tagEspecializada;
  }

  public get vendeSkills(): boolean {
    return this._vendeSkills;
  }

  public override obterEtiquetaRodape(): string {
    if (this._vendeSkills) return 'Skills Passivas • Upgrade';
    if (this._fatorPreco < 1) {
      return `Liquidação (-${Math.round((1 - this._fatorPreco) * 100)}%)`;
    }
    if (this._tagEspecializada) {
      return `Compra ${this._tagEspecializada} por +1g`;
    }
    return `Reroll: ${this._custoReroll}g`;
  }

  /** Gera 3 ofertas de itens com preços ajustados (ex.: desconto de Liquidação). */
  public gerarOfertasItens(
    catalogo: CatalogoItens,
    classeJogador: Exclude<ClasseItem, 'Neutro'>,
  ): OfertaItemLojista[] {
    let elegiveis = catalogo.itens.filter(
      (i) => i.classe === 'Neutro' || i.classe === classeJogador,
    );

    if (this._tagEspecializada) {
      const filtradosTag = elegiveis.filter((i) => i.possuiTag(this._tagEspecializada!));
      if (filtradosTag.length >= 3) {
        elegiveis = filtradosTag;
      }
    }

    const copia = [...elegiveis];
    for (let i = copia.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [copia[i], copia[j]] = [copia[j], copia[i]];
    }

    return copia.slice(0, 3).map((itemOrig) => {
      const item = itemOrig.clonar();
      const precoFinal = Math.max(1, Math.floor(item.custoOuro * this._fatorPreco));
      return { item, precoFinal };
    });
  }

  /** Gera 3 Skills Passivas inéditas para o Grão-Mestre das Skills. */
  public gerarOfertasSkills(jaPossuidasIds: readonly string[]): SkillPassiva[] {
    return CatalogoSkills.sortearSkills(3, jaPossuidasIds);
  }
}

/**
 * Subclasse de Encontro para Eventos interativos com escolhas estratégicas
 * (Ferreiro Estelar, Passagem da Montanha, Ruínas da Selva, Criatura Misteriosa,
 * Taverna da Arena e Festival / Fonte dos Desejos).
 */
export class EncontroEvento extends Encontro {
  private readonly _construtorOpcoes: (ctx: ContextoEncontro) => OpcaoDeEvento[];

  constructor(opcoes: {
    id: string;
    titulo: string;
    subtitulo: string;
    descricao: string;
    icone: string;
    construirOpcoes: (ctx: ContextoEncontro) => OpcaoDeEvento[];
  }) {
    super(
      opcoes.id,
      opcoes.titulo,
      opcoes.subtitulo,
      opcoes.descricao,
      opcoes.icone,
      'EVENTO',
    );
    this._construtorOpcoes = opcoes.construirOpcoes;
  }

  public obterOpcoes(ctx: ContextoEncontro): OpcaoDeEvento[] {
    return this._construtorOpcoes(ctx);
  }

  public override obterEtiquetaRodape(): string {
    return 'Evento Especial';
  }
}

/**
 * Subclasse de Encontro para Combates PvE (Hora 3) ou Batalhas contra Fantasmas (Hora 6).
 */
export class EncontroCombate extends Encontro {
  private readonly _raridadeRecompensa: Raridade;
  private readonly _recompensaOuro: number;
  private readonly _concedeSkill: boolean;
  private readonly _criarInimigo?: () => InimigoPvE;
  private readonly _ehFantasmaPvP: boolean;

  constructor(opcoes: {
    id: string;
    titulo: string;
    subtitulo: string;
    descricao: string;
    icone: string;
    raridadeRecompensa: Raridade;
    recompensaOuro: number;
    concedeSkill?: boolean;
    ehFantasmaPvP?: boolean;
    criarInimigo?: () => InimigoPvE;
  }) {
    super(
      opcoes.id,
      opcoes.titulo,
      opcoes.subtitulo,
      opcoes.descricao,
      opcoes.icone,
      'COMBATE',
    );
    this._raridadeRecompensa = opcoes.raridadeRecompensa;
    this._recompensaOuro = opcoes.recompensaOuro;
    this._concedeSkill = opcoes.concedeSkill ?? false;
    this._ehFantasmaPvP = opcoes.ehFantasmaPvP ?? false;
    this._criarInimigo = opcoes.criarInimigo;
  }

  public get raridadeRecompensa(): Raridade {
    return this._raridadeRecompensa;
  }

  public get recompensaOuro(): number {
    return this._recompensaOuro;
  }

  public get concedeSkill(): boolean {
    return this._concedeSkill;
  }

  public get ehFantasmaPvP(): boolean {
    return this._ehFantasmaPvP;
  }

  public instanciarInimigoPvE(): InimigoPvE | null {
    return this._criarInimigo ? this._criarInimigo() : null;
  }

  public override obterEtiquetaRodape(): string {
    const extraSkill = this._concedeSkill ? ' + 1 Skill' : '';
    return `Recompensa: +${this._recompensaOuro}g${extraSkill}`;
  }
}

// ---------------------------------------------------------------------------
// Catálogo dos 10 Encontros Obrigatórios + Encontros de Combate PvE/PvP
// ---------------------------------------------------------------------------

export class GeradorDeEncontros {
  /** 1. Mercador de Classe */
  public static criarMercadorDeClasse(): EncontroLojista {
    return new EncontroLojista({
      id: 'enc_01_mercador_classe',
      titulo: 'Mercador de Classe',
      nomeLojista: ' Cassian',
      subtitulo: 'Itens da sua Classe + Neutros',
      descricao:
        'Vende 3 itens compatíveis com sua classe. Comprar cópia faz upgrade automático!',
      icone: '🏪',
      custoReroll: 2,
    });
  }

  /** 2. Mercador Especializado (Armas / Consumíveis / Amigos / Escudos) */
  public static criarMercadorEspecializado(
    especialidade: 'Arma' | 'Consumivel' | 'Amigo' | 'Escudo' = 'Arma',
  ): EncontroLojista {
    const mapaNomes: Record<'Arma' | 'Consumivel' | 'Amigo' | 'Escudo', [string, string, string]> = {
      Arma: ['Krag, o Armeiro', 'Armas Especializadas', '🗡'],
      Consumivel: ['Vespera, a Boticária', 'Poções & Consumíveis', '🧪'],
      Amigo: ['Talia, Domadora', 'Amigos & Criaturas', '🦊'],
      Escudo: ['Borin, Escudeiro', 'Escudos & Proteção', '🛡'],
    };
    const [lojista, sub, icone] = mapaNomes[especialidade];
    return new EncontroLojista({
      id: `enc_02_especializado_${especialidade.toLowerCase()}`,
      titulo: lojista,
      nomeLojista: lojista,
      subtitulo: sub,
      descricao: `Estoque focado em ${especialidade}. Paga +1g extra ao vender itens com tag ${especialidade}!`,
      icone,
      custoReroll: 2,
      tagEspecializada: especialidade,
    });
  }

  /** 3. Mercador de Liquidação */
  public static criarMercadorLiquidacao(): EncontroLojista {
    return new EncontroLojista({
      id: 'enc_03_liquidacao',
      titulo: 'Bazar de Liquidação',
      nomeLojista: 'Zed, oLiquidante',
      subtitulo: 'Tudo com 40% de Desconto',
      descricao: 'Todos os itens custam 40% menos Ouro, mas o reroll está desativado.',
      icone: '🏷',
      permiteReroll: false,
      fatorPreco: 0.6,
    });
  }

  /** 4. Ferreiro Estelar (Upgrade gratuito Bronze/Prata) */
  public static criarFerreiroEstelar(): EncontroEvento {
    return new EncontroEvento({
      id: 'enc_04_ferreiro_estelar',
      titulo: 'Ferreiro Estelar',
      subtitulo: 'Forja & Upgrade de Tier',
      descricao: 'Promove gratuitamente 1 item Bronze ou Prata seu para o próximo Tier!',
      icone: '🔨',
      construirOpcoes: (ctx) => {
        const promoviveis = ctx.tabuleiro.listarItensPromoviveis().slice(0, 3);
        const opcoes: OpcaoDeEvento[] = promoviveis.map((item) => ({
          id: `up_${item.id}`,
          titulo: `Aprimorar ${item.nomeBase}`,
          descricao: `Promove de ${item.raridade} para o próximo Tier gratuitamente.`,
          executar: () => {
            item.promoverRaridade();
            return {
              mensagem: `🔨 ${item.nomeBase} foi promovido para ${item.raridade}!`,
              deltaOuro: 0,
            };
          },
        }));

        opcoes.push({
          id: 'ferreiro_sucata',
          titulo: 'Vender Sucata Estelar',
          descricao: 'Receba +3g imediatamente caso prefira economizar.',
          executar: ({ personagem }) => {
            personagem.ganharOuro(3);
            return {
              mensagem: 'Você vendeu lingotes antigos ao Ferreiro (+3g).',
              deltaOuro: 3,
            };
          },
        });

        return opcoes;
      },
    });
  }

  /** 5. Grão-Mestre das Skills */
  public static criarGraoMestreSkills(): EncontroLojista {
    return new EncontroLojista({
      id: 'enc_05_grao_mestre_skills',
      titulo: 'Grão-Mestre das Skills',
      nomeLojista: 'Mestre Aurelius',
      subtitulo: 'Medalhões Passivos & Upgrade',
      descricao:
        'Adquira novas Skills Passivas redondas ou aprimore a raridade de uma Skill que já possui.',
      icone: '🏵',
      custoReroll: 3,
      vendeSkills: true,
    });
  }

  /** 6. Passagem da Montanha (Risco / Recompensa) */
  public static criarPassagemDaMontanha(): EncontroEvento {
    return new EncontroEvento({
      id: 'enc_06_passagem_montanha',
      titulo: 'Passagem da Montanha',
      subtitulo: 'Risco vs. Recompensa',
      descricao: 'Escolha um pedágio seguro de Ouro ou enfrente uma emboscada PvE valendo Skill!',
      icone: '⛰',
      construirOpcoes: () => [
        {
          id: 'montanha_segura',
          titulo: 'Rota Segura da Caravana',
          descricao: 'Ganha +4g garantidos sem risco de combate.',
          executar: ({ personagem }) => {
            personagem.ganharOuro(4);
            return {
              mensagem: 'Caravana escoltada com sucesso (+4g)!',
              deltaOuro: 4,
            };
          },
        },
        {
          id: 'montanha_emboscada',
          titulo: 'Enfrentar Guardião da Montanha (PvE Extra)',
          descricao: 'Luta imediata! Vitória concede +6g, +10 Vida Máxima e 1 Skill Passiva!',
          executar: ({ personagem }) => {
            personagem.ganharVidaMaximaPermanente(10);
            return {
              mensagem: 'Emboscada iniciada contra o Cavaleiro Sombrio!',
              deltaOuro: 0,
              iniciarCombateExtra: new CavaleiroSombrio(`pve-montanha-${Date.now()}`),
            };
          },
        },
      ],
    });
  }

  /** 7. Ruínas da Selva */
  public static criarRuinasDaSelva(): EncontroEvento {
    return new EncontroEvento({
      id: 'enc_07_ruinas_selva',
      titulo: 'Ruínas da Selva',
      subtitulo: 'Exploração & Relíquias',
      descricao: 'Saqueie tesouros antigos, busque uma relíquia ou use o conhecimento da sua classe.',
      icone: '🏛',
      construirOpcoes: (ctx) => [
        {
          id: 'ruinas_tesouro',
          titulo: 'Saquear Cofre Musgoso',
          descricao: 'Ganha +3g e 1 item consumível neutro gratuito.',
          executar: ({ personagem, catalogoItens, tabuleiro }) => {
            personagem.ganharOuro(3);
            const consumivel =
              catalogoItens.itens.find((i) => i.possuiTag('Consumivel')) ??
              catalogoItens.sortearItens(1)[0];
            if (consumivel) {
              try {
                tabuleiro.adquirirItem(consumivel, true);
              } catch {
                // ignora caso mochila cheia
              }
            }
            return {
              mensagem: `Cofre saqueado: +3g${consumivel ? ` e ${consumivel.nome}` : ''}!`,
              deltaOuro: 3,
              itemRecebido: consumivel,
            };
          },
        },
        {
          id: 'ruinas_reliquia',
          titulo: 'Buscar Relíquia Arcana',
          descricao: 'Recebe gratuitamente 1 item da sua classe ou Relíquia.',
          executar: ({ catalogoItens, classeItem, tabuleiro }) => {
            const sorteado = catalogoItens.sortearItens(1, classeItem)[0];
            if (sorteado) {
              tabuleiro.adquirirItem(sorteado, true);
            }
            return {
              mensagem: sorteado
                ? `Você encontrou "${sorteado.nome}" nas ruínas!`
                : 'As ruínas estavam vazias.',
              deltaOuro: 0,
              itemRecebido: sorteado,
            };
          },
        },
        {
          id: 'ruinas_classe',
          titulo: `Ritual de ${ctx.personagem.classe}`,
          descricao: 'Opção exclusiva da sua classe: fortalece seus atributos permanentes e renda.',
          executar: ({ personagem }) => {
            personagem.ganharAtaquePermanente(3);
            personagem.ganharVidaMaximaPermanente(15);
            personagem.aumentarRendaDiaria(1);
            return {
              mensagem: `Ritual concluído: +3 Ataque, +15 Vida Máx e +1g de Renda Diária!`,
              deltaOuro: 0,
            };
          },
        },
      ],
    });
  }

  /** 8. Criatura Misteriosa da Floresta (opção secreta se tiver item com tag `Amigo`) */
  public static criarCriaturaMisteriosa(): EncontroEvento {
    return new EncontroEvento({
      id: 'enc_08_criatura_misteriosa',
      titulo: 'Criatura Misteriosa da Floresta',
      subtitulo: 'Encontro Silvestre',
      descricao:
        'Uma criatura observa sua mochila. Ter um item com tag "Amigo" revela um vínculo secreto!',
      icone: '🦌',
      construirOpcoes: (ctx) => {
        const opcoes: OpcaoDeEvento[] = [
          {
            id: 'criatura_fruta',
            titulo: 'Colher Frutas Luminosas',
            descricao: 'Receba +3g e +12 de Vida Máxima permanente.',
            executar: ({ personagem }) => {
              personagem.ganharOuro(3);
              personagem.ganharVidaMaximaPermanente(12);
              return {
                mensagem: 'Frutas colhidas: +3g e +12 de Vida Máxima!',
                deltaOuro: 3,
              };
            },
          },
        ];

        if (ctx.tabuleiro.possuiAlgumItemComTag('Amigo')) {
          opcoes.push({
            id: 'criatura_secreta_amigo',
            titulo: '✨ [SECRETO: Tag Amigo] Comunhão da Matilha',
            descricao: 'Seu Amigo acalma a criatura! Ganhe 1 Skill Passiva gratuita!',
            secreta: true,
            executar: ({ personagem, tabuleiro }) => {
              const jaTem = tabuleiro.skills.map((s) => s.id);
              const novaSkill =
                CatalogoSkills.sortearSkills(1, jaTem)[0] ?? CatalogoSkills.listarTodas()[0];
              tabuleiro.adicionarOuPromoverSkill(novaSkill, personagem);
              return {
                mensagem: `✨ Vínculo Secreto! Você recebeu a Skill "${novaSkill.nome}"!`,
                deltaOuro: 0,
                skillRecebida: novaSkill,
              };
            },
          });
        }

        return opcoes;
      },
    });
  }

  /** 9. Taverna / Banquete da Arena */
  public static criarTavernaDaArena(): EncontroEvento {
    return new EncontroEvento({
      id: 'enc_09_taverna',
      titulo: 'Taverna & Banquete da Arena',
      subtitulo: 'Buffs até o fim do Dia',
      descricao: 'Saboreie um banquete para ganhar bônus até a virada do Dia ou recuperar Vida.',
      icone: '🍺',
      construirOpcoes: () => [
        {
          id: 'taverna_ataque',
          titulo: 'Hidromel da Fúria',
          descricao: '+20% de Ataque até o final do Dia atual.',
          executar: ({ personagem }) => {
            personagem.aplicarBuffDoDia({ ataquePct: 0.2 });
            return {
              mensagem: '🍺 Hidromel da Fúria ativo: +20% Ataque até o fim do Dia!',
              deltaOuro: 0,
            };
          },
        },
        {
          id: 'taverna_escudo',
          titulo: 'Assado do Baluarte',
          descricao: '+25% de Escudo gerado e restaura 35% da Vida Máxima.',
          executar: ({ personagem }) => {
            personagem.aplicarBuffDoDia({ escudoPct: 0.25 });
            const curado = personagem.curar(Math.round(personagem.vidaMaxima * 0.35));
            return {
              mensagem: `🍖 Assado do Baluarte: +25% Escudo hoje e +${curado} de Vida recuperada!`,
              deltaOuro: 0,
            };
          },
        },
        {
          id: 'taverna_haste',
          titulo: 'Café Expresso Arcano',
          descricao: '+15 de Aceleração (Haste) até o final do Dia atual.',
          executar: ({ personagem }) => {
            personagem.aplicarBuffDoDia({ aceleracao: 15 });
            return {
              mensagem: '⚡ Café Arcano ativo: +15 Aceleração até o fim do Dia!',
              deltaOuro: 0,
            };
          },
        },
      ],
    });
  }

  /** 10. Festival de Rua / Fonte dos Desejos */
  public static criarFestivalFonteDesejos(): EncontroEvento {
    return new EncontroEvento({
      id: 'enc_10_festival_desejos',
      titulo: 'Festival & Fonte dos Desejos',
      subtitulo: 'Encantamentos & Renda',
      descricao:
        'Invista Ouro na Fonte para receber um item raro encantado (Ardente, Tóxico ou Veloz) ou aumente sua renda!',
      icone: '⛲',
      construirOpcoes: () => [
        {
          id: 'fonte_encantada',
          titulo: 'Lançar 3g na Fonte dos Desejos (Custo: 3g)',
          descricao: 'Recebe 1 item Prata encantado com Ardente, Tóxico ou Veloz!',
          custoOuro: 3,
          executar: ({ personagem, catalogoItens, classeItem, tabuleiro }) => {
            personagem.gastarOuro(3);
            const base = catalogoItens.sortearItens(1, classeItem)[0];
            if (!base) {
              return { mensagem: 'A fonte brilhou, mas nada emergiu.', deltaOuro: -3 };
            }
            const itemEncantado = base.clonar();
            itemEncantado.promoverRaridade();
            const encantamentos: EncantamentoItem[] = ['Ardente', 'Toxico', 'Veloz'];
            const escolhido =
              encantamentos[Math.floor(Math.random() * encantamentos.length)];
            itemEncantado.aplicarEncantamento(escolhido);
            tabuleiro.adquirirItem(itemEncantado, true);
            return {
              mensagem: `⛲ Desejo atendido! Recebeu "${itemEncantado.nome}" (${itemEncantado.raridade})!`,
              deltaOuro: -3,
              itemRecebido: itemEncantado,
            };
          },
        },
        {
          id: 'festival_patrocinio',
          titulo: 'Tocar no Palco do Festival (Grátis)',
          descricao: 'Ganha +2g agora e aumenta sua Renda Diária permanente em +1g/dia.',
          executar: ({ personagem }) => {
            personagem.ganharOuro(2);
            personagem.aumentarRendaDiaria(1);
            return {
              mensagem: '🎶 Sucesso no Festival! +2g e Renda Diária aumentada em +1g/dia!',
              deltaOuro: 2,
            };
          },
        },
      ],
    });
  }

  /** Lista completa dos 10 encontros de preparação para testes e rotação. */
  public static listarOsDezEncontrosBase(): Encontro[] {
    return [
      GeradorDeEncontros.criarMercadorDeClasse(),
      GeradorDeEncontros.criarMercadorEspecializado('Arma'),
      GeradorDeEncontros.criarMercadorLiquidacao(),
      GeradorDeEncontros.criarFerreiroEstelar(),
      GeradorDeEncontros.criarGraoMestreSkills(),
      GeradorDeEncontros.criarPassagemDaMontanha(),
      GeradorDeEncontros.criarRuinasDaSelva(),
      GeradorDeEncontros.criarCriaturaMisteriosa(),
      GeradorDeEncontros.criarTavernaDaArena(),
      GeradorDeEncontros.criarFestivalFonteDesejos(),
    ];
  }

  /**
   * Gera as 3 cartas clicáveis da Hora atual:
   * - Hora 3: 3 Monstros PvE (Bronze / Prata / Ouro + Skill)
   * - Hora 6: Confronto Noturno contra Fantasma / Chefe
   * - Horas 1, 2 (Dia) e 4, 5 (Noite): 1 Lojista + 1 Evento Especial + 1 Lojista/Buff
   */
  public static gerarTresCartasDaHora(hora: number, periodo: PeriodoCombate): Encontro[] {
    if (hora === 3) {
      return [
        new EncontroCombate({
          id: 'pve_facil_slime',
          titulo: 'Slime Errante',
          subtitulo: 'Monstro Bronze (Fácil)',
          descricao: 'Combate seguro de aquecimento para garantir ouro rápido.',
          icone: '🟢',
          raridadeRecompensa: 'Bronze',
          recompensaOuro: 3,
          criarInimigo: () => new SlimeErrante(`pve-slime-${Date.now()}`),
        }),
        new EncontroCombate({
          id: 'pve_medio_goblin',
          titulo: 'Goblin Saqueador',
          subtitulo: 'Monstro Prata (Médio)',
          descricao: 'Saqueador veloz com recompensa intermediária de ouro.',
          icone: '🗡',
          raridadeRecompensa: 'Prata',
          recompensaOuro: 5,
          criarInimigo: () => new GoblinSaqueador(`pve-goblin-${Date.now()}`),
        }),
        new EncontroCombate({
          id: 'pve_dificil_cavaleiro',
          titulo: 'Cavaleiro Sombrio',
          subtitulo: 'Monstro Ouro (Difícil)',
          descricao: 'Desafio pesado com Escudo alto. Vitória concede Ouro alto + 1 Skill!',
          icone: '⚔',
          raridadeRecompensa: 'Ouro',
          recompensaOuro: 7,
          concedeSkill: true,
          criarInimigo: () => new CavaleiroSombrio(`pve-cavaleiro-${Date.now()}`),
        }),
      ];
    }

    if (hora === 6) {
      return [
        new EncontroCombate({
          id: 'pvp_fantasma_noite',
          titulo: 'Fantasma da Arena',
          subtitulo: '🌙 Batalha Principal da Noite (PvP)',
          descricao:
            'Enfrente uma build Fantasma salva na Arena! Vencer rende Ouro e registra seu Fantasma.',
          icone: '👻',
          raridadeRecompensa: 'Ouro',
          recompensaOuro: 6,
          concedeSkill: true,
          ehFantasmaPvP: true,
        }),
        new EncontroCombate({
          id: 'pve_chefe_dragao',
          titulo: 'Dragão da Arena',
          subtitulo: '🐉 Desafio Lendário Opcional',
          descricao: 'Chefe colossal para builds fortes! Concede +10g e 1 Skill Passiva!',
          icone: '🐉',
          raridadeRecompensa: 'Diamante',
          recompensaOuro: 10,
          concedeSkill: true,
          criarInimigo: () => new DragaoDaArena(`pve-dragao-${Date.now()}`),
        }),
        GeradorDeEncontros.criarTavernaDaArena(),
      ];
    }

    // Horas de preparação (1, 2 = Dia | 4, 5 = Noite)
    const tags: Array<'Arma' | 'Consumivel' | 'Amigo' | 'Escudo'> = [
      'Arma',
      'Consumivel',
      'Amigo',
      'Escudo',
    ];
    const tagSorteada = tags[Math.floor(Math.random() * tags.length)];

    const lojistasPool: EncontroLojista[] =
      periodo === 'DIA'
        ? [
            GeradorDeEncontros.criarMercadorDeClasse(),
            GeradorDeEncontros.criarMercadorEspecializado(tagSorteada),
            GeradorDeEncontros.criarMercadorLiquidacao(),
          ]
        : [
            GeradorDeEncontros.criarGraoMestreSkills(),
            GeradorDeEncontros.criarMercadorDeClasse(),
            GeradorDeEncontros.criarMercadorEspecializado(tagSorteada),
          ];

    const eventosPool: EncontroEvento[] =
      periodo === 'DIA'
        ? [
            GeradorDeEncontros.criarTavernaDaArena(),
            GeradorDeEncontros.criarFerreiroEstelar(),
            GeradorDeEncontros.criarCriaturaMisteriosa(),
          ]
        : [
            GeradorDeEncontros.criarPassagemDaMontanha(),
            GeradorDeEncontros.criarRuinasDaSelva(),
            GeradorDeEncontros.criarFestivalFonteDesejos(),
          ];

    const lojista1 = lojistasPool[0];
    const evento1 = eventosPool[Math.floor(Math.random() * eventosPool.length)];
    const terceiraOpcao =
      Math.random() < 0.5
        ? lojistasPool[1 + Math.floor(Math.random() * (lojistasPool.length - 1))]
        : eventosPool.find((e) => e.id !== evento1.id) ?? eventosPool[0];

    return [lojista1, evento1, terceiraOpcao];
  }
}
