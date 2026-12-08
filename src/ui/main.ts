/**
 * Controlador da interface web (DOM) da Arena de Batalha 2.0 — Edição O Bazar.
 *
 * Responsabilidade: apenas renderizar telas, tema dinâmico Dia/Noite, 3 cartas de encontro,
 * vitrine do lojista com reroll, trilho de medalhões circulares (Skills Passivas),
 * tabuleiro com drag-and-drop fluido, mochila, zona de venda, combate por ticks,
 * tooltips ricos e toasts amigáveis para todas as exceções de domínio.
 */
import {
  Alquimista,
  Arqueiro,
  Barbaro,
  ClasseItem,
  Invocador,
  Item,
  Paladino,
  Personagem,
  Raridade,
  SkillPassiva,
  SnapshotPersonagem,
  Vampiro,
} from '../models/index.js';
import {
  CatalogoItens,
  CatalogoItensJson,
  CatalogoSkills,
  CicloDeDias,
  Encontro,
  EncontroCombate,
  EncontroEvento,
  EncontroLojista,
  EstadoItemTick,
  EventoFlutuanteTick,
  GeradorDeEncontros,
  ItemNoTabuleiro,
  ModoArenaFantasmas,
  ModoDuelo,
  ModoSobrevivencia,
  MotorBatalhaTicks,
  OfertaItemLojista,
  RegistroJogadores,
  SistemaOuro,
  Tabuleiro,
} from '../engine/index.js';

type TipoModo = 'DUELO' | 'SOBREVIVENCIA' | 'FANTASMAS';

type ClasseDisponivel =
  | 'BARBARO'
  | 'PALADINO'
  | 'ARQUEIRO'
  | 'ALQUIMISTA'
  | 'INVOCADOR'
  | 'VAMPIRO';

interface CartaDeModo {
  readonly tipo: TipoModo;
  readonly titulo: string;
  readonly descricao: string;
  readonly etiquetaFluxo: string;
}

interface OpcaoDeClasse {
  readonly valor: ClasseDisponivel;
  readonly rotulo: string;
  readonly resumo: string;
}

interface PersonagemPreDefinido {
  readonly id: string;
  readonly nome: string;
  readonly classe: ClasseDisponivel;
  readonly resumo: string;
}

interface CombateConfigAtual {
  readonly titulo: string;
  readonly raridadeRecompensa: Raridade;
  readonly recompensaOuro: number;
  readonly concedeSkill: boolean;
  readonly ehFantasmaPvP: boolean;
  readonly ehDuelo1v1?: boolean;
  readonly bonusVidaVitoria?: number;
  readonly skillsInimigo: readonly SkillPassiva[];
}

const MODOS_DISPONIVEIS: readonly CartaDeModo[] = [
  {
    tipo: 'DUELO',
    titulo: 'Modo Duelo (1v1)',
    descricao:
      'Cadastre lutadores únicos e coloque dois personagens para se enfrentar no motor automático por ticks.',
    etiquetaFluxo: 'Cadastro 1v1 • Sem loja',
  },
  {
    tipo: 'SOBREVIVENCIA',
    titulo: 'Modo Sobrevivência',
    descricao:
      'Enfrente ondas crescentes mantendo parte da vida entre lutas e registre seu recorde no Ranking.',
    etiquetaFluxo: 'Escolha de Herói • Recorde',
  },
  {
    tipo: 'FANTASMAS',
    titulo: 'Arena de Fantasmas',
    descricao:
      'Ciclo completo Dia/Noite com 10 encontros, lojas, 20 Skills Passivas e PvP assíncrono em Base64.',
    etiquetaFluxo: 'Modo O Bazar Completo',
  },
];

const CLASSES_DISPONIVEIS: readonly OpcaoDeClasse[] = [
  { valor: 'BARBARO', rotulo: 'Bárbaro', resumo: 'Fúria: dano escala conforme perde Vida.' },
  { valor: 'PALADINO', rotulo: 'Paladino', resumo: 'Reduz dano recebido e converte Ouro em Escudo/Vida.' },
  { valor: 'ARQUEIRO', rotulo: 'Arqueiro', resumo: 'Alta Aceleração (Haste), Crítico e rajada de disparos.' },
  { valor: 'ALQUIMISTA', rotulo: 'Alquimista', resumo: 'Poções com munição limitada aplicando Veneno e Queimadura.' },
  { valor: 'INVOCADOR', rotulo: 'Invocador', resumo: 'Criaturas com tag Amigo escalando pelo tamanho do grupo.' },
  { valor: 'VAMPIRO', rotulo: 'Vampiro', resumo: 'Roubo de Vida em ataques e bônus durante a Noite.' },
];

const PERSONAGENS_SOBREVIVENCIA: readonly PersonagemPreDefinido[] = [
  { id: 'sobrev-barbaro', nome: 'Kael, o Bárbaro', classe: 'BARBARO', resumo: 'Fúria: mais dano ao perder vida' },
  { id: 'sobrev-paladino', nome: 'Aurelia, a Paladina', classe: 'PALADINO', resumo: 'Escudo reforçado e bônus de Dia' },
  { id: 'sobrev-arqueiro', nome: 'Lyra, a Arqueira', classe: 'ARQUEIRO', resumo: 'Alta Aceleração (Haste) e Crítico' },
  { id: 'sobrev-alquimista', nome: 'Vesper, o Alquimista', classe: 'ALQUIMISTA', resumo: 'Poções de Veneno e Queimadura' },
  { id: 'sobrev-invocador', nome: 'Orion, o Invocador', classe: 'INVOCADOR', resumo: 'Sinergia com itens de tag Amigo' },
  { id: 'sobrev-vampiro', nome: 'Draven, o Vampiro', classe: 'VAMPIRO', resumo: 'Roubo de Vida e bônus Noturno' },
];

const MAPA_CLASSE_ITEM: Readonly<Record<ClasseDisponivel, Exclude<ClasseItem, 'Neutro'>>> = {
  BARBARO: 'Barbaro',
  PALADINO: 'Paladino',
  ARQUEIRO: 'Arqueiro',
  ALQUIMISTA: 'Alquimista',
  INVOCADOR: 'Invocador',
  VAMPIRO: 'Vampiro',
};

const CHAVE_TEMA_STORAGE = 'arena_batalha_tema_v2';
const LARGURA_SLOT_PX = 84;
const GAP_SLOT_PX = 6;
const PASSO_SLOT_PX = LARGURA_SLOT_PX + GAP_SLOT_PX;

const catalogoItens = new CatalogoItens();
const sistemaOuro = new SistemaOuro(4);
const registroDuelo = new RegistroJogadores();
let catalogoCarregado = false;

let temaForcadoEscuro = false;
let modoSelecionado: CartaDeModo | null = null;
let personagemPreSelecionado: PersonagemPreDefinido | null = null;
let classeAtual: ClasseDisponivel | null = null;
let jogadorAtual: Personagem | null = null;
let cicloDeDias: CicloDeDias | null = null;
let tabuleiroAtual: Tabuleiro = new Tabuleiro(10);
let encontrosDaHora: Encontro[] = [];
let lojistaAberto: EncontroLojista | null = null;
let ofertasLojistaAtual: OfertaItemLojista[] = [];
let ofertasSkillsAtual: SkillPassiva[] = [];
let instanciaSobCursor: string | null = null;
let vitoriasSobrevivencia = 0;

// Combate por ticks
let motorTicksAtual: MotorBatalhaTicks | null = null;
let combateConfigAtual: CombateConfigAtual | null = null;
let intervaloTicksId: number | null = null;
let combateEmAndamento = false;
let velocidadeCombate: 1 | 2 = 1;
let elementosItensTabuleiro = new Map<string, HTMLElement>();

// Referências DOM
const containerToasts = document.getElementById('container-toasts') as HTMLDivElement | null;
const tooltipFlutuante = document.getElementById('tooltip-flutuante') as HTMLDivElement | null;
const alertaErro = document.getElementById('alerta-erro') as HTMLDivElement | null;

const telaModos = document.getElementById('tela-modos') as HTMLElement | null;
const telaPersonalizacao = document.getElementById('tela-personalizacao') as HTMLElement | null;
const telaCadastroDuelo = document.getElementById('tela-cadastro-duelo') as HTMLElement | null;
const telaEscolhaPersonagem = document.getElementById('tela-escolha-personagem') as HTMLElement | null;
const telaArena = document.getElementById('tela-arena') as HTMLElement | null;

const gradeModos = document.getElementById('grade-modos') as HTMLDivElement | null;
const btnIniciarModo = document.getElementById('btn-iniciar-modo') as HTMLButtonElement | null;
const btnAlternarTema = document.getElementById('btn-alternar-tema') as HTMLButtonElement | null;

const subtituloPersonalizacao = document.getElementById('subtitulo-personalizacao') as HTMLParagraphElement | null;
const formPersonalizacao = document.getElementById('form-personalizacao') as HTMLFormElement | null;
const inputNome = document.getElementById('nome-personagem') as HTMLInputElement | null;
const selectClasse = document.getElementById('classe-personagem') as HTMLSelectElement | null;
const previewClasseBox = document.getElementById('preview-classe-box') as HTMLDivElement | null;
const btnVoltarPersonalizacao = document.getElementById('btn-voltar-personalizacao') as HTMLButtonElement | null;

// Duelo 1v1
const btnVoltarDuelo = document.getElementById('btn-voltar-duelo') as HTMLButtonElement | null;
const formCadastroDuelo = document.getElementById('form-cadastro-duelo') as HTMLFormElement | null;
const dueloNomeInput = document.getElementById('duelo-nome') as HTMLInputElement | null;
const dueloClasseSelect = document.getElementById('duelo-classe') as HTMLSelectElement | null;
const dueloSelectA = document.getElementById('duelo-select-a') as HTMLSelectElement | null;
const dueloSelectB = document.getElementById('duelo-select-b') as HTMLSelectElement | null;
const btnIniciarDuelo1v1 = document.getElementById('btn-iniciar-duelo-1v1') as HTMLButtonElement | null;
const listaCadastradosDuelo = document.getElementById('lista-cadastrados-duelo') as HTMLDivElement | null;

// Sobrevivência
const recordeSobrevivenciaTopo = document.getElementById('recorde-sobrevivencia-topo') as HTMLParagraphElement | null;
const gradePersonagens = document.getElementById('grade-personagens') as HTMLDivElement | null;
const btnVoltarEscolha = document.getElementById('btn-voltar-escolha') as HTMLButtonElement | null;
const btnConfirmarPersonagem = document.getElementById('btn-confirmar-personagem') as HTMLButtonElement | null;

// HUD Arena
const tituloArena = document.getElementById('titulo-arena') as HTMLHeadingElement | null;
const resumoArena = document.getElementById('resumo-arena') as HTMLParagraphElement | null;
const badgeDia = document.getElementById('badge-dia') as HTMLSpanElement | null;
const badgeRound = document.getElementById('badge-round') as HTMLSpanElement | null;
const badgePrestigio = document.getElementById('badge-prestigio') as HTMLSpanElement | null;
const badgeIncome = document.getElementById('badge-income') as HTMLSpanElement | null;
const btnVelocidade = document.getElementById('btn-velocidade') as HTMLButtonElement | null;
const btnFantasmaIo = document.getElementById('btn-fantasma-io') as HTMLButtonElement | null;
const btnPassarRodada = document.getElementById('btn-passar-rodada') as HTMLButtonElement | null;
const btnTrocarModo = document.getElementById('btn-trocar-modo') as HTMLButtonElement | null;

// Painéis superiores
const painelLojistas = document.getElementById('painel-lojistas') as HTMLDivElement | null;
const instrucaoHora = document.getElementById('instrucao-hora') as HTMLParagraphElement | null;
const gradeLojistas = document.getElementById('grade-lojistas') as HTMLDivElement | null;

const painelLojaAberta = document.getElementById('painel-loja-aberta') as HTMLDivElement | null;
const tituloLojaAberta = document.getElementById('titulo-loja-aberta') as HTMLHeadingElement | null;
const subtituloLojaAberta = document.getElementById('subtitulo-loja-aberta') as HTMLParagraphElement | null;
const btnRerollLoja = document.getElementById('btn-reroll-loja') as HTMLButtonElement | null;
const btnSairLoja = document.getElementById('btn-sair-loja') as HTMLButtonElement | null;
const gradeItens = document.getElementById('grade-itens') as HTMLDivElement | null;

const painelEvento = document.getElementById('painel-evento') as HTMLDivElement | null;
const tituloEvento = document.getElementById('titulo-evento') as HTMLHeadingElement | null;
const descricaoEvento = document.getElementById('descricao-evento') as HTMLParagraphElement | null;
const btnFecharEvento = document.getElementById('btn-fechar-evento') as HTMLButtonElement | null;
const opcoesEventoEl = document.getElementById('opcoes-evento') as HTMLDivElement | null;

const painelCombateTicks = document.getElementById('painel-combate-ticks') as HTMLDivElement | null;
const tituloCombate = document.getElementById('titulo-combate') as HTMLHeadingElement | null;
const subtituloCombate = document.getElementById('subtitulo-combate') as HTMLParagraphElement | null;
const alertaTempestade = document.getElementById('alerta-tempestade') as HTMLSpanElement | null;
const btnIniciarCombate = document.getElementById('btn-iniciar-combate') as HTMLButtonElement | null;
const btnConcluirCombate = document.getElementById('btn-concluir-combate') as HTMLButtonElement | null;
const trilhoSkillsOponente = document.getElementById('trilho-skills-oponente') as HTMLDivElement | null;
const anchorFlutuanteInimigo = document.getElementById('anchor-flutuante-inimigo') as HTMLDivElement | null;
const nomeOponente = document.getElementById('nome-oponente') as HTMLElement | null;
const badgesStatusOponente = document.getElementById('badges-status-oponente') as HTMLDivElement | null;
const statusOponente = document.getElementById('status-oponente') as HTMLElement | null;
const barraVidaOponente = document.getElementById('barra-vida-oponente') as HTMLDivElement | null;
const barraEscudoOponente = document.getElementById('barra-escudo-oponente') as HTMLDivElement | null;
const textoVidaOponente = document.getElementById('texto-vida-oponente') as HTMLSpanElement | null;
const itensOponenteEl = document.getElementById('itens-oponente') as HTMLDivElement | null;
const logCombateTicks = document.getElementById('log-combate-ticks') as HTMLUListElement | null;

const painelBau = document.getElementById('painel-bau') as HTMLDivElement | null;
const btnFecharBau = document.getElementById('btn-fechar-bau') as HTMLButtonElement | null;
const listaItensBau = document.getElementById('lista-itens-bau') as HTMLDivElement | null;

const painelFantasmasIo = document.getElementById('painel-fantasmas-io') as HTMLDivElement | null;
const btnFecharFantasmas = document.getElementById('btn-fechar-fantasmas') as HTMLButtonElement | null;
const textareaFantasma = document.getElementById('textarea-fantasma') as HTMLInputElement | null;
const btnExportarFantasma = document.getElementById('btn-exportar-fantasma') as HTMLButtonElement | null;
const btnImportarFantasma = document.getElementById('btn-importar-fantasma') as HTMLButtonElement | null;

// Metade inferior
const trilhoSkillsJogador = document.getElementById('trilho-skills-jogador') as HTMLDivElement | null;
const infoTabuleiro = document.getElementById('info-tabuleiro') as HTMLParagraphElement | null;
const retanguloArena = document.getElementById('retangulo-arena') as HTMLDivElement | null;
const caixaBau = document.getElementById('caixa-bau') as HTMLButtonElement | null;
const contadorBau = document.getElementById('contador-bau') as HTMLElement | null;
const zonaVenda = document.getElementById('zona-venda') as HTMLDivElement | null;
const anchorFlutuanteJogador = document.getElementById('anchor-flutuante-jogador') as HTMLDivElement | null;
const badgesStatusJogador = document.getElementById('badges-status-jogador') as HTMLDivElement | null;
const barraVidaJogador = document.getElementById('barra-vida-jogador') as HTMLDivElement | null;
const barraEscudoJogador = document.getElementById('barra-escudo-jogador') as HTMLDivElement | null;
const textoVidaJogador = document.getElementById('texto-vida-jogador') as HTMLSpanElement | null;
const siglaHeroiArco = document.getElementById('sigla-heroi-arco') as HTMLSpanElement | null;
const painelGoldHud = document.getElementById('painel-gold-hud') as HTMLDivElement | null;
const incomeGoldBox = document.getElementById('income-gold-box') as HTMLSpanElement | null;
const valorGold = document.getElementById('valor-gold') as HTMLElement | null;

// ===========================================================================
// Utilitários de UX: Toasts, Tooltips, Tema Dinâmico e Números Flutuantes
// ===========================================================================

/** Exibe notificação toast amigável (usado para exceções e eventos importantes). */
function exibirToast(mensagem: string, ehErro = false): void {
  if (containerToasts) {
    const toast = document.createElement('div');
    toast.className = ehErro ? 'toast-msg toast-erro' : 'toast-msg';
    toast.textContent = mensagem;
    containerToasts.appendChild(toast);
    window.setTimeout(() => toast.remove(), 3400);
  }
  if (ehErro && alertaErro) {
    alertaErro.textContent = mensagem;
    alertaErro.hidden = false;
    window.setTimeout(() => {
      alertaErro.hidden = true;
    }, 3600);
  }
}

/** Exibe número flutuante animado (`+4g`, `-5g`, `-32`, `CRIT! -64`, `+18 Escudo`). */
function criarNumeroFlutuante(
  ancora: HTMLElement | null,
  texto: string,
  classeEstilo: string,
): void {
  if (!ancora) return;
  const span = document.createElement('span');
  span.className = `numero-flutuante ${classeEstilo}`;
  span.textContent = texto;
  span.style.right = `${10 + Math.floor(Math.random() * 44)}px`;
  ancora.appendChild(span);
  window.setTimeout(() => span.remove(), 960);
}

/** Exibe feedback flutuante de variação de ouro sobre o HUD de Ouro. */
function animarDeltaOuro(delta: number): void {
  if (delta === 0) return;
  const texto = delta > 0 ? `+${delta}g` : `${delta}g`;
  criarNumeroFlutuante(painelGoldHud, texto, delta > 0 ? 'flut-ouro-pos' : 'flut-ouro-neg');
}

/** Vincula tooltip rico instantâneo a qualquer elemento (cartas, medalhões, encontros). */
function vincularTooltip(el: HTMLElement, titulo: string, corpo: string): void {
  el.addEventListener('pointerenter', (ev) => {
    if (!tooltipFlutuante) return;
    tooltipFlutuante.innerHTML = '';
    const strong = document.createElement('strong');
    strong.textContent = titulo;
    const p = document.createElement('div');
    p.textContent = corpo;
    tooltipFlutuante.append(strong, p);
    tooltipFlutuante.hidden = false;
    posicionarTooltip(ev.clientX, ev.clientY);
  });
  el.addEventListener('pointermove', (ev) => {
    if (tooltipFlutuante && !tooltipFlutuante.hidden) {
      posicionarTooltip(ev.clientX, ev.clientY);
    }
  });
  el.addEventListener('pointerleave', () => {
    if (tooltipFlutuante) tooltipFlutuante.hidden = true;
  });
}

function posicionarTooltip(x: number, y: number): void {
  if (!tooltipFlutuante) return;
  const margem = 14;
  const maxX = window.innerWidth - tooltipFlutuante.offsetWidth - margem;
  const maxY = window.innerHeight - tooltipFlutuante.offsetHeight - margem;
  tooltipFlutuante.style.left = `${Math.max(margem, Math.min(x + 14, maxX))}px`;
  tooltipFlutuante.style.top = `${Math.max(margem, Math.min(y + 14, maxY))}px`;
}

/** Aplica a atmosfera dinâmica Dia/Noite respeitando a preferência manual de tema escuro. */
function sincronizarAtmosferaDiaNoite(): void {
  const periodo = cicloDeDias ? cicloDeDias.obterPeriodo() : 'DIA';
  document.body.classList.toggle('periodo-dia', !temaForcadoEscuro && periodo === 'DIA');
  document.body.classList.toggle('periodo-noite', !temaForcadoEscuro && periodo === 'NOITE');
  document.body.classList.toggle('tema-escuro', temaForcadoEscuro);
  if (btnAlternarTema) {
    btnAlternarTema.textContent = temaForcadoEscuro
      ? 'Tema: Escuro Fixo'
      : 'Tema: Automático (Dia/Noite)';
  }
}

function inicializarTema(): void {
  try {
    temaForcadoEscuro = localStorage.getItem(CHAVE_TEMA_STORAGE) === 'escuro';
  } catch {
    temaForcadoEscuro = false;
  }
  sincronizarAtmosferaDiaNoite();
}

function mostrarTela(ativa: HTMLElement | null): void {
  const telas = [
    telaModos,
    telaPersonalizacao,
    telaCadastroDuelo,
    telaEscolhaPersonagem,
    telaArena,
  ];
  for (const tela of telas) {
    if (tela) tela.hidden = tela !== ativa;
  }
  document.body.classList.toggle('modo-batalha-ativo', ativa === telaArena);
}

function mostrarPainelSuperior(ativo: HTMLElement | null): void {
  const paineis = [
    painelLojistas,
    painelLojaAberta,
    painelEvento,
    painelCombateTicks,
    painelBau,
    painelFantasmasIo,
  ];
  for (const painel of paineis) {
    if (painel) painel.hidden = painel !== ativo;
  }
}

function pararLoopTicks(): void {
  if (intervaloTicksId !== null) {
    window.clearInterval(intervaloTicksId);
    intervaloTicksId = null;
  }
  combateEmAndamento = false;
}

function criarPersonagem(classe: ClasseDisponivel, id: string, nome: string): Personagem {
  switch (classe) {
    case 'BARBARO':
      return new Barbaro(id, nome);
    case 'PALADINO':
      return new Paladino(id, nome);
    case 'ARQUEIRO':
      return new Arqueiro(id, nome);
    case 'ALQUIMISTA':
      return new Alquimista(id, nome);
    case 'INVOCADOR':
      return new Invocador(id, nome);
    case 'VAMPIRO':
      return new Vampiro(id, nome);
  }
}

function classeTextoParaEnum(classeTexto: string): ClasseDisponivel {
  const norm = classeTexto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase();
  if (norm.includes('PALADINO')) return 'PALADINO';
  if (norm.includes('ARQUEIRO')) return 'ARQUEIRO';
  if (norm.includes('ALQUIMISTA')) return 'ALQUIMISTA';
  if (norm.includes('INVOCADOR')) return 'INVOCADOR';
  if (norm.includes('VAMPIRO')) return 'VAMPIRO';
  return 'BARBARO';
}

async function garantirCatalogoItens(): Promise<void> {
  if (catalogoCarregado) return;
  const resposta = await fetch('./itens_catalogo.json');
  if (!resposta.ok) {
    throw new Error('Não foi possível carregar itens_catalogo.json.');
  }
  const dados = (await resposta.json()) as CatalogoItensJson;
  catalogoItens.carregarDeJson(dados);
  catalogoCarregado = true;
}

// ===========================================================================
// Telas Iniciais: Modos, Personalização, Cadastro Duelo 1v1 e Sobrevivência
// ===========================================================================

function popularSelectsDeClasses(): void {
  for (const select of [selectClasse, dueloClasseSelect]) {
    if (!select) continue;
    for (const c of CLASSES_DISPONIVEIS) {
      const opt = document.createElement('option');
      opt.value = c.valor;
      opt.textContent = c.rotulo;
      select.appendChild(opt);
    }
  }
}

function renderizarCartasDeModos(): void {
  if (!gradeModos) return;
  gradeModos.innerHTML = '';

  for (const modo of MODOS_DISPONIVEIS) {
    const selecionada = modoSelecionado?.tipo === modo.tipo;
    const botao = document.createElement('button');
    botao.type = 'button';
    botao.className = selecionada ? 'carta-opcao selecionada' : 'carta-opcao';
    botao.setAttribute('role', 'radio');
    botao.setAttribute('aria-checked', String(selecionada));

    const titulo = document.createElement('div');
    titulo.className = 'carta-titulo';
    titulo.textContent = modo.titulo;

    const descricao = document.createElement('p');
    descricao.className = 'carta-descricao';
    descricao.textContent = modo.descricao;

    const tag = document.createElement('span');
    tag.className = 'carta-tag';
    tag.textContent = modo.etiquetaFluxo;

    botao.append(titulo, descricao, tag);
    botao.addEventListener('click', () => {
      modoSelecionado = modo;
      if (btnIniciarModo) btnIniciarModo.disabled = false;
      renderizarCartasDeModos();
    });
    gradeModos.appendChild(botao);
  }
}

function inicializarCadastroDuelo(): void {
  if (registroDuelo.listarTodos().length === 0) {
    registroDuelo.cadastrar(new Barbaro('duelo-kael', 'Kael'));
    registroDuelo.cadastrar(new Paladino('duelo-aurelia', 'Aurelia'));
  }
  renderizarCadastradosDuelo();
}

function renderizarCadastradosDuelo(): void {
  const todos = registroDuelo.listarTodos();

  for (const select of [dueloSelectA, dueloSelectB]) {
    if (!select) continue;
    const valorAnterior = select.value;
    select.innerHTML = '';
    for (const p of todos) {
      const opt = document.createElement('option');
      opt.value = p.id;
      opt.textContent = `${p.nome} (${p.classe})`;
      select.appendChild(opt);
    }
    if (valorAnterior && todos.some((p) => p.id === valorAnterior)) {
      select.value = valorAnterior;
    }
  }
  if (dueloSelectB && todos.length >= 2 && dueloSelectA && dueloSelectB.value === dueloSelectA.value) {
    dueloSelectB.value = todos[1].id;
  }

  if (!listaCadastradosDuelo) return;
  listaCadastradosDuelo.innerHTML = '';
  for (const p of todos) {
    const card = document.createElement('div');
    card.className = 'card-personagem';
    const nome = document.createElement('div');
    nome.className = 'carta-titulo';
    nome.textContent = `${p.nome} (${p.classe})`;
    const stats = document.createElement('p');
    stats.className = 'stats-mini';
    stats.textContent = `Vida ${p.vidaMaxima} • Atq ${p.ataque} • Def ${p.defesa} • Haste ${p.aceleracao}`;
    card.append(nome, stats);
    listaCadastradosDuelo.appendChild(card);
  }
}

function renderizarEscolhaPersonagens(): void {
  if (recordeSobrevivenciaTopo) {
    recordeSobrevivenciaTopo.textContent = `🏆 Recorde atual no Ranking local: ${ModoSobrevivencia.obterRecordeLocal()} vitória(s) consecutiva(s).`;
  }
  if (!gradePersonagens) return;
  gradePersonagens.innerHTML = '';

  for (const preset of PERSONAGENS_SOBREVIVENCIA) {
    const preview = criarPersonagem(preset.classe, preset.id, preset.nome);
    const selecionada = personagemPreSelecionado?.id === preset.id;

    const botao = document.createElement('button');
    botao.type = 'button';
    botao.className = selecionada ? 'card-personagem selecionada' : 'card-personagem';
    botao.setAttribute('role', 'radio');
    botao.setAttribute('aria-checked', String(selecionada));

    const titulo = document.createElement('div');
    titulo.className = 'carta-titulo';
    titulo.textContent = preset.nome;

    const resumo = document.createElement('p');
    resumo.className = 'texto-suave';
    resumo.textContent = preset.resumo;

    const stats = document.createElement('p');
    stats.className = 'stats-mini';
    stats.textContent = `Vida ${preview.vidaMaxima} • Atq ${preview.ataque} • Def ${preview.defesa} • Haste ${preview.aceleracao}`;

    botao.append(titulo, resumo, stats);
    botao.addEventListener('click', () => {
      personagemPreSelecionado = preset;
      if (btnConfirmarPersonagem) btnConfirmarPersonagem.disabled = false;
      renderizarEscolhaPersonagens();
    });
    gradePersonagens.appendChild(botao);
  }
}

// ===========================================================================
// HUD, Medalhões de Skills Passivas e Barra de Status
// ===========================================================================

function renderizarBadgesStatus(el: HTMLElement | null, p: Personagem): void {
  if (!el) return;
  el.innerHTML = '';
  if (p.veneno > 0) {
    const b = document.createElement('span');
    b.className = 'badge-dot badge-veneno';
    b.textContent = `☠ ${p.veneno}`;
    el.appendChild(b);
  }
  if (p.queimadura > 0) {
    const b = document.createElement('span');
    b.className = 'badge-dot badge-queimadura';
    b.textContent = `🔥 ${p.queimadura}`;
    el.appendChild(b);
  }
  if (p.furia > 0) {
    const b = document.createElement('span');
    b.className = 'badge-dot badge-furia';
    b.textContent = `💢 +${p.furia}`;
    el.appendChild(b);
  }
}

function atualizarBarraVidaJogador(): void {
  if (!jogadorAtual) return;
  const pctVida = Math.max(0, Math.min(100, (jogadorAtual.vida / jogadorAtual.vidaMaxima) * 100));
  const pctEscudo = Math.max(0, Math.min(100, (jogadorAtual.escudo / jogadorAtual.vidaMaxima) * 100));
  if (barraVidaJogador) barraVidaJogador.style.width = `${pctVida}%`;
  if (barraEscudoJogador) barraEscudoJogador.style.width = `${pctEscudo}%`;
  if (textoVidaJogador) {
    const escTxt = jogadorAtual.escudo > 0 ? ` (+${jogadorAtual.escudo} Escudo)` : '';
    textoVidaJogador.textContent = `${jogadorAtual.vida} / ${jogadorAtual.vidaMaxima}${escTxt}`;
  }
  renderizarBadgesStatus(badgesStatusJogador, jogadorAtual);
}

function renderizarTrilhoSkills(
  container: HTMLElement | null,
  skills: readonly SkillPassiva[],
  pulsandoIds: readonly string[] = [],
): void {
  if (!container) return;
  container.innerHTML = '';
  if (skills.length === 0) {
    const vazio = document.createElement('span');
    vazio.className = 'texto-suave';
    vazio.textContent = 'Nenhuma ainda (visite o Grão-Mestre ou vença PvE Ouro)';
    container.appendChild(vazio);
    return;
  }

  const setPulso = new Set(pulsandoIds);
  for (const skill of skills) {
    const med = document.createElement('div');
    med.className = `medalhao-skill raridade-${skill.raridade}`;
    if (setPulso.has(skill.id)) {
      med.classList.add('pulsando');
    }
    med.textContent = skill.icone;
    vincularTooltip(
      med,
      `${skill.icone} ${skill.nome} (${skill.raridade})`,
      `Foco: ${skill.foco} • Gatilho: ${skill.gatilho}\n${skill.efeito}`,
    );
    container.appendChild(med);
  }
}

function renderizarHUD(): void {
  if (!jogadorAtual || !cicloDeDias) return;

  sincronizarAtmosferaDiaNoite();

  if (resumoArena) {
    resumoArena.textContent = `${jogadorAtual.nome} (${jogadorAtual.classe}) • Atq ${jogadorAtual.ataque} • Def ${jogadorAtual.defesa} • Haste ${jogadorAtual.aceleracao}`;
  }
  if (siglaHeroiArco) {
    siglaHeroiArco.textContent = `${jogadorAtual.nome} (${jogadorAtual.classe})`;
  }
  if (valorGold) valorGold.textContent = String(jogadorAtual.ouro);
  if (incomeGoldBox) incomeGoldBox.textContent = `+${jogadorAtual.rendaDiaria}g/dia`;
  if (badgeIncome) badgeIncome.textContent = `+${jogadorAtual.rendaDiaria}g/dia`;

  if (contadorBau) {
    const qtd = tabuleiroAtual.inventarioBau.length;
    contadorBau.textContent = qtd === 1 ? '1 item' : `${qtd} itens`;
  }
  if (badgeDia) badgeDia.textContent = `Dia ${cicloDeDias.diaAtual}`;
  if (badgePrestigio) {
    badgePrestigio.textContent =
      modoSelecionado?.tipo === 'SOBREVIVENCIA'
        ? `🏆 Vitórias: ${vitoriasSobrevivencia} (Rec: ${ModoSobrevivencia.obterRecordeLocal()})`
        : `❤ ${cicloDeDias.prestigio} Prestígio`;
  }
  if (badgeRound) {
    const tipo = cicloDeDias.obterTipoDeRound();
    badgeRound.textContent = `Hora ${cicloDeDias.horaAtual}/${cicloDeDias.roundsPorDia} • ${cicloDeDias.obterRotuloTipoRound(tipo)}`;
    badgeRound.className = 'badge-ciclo';
    if (tipo === 'PVE') badgeRound.classList.add('round-pve');
    if (tipo === 'PVP') badgeRound.classList.add('round-pvp');
  }

  atualizarBarraVidaJogador();
  renderizarTrilhoSkills(trilhoSkillsJogador, tabuleiroAtual.skills);
}

// ===========================================================================
// 3 Cartas de Encontro por Hora, Vitrine do Lojista e Eventos Interativos
// ===========================================================================

function mostrarEncontrosDaHora(): void {
  lojistaAberto = null;
  ofertasLojistaAtual = [];
  ofertasSkillsAtual = [];
  mostrarPainelSuperior(painelLojistas);

  if (!cicloDeDias || !gradeLojistas) return;
  const periodoTxt = cicloDeDias.obterPeriodo() === 'DIA' ? '☀ Dia (Defesa/Mercado)' : '🌙 Noite (Risco/Roubo de Vida)';
  if (instrucaoHora) {
    instrucaoHora.textContent = `Dia ${cicloDeDias.diaAtual} • Hora ${cicloDeDias.horaAtual}/6 • ${periodoTxt} — escolha 1 das 3 cartas:`;
  }

  gradeLojistas.innerHTML = '';
  for (const encontro of encontrosDaHora) {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = `carta-encontro tipo-${encontro.categoria}`;

    const icone = document.createElement('div');
    icone.className = 'encontro-icone';
    icone.textContent = encontro.icone;

    const titulo = document.createElement('div');
    titulo.className = 'carta-titulo';
    titulo.textContent = encontro.titulo;

    const sub = document.createElement('span');
    sub.className = 'texto-suave';
    sub.textContent = encontro.subtitulo;

    const desc = document.createElement('p');
    desc.className = 'carta-descricao';
    desc.textContent = encontro.descricao;

    const tag = document.createElement('span');
    tag.className = 'carta-tag';
    tag.textContent = encontro.obterEtiquetaRodape();

    vincularTooltip(card, encontro.titulo, `${encontro.subtitulo}\n${encontro.descricao}`);
    card.append(icone, titulo, sub, desc, tag);
    card.addEventListener('click', () => void selecionarEncontro(encontro));
    gradeLojistas.appendChild(card);
  }
}

async function selecionarEncontro(encontro: Encontro): Promise<void> {
  if (!jogadorAtual || !classeAtual || !cicloDeDias) return;
  try {
    await garantirCatalogoItens();

    if (encontro instanceof EncontroLojista) {
      abrirEncontroLojista(encontro);
      return;
    }

    if (encontro instanceof EncontroEvento) {
      abrirEncontroEvento(encontro);
      return;
    }

    if (encontro instanceof EncontroCombate) {
      prepararCombateDeEncontro(encontro);
    }
  } catch (erro) {
    exibirToast(erro instanceof Error ? erro.message : 'Erro ao abrir encontro.', true);
  }
}

function abrirEncontroLojista(lojista: EncontroLojista): void {
  if (!classeAtual) return;
  lojistaAberto = lojista;

  if (tituloLojaAberta) {
    tituloLojaAberta.textContent = `${lojista.icone} ${lojista.titulo} (${lojista.nomeLojista})`;
  }
  if (subtituloLojaAberta) {
    subtituloLojaAberta.textContent = lojista.descricao;
  }
  if (btnRerollLoja) {
    btnRerollLoja.disabled = !lojista.permiteReroll;
    btnRerollLoja.textContent = lojista.permiteReroll
      ? `🔄 Atualizar (${lojista.custoReroll}g)`
      : 'Reroll Indisponível';
  }

  if (lojista.vendeSkills) {
    ofertasSkillsAtual = lojista.gerarOfertasSkills(tabuleiroAtual.skills.map((s) => s.id));
    ofertasLojistaAtual = [];
  } else {
    ofertasLojistaAtual = lojista.gerarOfertasItens(catalogoItens, MAPA_CLASSE_ITEM[classeAtual]);
    ofertasSkillsAtual = [];
  }

  mostrarPainelSuperior(painelLojaAberta);
  renderizarVitrineLojista();
}

function renderizarVitrineLojista(): void {
  if (!gradeItens || !lojistaAberto) return;
  gradeItens.innerHTML = '';

  // Vitrine do Grão-Mestre das Skills
  if (lojistaAberto.vendeSkills) {
    for (const skill of ofertasSkillsAtual) {
      const card = document.createElement('article');
      card.className = `carta-item raridade-${skill.raridade}`;

      const topo = document.createElement('h3');
      topo.className = 'carta-item-topo';
      topo.textContent = `${skill.icone} ${skill.nome}`;

      const meio = document.createElement('p');
      meio.className = 'carta-item-meio';
      meio.textContent = `${skill.raridade} • ${skill.foco} • Gatilho: ${skill.gatilho}`;

      const efeito = document.createElement('div');
      efeito.className = 'carta-item-efeito';
      efeito.textContent = skill.efeito;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn-comprar-item';
      btn.textContent = `Aprender Skill (${skill.custoOuro}g)`;
      btn.addEventListener('click', () => comprarSkillDoMestre(skill));

      card.append(topo, meio, efeito, btn);
      gradeItens.appendChild(card);
    }

    // Opção de dar upgrade em 1 Skill já possuída pelo jogador
    const skillPromovivel = tabuleiroAtual.skills.find((s) => s.raridade !== 'Diamante');
    if (skillPromovivel) {
      const cardUp = document.createElement('article');
      cardUp.className = `carta-item raridade-${skillPromovivel.raridade}`;
      const topo = document.createElement('h3');
      topo.className = 'carta-item-topo';
      topo.textContent = `⬆ Aprimorar ${skillPromovivel.nome}`;
      const meio = document.createElement('p');
      meio.className = 'carta-item-meio';
      meio.textContent = `Raridade atual: ${skillPromovivel.raridade}`;
      const efeito = document.createElement('div');
      efeito.className = 'carta-item-efeito';
      efeito.textContent = 'Promove esta Skill Passiva para o próximo Tier de raridade!';
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn-comprar-item';
      btn.textContent = 'Aprimorar Skill (4g)';
      btn.addEventListener('click', () => {
        if (!jogadorAtual) return;
        try {
          jogadorAtual.gastarOuro(4);
          animarDeltaOuro(-4);
          skillPromovivel.promoverRaridade();
          exibirToast(`✨ Skill "${skillPromovivel.nome}" promovida para ${skillPromovivel.raridade}!`);
          renderizarHUD();
          renderizarVitrineLojista();
        } catch (erro) {
          exibirToast(erro instanceof Error ? erro.message : 'Erro ao aprimorar skill.', true);
        }
      });
      cardUp.append(topo, meio, efeito, btn);
      gradeItens.appendChild(cardUp);
    }
    return;
  }

  // Vitrine de itens normal / especializada / liquidação
  if (ofertasLojistaAtual.length === 0) {
    const aviso = document.createElement('p');
    aviso.className = 'texto-suave';
    aviso.textContent = 'Estoque esgotado! Use Atualizar (Reroll) ou clique em Concluir Visita.';
    gradeItens.appendChild(aviso);
    return;
  }

  for (const oferta of ofertasLojistaAtual) {
    const { item, precoFinal } = oferta;
    const card = document.createElement('article');
    card.className = `carta-item raridade-${item.raridade}`;

    const topo = document.createElement('h3');
    topo.className = 'carta-item-topo';
    topo.textContent = item.nome;

    const meio = document.createElement('p');
    meio.className = 'carta-item-meio';
    meio.textContent = item.obterDescricao();

    const efeito = document.createElement('div');
    efeito.className = 'carta-item-efeito';
    efeito.textContent = item.efeito;

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn-comprar-item';
    btn.textContent = `Comprar (${precoFinal}g)`;
    btn.addEventListener('click', () => comprarItemDaVitrine(oferta));

    card.append(topo, meio, efeito, btn);
    gradeItens.appendChild(card);
  }
}

function comprarSkillDoMestre(skill: SkillPassiva): void {
  if (!jogadorAtual) return;
  try {
    jogadorAtual.gastarOuro(skill.custoOuro);
    animarDeltaOuro(-skill.custoOuro);
    const res = tabuleiroAtual.adicionarOuPromoverSkill(skill, jogadorAtual);
    ofertasSkillsAtual = ofertasSkillsAtual.filter((s) => s.id !== skill.id);
    exibirToast(
      res.promoveu
        ? `✨ Skill "${res.skill.nome}" promovida para ${res.skill.raridade}!`
        : `🏵 Nova Skill aprendida: ${res.skill.nome}!`,
    );
    renderizarHUD();
    renderizarVitrineLojista();
  } catch (erro) {
    exibirToast(erro instanceof Error ? erro.message : 'Ouro insuficiente para Skill.', true);
  }
}

function comprarItemDaVitrine(oferta: OfertaItemLojista): void {
  if (!jogadorAtual) return;
  try {
    jogadorAtual.gastarOuro(oferta.precoFinal);
    let resultado;
    try {
      resultado = tabuleiroAtual.adquirirItem(oferta.item, true);
    } catch (erroEspaco) {
      // Estorna o ouro se não houver espaço nem no tabuleiro nem na mochila
      jogadorAtual.ganharOuro(oferta.precoFinal);
      throw erroEspaco;
    }

    animarDeltaOuro(-oferta.precoFinal);
    ofertasLojistaAtual = ofertasLojistaAtual.filter((o) => o !== oferta);

    if (resultado.fezUpgrade) {
      exibirToast(
        `⬆ Upgrade automático! "${resultado.itemAfetado.nomeBase}" subiu para ${resultado.itemAfetado.raridade}!`,
      );
    } else if (resultado.entradaBau) {
      exibirToast(`🎒 "${resultado.itemAfetado.nome}" guardado na Mochila (tabuleiro cheio).`);
    }
    if (resultado.skillsAtivadas.length > 0) {
      renderizarTrilhoSkills(trilhoSkillsJogador, tabuleiroAtual.skills, resultado.skillsAtivadas);
    }

    renderizarHUD();
    renderizarTabuleiro();
    renderizarVitrineLojista();
  } catch (erro) {
    exibirToast(erro instanceof Error ? erro.message : 'Erro ao comprar item.', true);
  }
}

function abrirEncontroEvento(evento: EncontroEvento): void {
  if (!jogadorAtual || !classeAtual || !cicloDeDias || !opcoesEventoEl) return;

  if (tituloEvento) tituloEvento.textContent = `${evento.icone} ${evento.titulo}`;
  if (descricaoEvento) descricaoEvento.textContent = evento.descricao;

  const contexto = {
    personagem: jogadorAtual,
    classeItem: MAPA_CLASSE_ITEM[classeAtual],
    tabuleiro: tabuleiroAtual,
    catalogoItens,
    periodo: cicloDeDias.obterPeriodo(),
    modoSobrevivencia: modoSelecionado?.tipo === 'SOBREVIVENCIA',
  };

  const opcoes = evento.obterOpcoes(contexto);
  opcoesEventoEl.innerHTML = '';

  for (const opcao of opcoes) {
    const card = document.createElement('article');
    card.className = opcao.secreta ? 'carta-item opcao-secreta' : 'carta-item';

    const topo = document.createElement('h3');
    topo.className = 'carta-item-topo';
    topo.textContent = opcao.titulo;

    const desc = document.createElement('div');
    desc.className = 'carta-item-efeito';
    desc.textContent = opcao.descricao;

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn-comprar-item';
    btn.textContent = opcao.custoOuro ? `Escolher (${opcao.custoOuro}g)` : 'Escolher Opção';
    btn.addEventListener('click', () => {
      try {
        const res = opcao.executar(contexto);
        if (res.deltaOuro !== 0) animarDeltaOuro(res.deltaOuro);
        exibirToast(res.mensagem);
        renderizarHUD();
        renderizarTabuleiro();

        if (res.iniciarCombateExtra) {
          prepararCombateDireto(res.iniciarCombateExtra, {
            titulo: '⛰ Emboscada na Montanha (PvE Extra)',
            raridadeRecompensa: 'Ouro',
            recompensaOuro: 6,
            concedeSkill: true,
            ehFantasmaPvP: false,
            bonusVidaVitoria: 10,
            skillsInimigo: CatalogoSkills.sortearSkills(1),
          });
          return;
        }
        avancarHoraAtual();
      } catch (erro) {
        exibirToast(erro instanceof Error ? erro.message : 'Erro ao executar evento.', true);
      }
    });

    card.append(topo, desc, btn);
    opcoesEventoEl.appendChild(card);
  }

  mostrarPainelSuperior(painelEvento);
}

// ===========================================================================
// Tabuleiro Fluido, Mochila (Stash) e Venda Completa (`onSell` + Tecla E)
// ===========================================================================

function venderItemPorId(instanciaId: string): void {
  if (!jogadorAtual || combateEmAndamento) return;
  const tagEspecial = lojistaAberto?.tagEspecializada;
  const res = tabuleiroAtual.venderItem(instanciaId, jogadorAtual, {
    tagCompradorEspecial: tagEspecial,
  });
  if (!res) return;

  if (instanciaSobCursor === instanciaId) instanciaSobCursor = null;
  animarDeltaOuro(res.ouroTotal);

  const extras: string[] = [];
  if (res.bonusComprador > 0) extras.push(`+${res.bonusComprador}g comprador`);
  if (res.bonusSkills > 0) extras.push(`+${res.bonusSkills}g skill`);
  const sufixo = extras.length > 0 ? ` (${extras.join(', ')})` : '';
  exibirToast(`🪙 Vendeu "${res.item.nome}" por +${res.ouroTotal}g${sufixo}`);

  renderizarHUD();
  if (res.skillsAtivadas.length > 0) {
    renderizarTrilhoSkills(trilhoSkillsJogador, tabuleiroAtual.skills, res.skillsAtivadas);
  }
  renderizarTabuleiro();
  if (painelBau && !painelBau.hidden) renderizarPainelBau();
}

function renderizarPainelBau(): void {
  if (!listaItensBau) return;
  listaItensBau.innerHTML = '';

  const itensBau = tabuleiroAtual.inventarioBau;
  if (itensBau.length === 0) {
    const p = document.createElement('p');
    p.className = 'texto-suave';
    p.textContent = 'Mochila vazia. Arraste um item do tabuleiro até a Mochila para guardar.';
    listaItensBau.appendChild(p);
    return;
  }

  const tagEspecial = lojistaAberto?.tagEspecializada;
  for (const entrada of itensBau) {
    const precoVenda = Tabuleiro.calcularValorVenda(entrada.item, tagEspecial);
    const card = document.createElement('div');
    card.className = `card-item-bau raridade-${entrada.item.raridade}`;
    card.addEventListener('pointerenter', () => {
      instanciaSobCursor = entrada.instanciaId;
    });
    card.addEventListener('pointerleave', () => {
      if (instanciaSobCursor === entrada.instanciaId) instanciaSobCursor = null;
    });

    const titulo = document.createElement('strong');
    titulo.textContent = `${entrada.item.nome} (${entrada.item.raridade})`;

    const desc = document.createElement('span');
    desc.className = 'texto-suave';
    desc.textContent = `${entrada.item.tamanhoEspacos} esp. • Vender: +${precoVenda}g`;

    const acoes = document.createElement('div');
    acoes.className = 'acoes-bau';

    const btnEquipar = document.createElement('button');
    btnEquipar.type = 'button';
    btnEquipar.className = 'btn-primario';
    btnEquipar.textContent = 'Equipar';
    btnEquipar.addEventListener('click', () => {
      try {
        tabuleiroAtual.equiparDoBau(entrada.instanciaId);
        renderizarHUD();
        renderizarTabuleiro();
        renderizarPainelBau();
      } catch (erro) {
        exibirToast(erro instanceof Error ? erro.message : 'Sem espaço no tabuleiro.', true);
      }
    });

    const btnVender = document.createElement('button');
    btnVender.type = 'button';
    btnVender.className = 'btn-secundario';
    btnVender.textContent = `Vender +${precoVenda}g`;
    btnVender.addEventListener('click', () => venderItemPorId(entrada.instanciaId));

    acoes.append(btnEquipar, btnVender);
    card.append(titulo, desc, acoes);
    listaItensBau.appendChild(card);
  }
}

function ponteiroSobreElemento(el: HTMLElement | null, x: number, y: number): boolean {
  if (!el) return false;
  const r = el.getBoundingClientRect();
  return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
}

function renderizarTabuleiro(): void {
  if (!retanguloArena) return;
  retanguloArena.innerHTML = '';
  elementosItensTabuleiro = new Map<string, HTMLElement>();

  const ocupados = tabuleiroAtual.espacosOcupados;
  if (infoTabuleiro) {
    infoTabuleiro.textContent = `Tabuleiro (${ocupados}/${tabuleiroAtual.capacidadeEspacos} espaços) • Arraste para reordenar, guardar na Mochila ou vender • Tecla [E] vende o item sob o mouse.`;
  }

  const trilha = document.createElement('div');
  trilha.className = 'trilha-slots';

  const preview = document.createElement('div');
  preview.className = 'preview-slot';
  preview.hidden = true;
  trilha.appendChild(preview);

  for (const entrada of tabuleiroAtual.itens) {
    const el = criarElementoItemTabuleiro(entrada, trilha, preview);
    elementosItensTabuleiro.set(entrada.instanciaId, el);
    trilha.appendChild(el);
  }
  retanguloArena.appendChild(trilha);
}

function criarElementoItemTabuleiro(
  entrada: ItemNoTabuleiro,
  trilha: HTMLElement,
  preview: HTMLElement,
): HTMLElement {
  const tagEspecial = lojistaAberto?.tagEspecializada;
  const precoVenda = Tabuleiro.calcularValorVenda(entrada.item, tagEspecial);

  const el = document.createElement('div');
  el.className = `item-tabuleiro tamanho-${entrada.item.tamanhoEspacos} raridade-${entrada.item.raridade}`;
  el.style.left = `${entrada.posicaoInicio * PASSO_SLOT_PX}px`;

  vincularTooltip(
    el,
    `${entrada.item.nome} (${entrada.item.raridade})`,
    `${entrada.item.obterDescricao()}\n${entrada.item.efeito}\n[E] ou arrastar para Vender (+${precoVenda}g)`,
  );

  const topoLinha = document.createElement('div');
  topoLinha.className = 'item-tab-topo-linha';

  const nome = document.createElement('div');
  nome.className = 'item-tab-nome';
  nome.textContent = entrada.item.nome;

  const vendaTag = document.createElement('span');
  vendaTag.className = 'item-tab-venda-tag';
  vendaTag.textContent = `+${precoVenda}g`;

  topoLinha.append(nome, vendaTag);

  const meta = document.createElement('div');
  meta.className = 'item-tab-meta';
  meta.textContent =
    entrada.item.recargaSegundos !== null
      ? `${entrada.item.recargaSegundos}s • ${entrada.item.tamanhoEspacos} esp.`
      : `Passivo • ${entrada.item.tamanhoEspacos} esp.`;

  const rodape = document.createElement('div');
  rodape.className = 'item-tab-rodape';

  const cdTexto = document.createElement('span');
  cdTexto.className = 'item-tab-cd-texto';
  cdTexto.dataset.role = 'cd-texto';
  cdTexto.textContent =
    entrada.item.recargaSegundos !== null ? `${entrada.item.recargaSegundos.toFixed(1)}s` : 'Passivo';

  const barra = document.createElement('div');
  barra.className = 'barra-cooldown';
  const fill = document.createElement('div');
  fill.className = 'barra-cooldown-fill';
  fill.dataset.role = 'cd-fill';
  barra.appendChild(fill);

  rodape.append(cdTexto, barra);
  el.append(topoLinha, meta, rodape);

  el.addEventListener('pointerenter', () => {
    instanciaSobCursor = entrada.instanciaId;
  });
  el.addEventListener('pointerleave', () => {
    if (instanciaSobCursor === entrada.instanciaId) instanciaSobCursor = null;
  });

  el.addEventListener('pointerdown', (evInicio) => {
    if (combateEmAndamento) return;
    evInicio.preventDefault();
    el.setPointerCapture(evInicio.pointerId);
    instanciaSobCursor = entrada.instanciaId;

    const inicioX = evInicio.clientX;
    const inicioY = evInicio.clientY;
    const leftInicialPx = entrada.posicaoInicio * PASSO_SLOT_PX;
    const larguraItemPx =
      entrada.item.tamanhoEspacos * LARGURA_SLOT_PX +
      (entrada.item.tamanhoEspacos - 1) * GAP_SLOT_PX;

    el.classList.add('arrastando');
    preview.hidden = false;
    preview.style.width = `${larguraItemPx}px`;
    preview.style.left = `${leftInicialPx}px`;

    const aoMover = (evMove: PointerEvent): void => {
      const dx = evMove.clientX - inicioX;
      const dy = evMove.clientY - inicioY;
      el.style.transform = `translate3d(${dx}px, ${dy}px, 0) scale(1.04)`;

      const sobreBau = ponteiroSobreElemento(caixaBau, evMove.clientX, evMove.clientY);
      const sobreVenda = ponteiroSobreElemento(zonaVenda, evMove.clientX, evMove.clientY);
      caixaBau?.classList.toggle('alvo-soltar', sobreBau);
      zonaVenda?.classList.toggle('alvo-soltar', sobreVenda);
      preview.hidden = sobreBau || sobreVenda;

      if (!sobreBau && !sobreVenda) {
        const slotAlvo = Math.max(
          0,
          Math.min(
            tabuleiroAtual.capacidadeEspacos - entrada.item.tamanhoEspacos,
            Math.round((leftInicialPx + dx) / PASSO_SLOT_PX),
          ),
        );
        if (slotAlvo !== entrada.posicaoInicio) {
          const moveu = tabuleiroAtual.moverItemPara(entrada.instanciaId, slotAlvo);
          if (moveu) {
            preview.style.left = `${entrada.posicaoInicio * PASSO_SLOT_PX}px`;
            for (const outro of tabuleiroAtual.itens) {
              if (outro.instanciaId === entrada.instanciaId) continue;
              const outroEl = elementosItensTabuleiro.get(outro.instanciaId);
              if (outroEl) outroEl.style.left = `${outro.posicaoInicio * PASSO_SLOT_PX}px`;
            }
          }
        }
      }
    };

    const aoSoltar = (evFim: PointerEvent): void => {
      el.removeEventListener('pointermove', aoMover);
      el.removeEventListener('pointerup', aoSoltar);
      el.removeEventListener('pointercancel', aoSoltar);
      caixaBau?.classList.remove('alvo-soltar');
      zonaVenda?.classList.remove('alvo-soltar');

      el.classList.remove('arrastando');
      el.style.transform = '';
      preview.hidden = true;

      if (ponteiroSobreElemento(zonaVenda, evFim.clientX, evFim.clientY)) {
        venderItemPorId(entrada.instanciaId);
        return;
      }
      if (ponteiroSobreElemento(caixaBau, evFim.clientX, evFim.clientY)) {
        try {
          tabuleiroAtual.moverParaBau(entrada.instanciaId);
          renderizarHUD();
          renderizarTabuleiro();
          if (painelBau && !painelBau.hidden) renderizarPainelBau();
        } catch (erro) {
          exibirToast(erro instanceof Error ? erro.message : 'Mochila cheia.', true);
        }
        return;
      }

      el.style.left = `${entrada.posicaoInicio * PASSO_SLOT_PX}px`;
      trilha.dataset.ultimaAtualizacao = String(Date.now());
    };

    el.addEventListener('pointermove', aoMover);
    el.addEventListener('pointerup', aoSoltar);
    el.addEventListener('pointercancel', aoSoltar);
  });

  return el;
}

// ===========================================================================
// Combate Automático por Ticks + Fantasmas (localStorage & Base64)
// ===========================================================================

function reconstruirFantasmaDeSnapshot(snap: SnapshotPersonagem): {
  personagem: Personagem;
  itens: Array<{ instanciaId: string; item: Item }>;
  skills: SkillPassiva[];
} {
  const classeEnum = classeTextoParaEnum(snap.classe);
  const p = criarPersonagem(classeEnum, snap.id || `ghost-${Date.now()}`, snap.nome);

  const itens: Array<{ instanciaId: string; item: Item }> = [];
  if (snap.itens && snap.itens.length > 0) {
    snap.itens.forEach((itSnap, idx) => {
      const encontrado = catalogoItens.itens.find((i) => i.id === itSnap.id);
      if (encontrado) {
        const copia = encontrado.clonar();
        while (copia.raridade !== itSnap.raridade && copia.promoverRaridade()) {
          // sobe até a raridade salva
        }
        if (itSnap.encantamento) copia.aplicarEncantamento(itSnap.encantamento);
        if (itSnap.bonusPoder) copia.adicionarPoderPermanente(itSnap.bonusPoder);
        itens.push({ instanciaId: `ghost-it-${idx}`, item: copia });
      }
    });
  } else {
    catalogoItens.sortearItens(3, MAPA_CLASSE_ITEM[classeEnum]).forEach((item, idx) => {
      itens.push({ instanciaId: `ghost-it-${idx}`, item: item.clonar() });
    });
  }

  const skills: SkillPassiva[] = [];
  if (snap.skillsIds && snap.skillsIds.length > 0) {
    for (const sid of snap.skillsIds) {
      const s = CatalogoSkills.buscarPorId(sid);
      if (s) skills.push(s);
    }
  } else {
    skills.push(...CatalogoSkills.sortearSkills(1));
  }

  return { personagem: p, itens, skills };
}

function prepararCombateDeEncontro(encontro: EncontroCombate): void {
  if (!jogadorAtual) return;

  if (encontro.ehFantasmaPvP) {
    const locais = ModoArenaFantasmas.listarFantasmasLocais();
    if (locais.length > 0) {
      const escolhido = locais[Math.floor(Math.random() * locais.length)];
      const ghost = reconstruirFantasmaDeSnapshot(escolhido);
      prepararCombateDireto(
        ghost.personagem,
        {
          titulo: `👻 ${encontro.titulo} — ${ghost.personagem.nome}`,
          raridadeRecompensa: encontro.raridadeRecompensa,
          recompensaOuro: encontro.recompensaOuro,
          concedeSkill: encontro.concedeSkill,
          ehFantasmaPvP: true,
          skillsInimigo: ghost.skills,
        },
        ghost.itens,
      );
      return;
    }

    const rival = new Vampiro(`fantasma-padrao-${Date.now()}`, 'Fantasma Carmesim');
    prepararCombateDireto(rival, {
      titulo: `👻 ${encontro.titulo}`,
      raridadeRecompensa: encontro.raridadeRecompensa,
      recompensaOuro: encontro.recompensaOuro,
      concedeSkill: encontro.concedeSkill,
      ehFantasmaPvP: true,
      skillsInimigo: CatalogoSkills.sortearSkills(2),
    });
    return;
  }

  const inimigo = encontro.instanciarInimigoPvE() ?? new Barbaro(`pve-${Date.now()}`, 'Guardião');
  prepararCombateDireto(inimigo, {
    titulo: `${encontro.icone} ${encontro.titulo}`,
    raridadeRecompensa: encontro.raridadeRecompensa,
    recompensaOuro: encontro.recompensaOuro,
    concedeSkill: encontro.concedeSkill,
    ehFantasmaPvP: false,
    skillsInimigo: encontro.concedeSkill ? CatalogoSkills.sortearSkills(1) : [],
  });
}

function prepararCombateDireto(
  inimigo: Personagem,
  config: CombateConfigAtual,
  itensInimigoProntos?: Array<{ instanciaId: string; item: Item }>,
): void {
  if (!jogadorAtual || !cicloDeDias) return;
  pararLoopTicks();
  combateConfigAtual = config;

  const itensInimigo =
    itensInimigoProntos ??
    catalogoItens.sortearItens(3).map((item, idx) => ({
      instanciaId: `inimigo-it-${idx}`,
      item: item.clonar(),
    }));

  motorTicksAtual = new MotorBatalhaTicks(
    jogadorAtual,
    tabuleiroAtual.itens,
    inimigo,
    itensInimigo,
    {
      periodo: cicloDeDias.obterPeriodo(),
      skillsJogador: tabuleiroAtual.skills,
      skillsInimigo: config.skillsInimigo,
      capacidadeTabuleiroJogador: tabuleiroAtual.capacidadeEspacos,
      tempoLimiteSegundos: 45,
    },
  );

  if (tituloCombate) tituloCombate.textContent = config.titulo;
  if (subtituloCombate) {
    subtituloCombate.textContent = `Período: ${cicloDeDias.obterPeriodo() === 'DIA' ? '☀ Dia' : '🌙 Noite'} • Tempestade de Areia aos 28s.`;
  }
  if (alertaTempestade) alertaTempestade.hidden = true;
  if (nomeOponente) nomeOponente.textContent = `${inimigo.nome} (${inimigo.classe})`;
  if (btnIniciarCombate) {
    btnIniciarCombate.hidden = false;
    btnIniciarCombate.disabled = false;
  }
  if (btnConcluirCombate) btnConcluirCombate.hidden = true;
  if (logCombateTicks) {
    logCombateTicks.innerHTML = '<li>Clique em "⚔ Iniciar Combate" para rodar o motor por ticks.</li>';
  }

  renderizarTrilhoSkills(trilhoSkillsOponente, config.skillsInimigo);
  atualizarUICombateTicks(motorTicksAtual.itensJogador, motorTicksAtual.itensInimigo);
  mostrarPainelSuperior(painelCombateTicks);
}

function atualizarUICombateTicks(
  itensJogador: readonly EstadoItemTick[],
  itensInimigo: readonly EstadoItemTick[],
): void {
  if (!motorTicksAtual) return;
  const inimigo = motorTicksAtual.inimigo;
  const pctVida = Math.max(0, Math.min(100, (inimigo.vida / inimigo.vidaMaxima) * 100));
  const pctEsc = Math.max(0, Math.min(100, (inimigo.escudo / inimigo.vidaMaxima) * 100));
  if (barraVidaOponente) barraVidaOponente.style.width = `${pctVida}%`;
  if (barraEscudoOponente) barraEscudoOponente.style.width = `${pctEsc}%`;
  if (textoVidaOponente) {
    const esc = inimigo.escudo > 0 ? ` (+${inimigo.escudo} Escudo)` : '';
    textoVidaOponente.textContent = `${inimigo.vida} / ${inimigo.vidaMaxima}${esc}`;
  }
  if (statusOponente) {
    statusOponente.textContent = `Atq ${inimigo.ataque} • Def ${inimigo.defesa} • Haste ${inimigo.aceleracao}`;
  }
  renderizarBadgesStatus(badgesStatusOponente, inimigo);
  atualizarBarraVidaJogador();

  if (itensOponenteEl) {
    itensOponenteEl.innerHTML = '';
    for (const est of itensInimigo) {
      const card = document.createElement('div');
      card.className = 'card-item-combate';
      if (est.disparouNesteTick) card.classList.add('disparando');
      if (est.congeladoRestante > 0) card.classList.add('congelado');

      const topo = document.createElement('strong');
      topo.textContent = est.item.nome;

      const tempo = document.createElement('span');
      tempo.className = 'texto-suave';
      tempo.textContent =
        est.congeladoRestante > 0
          ? `❄ Congelado (${est.congeladoRestante.toFixed(1)}s)`
          : `${est.tempoRestante.toFixed(1)}s / ${est.tempoRecarga.toFixed(1)}s`;

      const barra = document.createElement('div');
      barra.className = 'barra-cooldown';
      const fill = document.createElement('div');
      fill.className = 'barra-cooldown-fill';
      const prog = Math.max(0, Math.min(100, (1 - est.tempoRestante / est.tempoRecarga) * 100));
      fill.style.width = `${prog}%`;
      barra.appendChild(fill);

      card.append(topo, tempo, barra);
      itensOponenteEl.appendChild(card);
    }
  }

  for (const est of itensJogador) {
    const el = elementosItensTabuleiro.get(est.instanciaId);
    if (!el) continue;
    el.classList.toggle('disparando', est.disparouNesteTick);
    el.classList.toggle('congelado', est.congeladoRestante > 0);
    const fill = el.querySelector('[data-role="cd-fill"]') as HTMLElement | null;
    const texto = el.querySelector('[data-role="cd-texto"]') as HTMLElement | null;
    const prog = Math.max(0, Math.min(100, (1 - est.tempoRestante / est.tempoRecarga) * 100));
    if (fill) fill.style.width = `${prog}%`;
    if (texto) {
      texto.textContent =
        est.congeladoRestante > 0 ? `❄ ${est.congeladoRestante.toFixed(1)}s` : `${est.tempoRestante.toFixed(1)}s`;
    }
  }
}

function emitirFlutuantesDeCombate(flutuantes: readonly EventoFlutuanteTick[]): void {
  for (const f of flutuantes) {
    const ancora = f.alvo === 'JOGADOR' ? anchorFlutuanteJogador : anchorFlutuanteInimigo;
    criarNumeroFlutuante(ancora, f.texto, `flut-${f.tipo}`);
  }
}

function iniciarCombatePorTicks(): void {
  if (!motorTicksAtual || !jogadorAtual || !combateConfigAtual || combateEmAndamento) return;
  combateEmAndamento = true;
  if (btnIniciarCombate) btnIniciarCombate.disabled = true;
  if (logCombateTicks) logCombateTicks.innerHTML = '';

  intervaloTicksId = window.setInterval(() => {
    if (!motorTicksAtual || !jogadorAtual || !combateConfigAtual || !cicloDeDias) {
      pararLoopTicks();
      return;
    }

    const delta = velocidadeCombate === 2 ? 0.2 : 0.1;
    const res = motorTicksAtual.avancarTick(delta);
    atualizarUICombateTicks(res.itensJogador, res.itensInimigo);
    emitirFlutuantesDeCombate(res.flutuantes);

    if (alertaTempestade) alertaTempestade.hidden = !res.tempestadeAtiva;
    if (res.skillsDisparadasJogador.length > 0) {
      renderizarTrilhoSkills(trilhoSkillsJogador, tabuleiroAtual.skills, res.skillsDisparadasJogador);
    }
    if (res.skillsDisparadasInimigo.length > 0) {
      renderizarTrilhoSkills(trilhoSkillsOponente, combateConfigAtual.skillsInimigo, res.skillsDisparadasInimigo);
    }

    if (logCombateTicks && res.eventos.length > 0) {
      for (const ev of res.eventos) {
        const li = document.createElement('li');
        li.textContent = ev;
        logCombateTicks.prepend(li);
      }
    }

    if (res.encerrada) {
      pararLoopTicks();
      finalizarPosCombate(res.vencedor);
    }
  }, 100);
}

function finalizarPosCombate(vencedor: Personagem | null): void {
  if (!jogadorAtual || !combateConfigAtual || !cicloDeDias) return;
  const venceu = vencedor?.id === jogadorAtual.id;

  if (combateConfigAtual.ehDuelo1v1) {
    exibirToast(venceu ? `🏆 ${jogadorAtual.nome} venceu o Duelo 1v1!` : '💀 O oponente venceu o Duelo 1v1!');
    if (btnIniciarCombate) btnIniciarCombate.hidden = true;
    if (btnConcluirCombate) {
      btnConcluirCombate.textContent = 'Voltar ao Cadastro de Duelo';
      btnConcluirCombate.hidden = false;
    }
    return;
  }

  if (venceu) {
    const ouro =
      combateConfigAtual.recompensaOuro ||
      sistemaOuro.concederRecompensaPorRaridade(jogadorAtual, combateConfigAtual.raridadeRecompensa);
    if (combateConfigAtual.recompensaOuro) {
      jogadorAtual.ganharOuro(ouro);
    }
    animarDeltaOuro(ouro);

    if (combateConfigAtual.bonusVidaVitoria) {
      jogadorAtual.ganharVidaMaximaPermanente(combateConfigAtual.bonusVidaVitoria);
    }
    if (combateConfigAtual.concedeSkill) {
      const novaSkill = CatalogoSkills.sortearSkills(
        1,
        tabuleiroAtual.skills.map((s) => s.id),
      )[0];
      if (novaSkill) {
        tabuleiroAtual.adicionarOuPromoverSkill(novaSkill, jogadorAtual);
        exibirToast(`🏆 Vitória! +${ouro}g e nova Skill: ${novaSkill.nome}!`);
      }
    } else {
      exibirToast(`🏆 Vitória! Recompensa: +${ouro}g!`);
    }

    if (combateConfigAtual.ehFantasmaPvP) {
      ModoArenaFantasmas.salvarFantasmaLocal(
        jogadorAtual.toSnapshot(tabuleiroAtual.serializarItensParaFantasma()),
      );
    }
    if (modoSelecionado?.tipo === 'SOBREVIVENCIA') {
      vitoriasSobrevivencia += 1;
      ModoSobrevivencia.atualizarRecordeLocal(vitoriasSobrevivencia);
    }
  } else {
    if (combateConfigAtual.ehFantasmaPvP) {
      const perda = cicloDeDias.descontarPrestigioDerrota();
      exibirToast(`💀 Derrota contra o Fantasma! -${perda} de Prestígio.`, true);
    } else {
      exibirToast('💀 Você foi derrotado neste combate.', true);
    }
  }

  renderizarHUD();
  if (btnIniciarCombate) btnIniciarCombate.hidden = true;
  if (btnConcluirCombate) {
    btnConcluirCombate.textContent = 'Continuar Jornada';
    btnConcluirCombate.hidden = false;
  }
}

// ===========================================================================
// Fluxo Principal da Partida (Entrar na Arena e Avançar Hora/Dia)
// ===========================================================================

function iniciarPartidaNaArena(
  personagem: Personagem,
  classe: ClasseDisponivel,
  modo: CartaDeModo,
): void {
  pararLoopTicks();
  jogadorAtual = personagem;
  classeAtual = classe;
  cicloDeDias = new CicloDeDias(5, personagem.rendaDiaria, 6);
  tabuleiroAtual = new Tabuleiro(10);
  vitoriasSobrevivencia = 0;

  // Concede 1 Skill Passiva inicial da classe/sorteada para o jogador já ver o medalhão!
  const skillInicial = CatalogoSkills.sortearSkills(1)[0];
  if (skillInicial) {
    tabuleiroAtual.adicionarOuPromoverSkill(skillInicial, personagem);
  }

  encontrosDaHora = GeradorDeEncontros.gerarTresCartasDaHora(
    cicloDeDias.horaAtual,
    cicloDeDias.obterPeriodo(),
  );

  if (tituloArena) tituloArena.textContent = modo.titulo;
  renderizarHUD();
  renderizarTabuleiro();
  mostrarEncontrosDaHora();
  mostrarTela(telaArena);
  void garantirCatalogoItens();
}

function avancarHoraAtual(): void {
  if (!jogadorAtual || !cicloDeDias || combateEmAndamento) return;

  if (combateConfigAtual?.ehDuelo1v1) {
    combateConfigAtual = null;
    mostrarTela(telaCadastroDuelo);
    return;
  }

  if (modoSelecionado?.tipo === 'SOBREVIVENCIA') {
    jogadorAtual.recuperarVidaParcial(0.25);
  } else {
    jogadorAtual.restaurarVidaTotal();
  }

  const res = cicloDeDias.avancarHora(jogadorAtual, tabuleiroAtual.skills);
  if (res.virouDia && res.resumoViradaDia) {
    animarDeltaOuro(res.resumoViradaDia.totalGanho);
    const jurosTxt =
      res.resumoViradaDia.jurosExtras > 0
        ? ` (+${res.resumoViradaDia.jurosExtras}g juros)`
        : '';
    exibirToast(
      `☀ Novo Dia ${res.diaAtual}! Renda Diária: +${res.resumoViradaDia.rendaBase}g${jurosTxt}.`,
    );
  }

  encontrosDaHora = GeradorDeEncontros.gerarTresCartasDaHora(res.horaAtual, res.periodo);
  combateConfigAtual = null;
  renderizarHUD();
  renderizarTabuleiro();
  mostrarEncontrosDaHora();
}

function voltarParaMenuModos(): void {
  pararLoopTicks();
  modoSelecionado = null;
  personagemPreSelecionado = null;
  classeAtual = null;
  jogadorAtual = null;
  cicloDeDias = null;
  combateConfigAtual = null;
  tabuleiroAtual.limpar();

  if (btnIniciarModo) btnIniciarModo.disabled = true;
  if (btnConfirmarPersonagem) btnConfirmarPersonagem.disabled = true;
  sincronizarAtmosferaDiaNoite();
  renderizarCartasDeModos();
  mostrarTela(telaModos);
}

// ===========================================================================
// Listeners de Eventos da Interface
// ===========================================================================

btnIniciarModo?.addEventListener('click', () => {
  if (!modoSelecionado) {
    exibirToast('Selecione uma das 3 cartas de modo antes de continuar.', true);
    return;
  }
  if (modoSelecionado.tipo === 'DUELO') {
    inicializarCadastroDuelo();
    mostrarTela(telaCadastroDuelo);
  } else if (modoSelecionado.tipo === 'SOBREVIVENCIA') {
    personagemPreSelecionado = null;
    if (btnConfirmarPersonagem) btnConfirmarPersonagem.disabled = true;
    renderizarEscolhaPersonagens();
    mostrarTela(telaEscolhaPersonagem);
  } else {
    if (subtituloPersonalizacao) {
      subtituloPersonalizacao.textContent = `${modoSelecionado.titulo} — Escolha nome e classe do seu herói.`;
    }
    mostrarTela(telaPersonalizacao);
  }
});

selectClasse?.addEventListener('change', () => {
  const val = selectClasse.value as ClasseDisponivel | '';
  const info = CLASSES_DISPONIVEIS.find((c) => c.valor === val);
  if (!previewClasseBox) return;
  if (!info) {
    previewClasseBox.hidden = true;
    return;
  }
  const prev = criarPersonagem(info.valor, 'preview', 'Preview');
  previewClasseBox.textContent = `${info.resumo} | Vida ${prev.vidaMaxima} • Atq ${prev.ataque} • Def ${prev.defesa} • Haste ${prev.aceleracao}`;
  previewClasseBox.hidden = false;
});

formPersonalizacao?.addEventListener('submit', (ev) => {
  ev.preventDefault();
  if (!modoSelecionado) return;
  const nome = inputNome?.value.trim() ?? '';
  const classe = selectClasse?.value as ClasseDisponivel | '';
  if (!nome || !classe) {
    exibirToast('Informe o nome e a classe do personagem.', true);
    return;
  }
  try {
    const p = criarPersonagem(classe, `jogador-${Date.now()}`, nome);
    iniciarPartidaNaArena(p, classe, modoSelecionado);
  } catch (erro) {
    exibirToast(erro instanceof Error ? erro.message : 'Erro ao criar personagem.', true);
  }
});

formCadastroDuelo?.addEventListener('submit', (ev) => {
  ev.preventDefault();
  const nome = dueloNomeInput?.value.trim() ?? '';
  const classe = (dueloClasseSelect?.value ?? 'BARBARO') as ClasseDisponivel;
  try {
    if (!nome) throw new Error('Digite um nome para cadastrar o lutador.');
    const novo = criarPersonagem(classe, `duelo-${Date.now()}`, nome);
    registroDuelo.cadastrar(novo);
    if (dueloNomeInput) dueloNomeInput.value = '';
    renderizarCadastradosDuelo();
    exibirToast(`Lutador "${novo.nome}" (${novo.classe}) cadastrado!`);
  } catch (erro) {
    exibirToast(erro instanceof Error ? erro.message : 'Erro no cadastro.', true);
  }
});

btnIniciarDuelo1v1?.addEventListener('click', () => {
  void (async () => {
    try {
      await garantirCatalogoItens();
      const idA = dueloSelectA?.value ?? '';
      const idB = dueloSelectB?.value ?? '';
      const lutadorA = registroDuelo.buscarPorId(idA);
      const lutadorB = registroDuelo.buscarPorId(idB);
      lutadorA.restaurarVidaTotal();
      lutadorB.restaurarVidaTotal();

      // Valida usando a classe de domínio ModoDuelo (lança BatalhaInvalidaError se iguais)
      const validadorDuelo = new ModoDuelo(lutadorA, lutadorB);
      validadorDuelo.iniciarBatalha();

      const classeA = classeTextoParaEnum(lutadorA.classe);
      jogadorAtual = lutadorA;
      classeAtual = classeA;
      cicloDeDias = new CicloDeDias(5, 5, 6);
      tabuleiroAtual = new Tabuleiro(10);

      for (const item of catalogoItens.sortearItens(3, MAPA_CLASSE_ITEM[classeA])) {
        tabuleiroAtual.adquirirItem(item, false);
      }
      const skillA = CatalogoSkills.sortearSkills(1)[0];
      if (skillA) tabuleiroAtual.adicionarOuPromoverSkill(skillA, lutadorA);

      if (tituloArena) tituloArena.textContent = 'Modo Duelo 1v1';
      renderizarHUD();
      renderizarTabuleiro();
      mostrarTela(telaArena);

      prepararCombateDireto(lutadorB, {
        titulo: `⚔ Duelo 1v1: ${lutadorA.nome} vs ${lutadorB.nome}`,
        raridadeRecompensa: 'Ouro',
        recompensaOuro: 0,
        concedeSkill: false,
        ehFantasmaPvP: false,
        ehDuelo1v1: true,
        skillsInimigo: CatalogoSkills.sortearSkills(1),
      });
    } catch (erro) {
      exibirToast(erro instanceof Error ? erro.message : 'Erro ao iniciar duelo.', true);
    }
  })();
});

btnConfirmarPersonagem?.addEventListener('click', () => {
  if (!modoSelecionado || !personagemPreSelecionado) return;
  try {
    const p = criarPersonagem(
      personagemPreSelecionado.classe,
      `${personagemPreSelecionado.id}-${Date.now()}`,
      personagemPreSelecionado.nome,
    );
    iniciarPartidaNaArena(p, personagemPreSelecionado.classe, modoSelecionado);
  } catch (erro) {
    exibirToast(erro instanceof Error ? erro.message : 'Erro ao iniciar Sobrevivência.', true);
  }
});

btnRerollLoja?.addEventListener('click', () => {
  if (!jogadorAtual || !lojistaAberto || !classeAtual) return;
  try {
    const custo = sistemaOuro.pagarReroll(jogadorAtual, lojistaAberto.custoReroll);
    animarDeltaOuro(-custo);
    if (lojistaAberto.vendeSkills) {
      ofertasSkillsAtual = lojistaAberto.gerarOfertasSkills(tabuleiroAtual.skills.map((s) => s.id));
    } else {
      ofertasLojistaAtual = lojistaAberto.gerarOfertasItens(
        catalogoItens,
        MAPA_CLASSE_ITEM[classeAtual],
      );
    }
    renderizarHUD();
    renderizarVitrineLojista();
  } catch (erro) {
    exibirToast(erro instanceof Error ? erro.message : 'Ouro insuficiente para Reroll.', true);
  }
});

btnSairLoja?.addEventListener('click', avancarHoraAtual);
btnFecharEvento?.addEventListener('click', avancarHoraAtual);
btnPassarRodada?.addEventListener('click', avancarHoraAtual);
btnIniciarCombate?.addEventListener('click', iniciarCombatePorTicks);
btnConcluirCombate?.addEventListener('click', avancarHoraAtual);

btnVelocidade?.addEventListener('click', () => {
  velocidadeCombate = velocidadeCombate === 1 ? 2 : 1;
  if (btnVelocidade) btnVelocidade.textContent = `Vel: ${velocidadeCombate}x`;
});

caixaBau?.addEventListener('click', () => {
  if (combateEmAndamento) return;
  if (painelBau && !painelBau.hidden) {
    mostrarPainelSuperior(lojistaAberto ? painelLojaAberta : painelLojistas);
  } else {
    renderizarPainelBau();
    mostrarPainelSuperior(painelBau);
  }
});

btnFecharBau?.addEventListener('click', () => {
  mostrarPainelSuperior(lojistaAberto ? painelLojaAberta : painelLojistas);
});

btnFantasmaIo?.addEventListener('click', () => {
  if (combateEmAndamento) return;
  mostrarPainelSuperior(painelFantasmasIo);
});

btnFecharFantasmas?.addEventListener('click', () => {
  mostrarPainelSuperior(lojistaAberto ? painelLojaAberta : painelLojistas);
});

btnExportarFantasma?.addEventListener('click', () => {
  if (!jogadorAtual || !textareaFantasma) return;
  const snap = jogadorAtual.toSnapshot(tabuleiroAtual.serializarItensParaFantasma());
  const codigo = ModoArenaFantasmas.exportarCodigoFantasma(snap);
  textareaFantasma.value = codigo;
  exibirToast('👻 Código Base64 da sua build gerado! Copie e compartilhe.');
});

btnImportarFantasma?.addEventListener('click', () => {
  void (async () => {
    try {
      await garantirCatalogoItens();
      const codigo = textareaFantasma?.value ?? '';
      const snap = ModoArenaFantasmas.importarCodigoFantasma(codigo);
      const ghost = reconstruirFantasmaDeSnapshot(snap);
      prepararCombateDireto(
        ghost.personagem,
        {
          titulo: `👻 Fantasma Importado: ${ghost.personagem.nome}`,
          raridadeRecompensa: 'Ouro',
          recompensaOuro: 5,
          concedeSkill: false,
          ehFantasmaPvP: true,
          skillsInimigo: ghost.skills,
        },
        ghost.itens,
      );
      exibirToast(`👻 Fantasma "${ghost.personagem.nome}" importado com sucesso!`);
    } catch (erro) {
      exibirToast(erro instanceof Error ? erro.message : 'Fantasma inválido.', true);
    }
  })();
});

// Atalho tecla [E] para vender o item sob o mouse
window.addEventListener('keydown', (ev) => {
  if (ev.key.toLowerCase() !== 'e') return;
  const tag = (ev.target as HTMLElement | null)?.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
  if (!instanciaSobCursor || combateEmAndamento) return;
  ev.preventDefault();
  venderItemPorId(instanciaSobCursor);
});

btnAlternarTema?.addEventListener('click', () => {
  temaForcadoEscuro = !temaForcadoEscuro;
  try {
    localStorage.setItem(CHAVE_TEMA_STORAGE, temaForcadoEscuro ? 'escuro' : 'auto');
  } catch {
    // ignora
  }
  sincronizarAtmosferaDiaNoite();
});

btnVoltarPersonalizacao?.addEventListener('click', voltarParaMenuModos);
btnVoltarDuelo?.addEventListener('click', voltarParaMenuModos);
btnVoltarEscolha?.addEventListener('click', voltarParaMenuModos);
btnTrocarModo?.addEventListener('click', voltarParaMenuModos);

// Inicialização
inicializarTema();
popularSelectsDeClasses();
renderizarCartasDeModos();
mostrarTela(telaModos);
