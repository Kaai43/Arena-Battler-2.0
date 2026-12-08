/**
 * Controlador da interface web (DOM) da Arena de Batalha 2.0.
 *
 * Responsabilidade: renderizar telas, tema, círculos de lojistas, loja aberta,
 * tabuleiro limpo com drag-and-drop fluido (inclusive para o Baú), venda com tecla E
 * e batalha automática por ticks na Rodada 3.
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
  Vampiro,
} from '../models/index.js';
import {
  CatalogoItens,
  CatalogoItensJson,
  CicloDeDias,
  EstadoItemTick,
  ItemNoTabuleiro,
  Loja,
  ModoArenaFantasmas,
  ModoBatalha,
  ModoDuelo,
  ModoSobrevivencia,
  MotorBatalhaTicks,
  Tabuleiro,
  sortearLojas,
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
  readonly fluxo: 'PERSONALIZACAO' | 'ESCOLHA_PERSONAGEM';
  readonly etiquetaFluxo: string;
}

interface OpcaoDeClasse {
  readonly valor: ClasseDisponivel;
  readonly rotulo: string;
}

interface PersonagemPreDefinido {
  readonly id: string;
  readonly nome: string;
  readonly classe: ClasseDisponivel;
  readonly resumo: string;
}

const MODOS_DISPONIVEIS: readonly CartaDeModo[] = [
  {
    tipo: 'DUELO',
    titulo: 'Modo Duelo',
    descricao: 'Combate 1v1 direto entre dois jogadores. A vida é restaurada ao final.',
    fluxo: 'PERSONALIZACAO',
    etiquetaFluxo: 'Personalização (Nome + Classe)',
  },
  {
    tipo: 'SOBREVIVENCIA',
    titulo: 'Modo Sobrevivência',
    descricao: 'Enfrente uma sequência de Fantasmas com vida persistente e ganhe Ouro.',
    fluxo: 'ESCOLHA_PERSONAGEM',
    etiquetaFluxo: 'Escolha de Personagem',
  },
  {
    tipo: 'FANTASMAS',
    titulo: 'Arena de Fantasmas',
    descricao: 'PvP assíncrono contra builds salvas. Vença para ganhar Ouro e salvar seu Fantasma.',
    fluxo: 'PERSONALIZACAO',
    etiquetaFluxo: 'Personalização (Nome + Classe)',
  },
];

const CLASSES_DISPONIVEIS: readonly OpcaoDeClasse[] = [
  { valor: 'BARBARO', rotulo: 'Bárbaro' },
  { valor: 'PALADINO', rotulo: 'Paladino' },
  { valor: 'ARQUEIRO', rotulo: 'Arqueiro' },
  { valor: 'ALQUIMISTA', rotulo: 'Alquimista' },
  { valor: 'INVOCADOR', rotulo: 'Invocador' },
  { valor: 'VAMPIRO', rotulo: 'Vampiro' },
];

const PERSONAGENS_SOBREVIVENCIA: readonly PersonagemPreDefinido[] = [
  { id: 'sobrev-barbaro', nome: 'Kael, o Bárbaro', classe: 'BARBARO', resumo: 'Fúria: mais dano ao perder vida' },
  { id: 'sobrev-paladino', nome: 'Aurelia, a Paladina', classe: 'PALADINO', resumo: 'Reduz dano e converte Ouro em Escudo' },
  { id: 'sobrev-arqueiro', nome: 'Lyra, a Arqueira', classe: 'ARQUEIRO', resumo: 'Alta Aceleração (Haste) e Crítico' },
  { id: 'sobrev-alquimista', nome: 'Vesper, o Alquimista', classe: 'ALQUIMISTA', resumo: 'Poções de Veneno e Queimadura' },
  { id: 'sobrev-invocador', nome: 'Orion, o Invocador', classe: 'INVOCADOR', resumo: 'Dano escala com criaturas ativas' },
  { id: 'sobrev-vampiro', nome: 'Draven, o Vampiro', classe: 'VAMPIRO', resumo: 'Roubo de Vida ao atacar' },
];

const MAPA_CLASSE_ITEM: Readonly<Record<ClasseDisponivel, Exclude<ClasseItem, 'Neutro'>>> = {
  BARBARO: 'Barbaro',
  PALADINO: 'Paladino',
  ARQUEIRO: 'Arqueiro',
  ALQUIMISTA: 'Alquimista',
  INVOCADOR: 'Invocador',
  VAMPIRO: 'Vampiro',
};

const CHAVE_TEMA_STORAGE = 'arena_batalha_tema_v1';
const LARGURA_SLOT_PX = 84;
const GAP_SLOT_PX = 6;
const PASSO_SLOT_PX = LARGURA_SLOT_PX + GAP_SLOT_PX;

const catalogoItens = new CatalogoItens();
let catalogoCarregado = false;

let modoSelecionado: CartaDeModo | null = null;
let personagemPreSelecionado: PersonagemPreDefinido | null = null;
let classeAtual: ClasseDisponivel | null = null;
let jogadorAtual: Personagem | null = null;
let batalhaAtual: ModoBatalha | null = null;
let cicloDeDias: CicloDeDias | null = null;
let tabuleiroAtual: Tabuleiro = new Tabuleiro(10);
let lojistasDaRodada: Loja[] = [];
let lojaAberta: Loja | null = null;
let ofertasDaLoja: Item[] = [];
let instanciaSobCursor: string | null = null;

// Estado de combate por ticks (Rodada 3)
let motorTicksAtual: MotorBatalhaTicks | null = null;
let intervaloTicksId: number | null = null;
let combateEmAndamento = false;
let elementosItensTabuleiro = new Map<string, HTMLElement>();

// Referências dos elementos HTML
const alertaErro = document.getElementById('alerta-erro') as HTMLDivElement | null;
const telaModos = document.getElementById('tela-modos') as HTMLElement | null;
const telaPersonalizacao = document.getElementById('tela-personalizacao') as HTMLElement | null;
const telaEscolhaPersonagem = document.getElementById('tela-escolha-personagem') as HTMLElement | null;
const telaArena = document.getElementById('tela-arena') as HTMLElement | null;

const gradeModos = document.getElementById('grade-modos') as HTMLDivElement | null;
const btnIniciarModo = document.getElementById('btn-iniciar-modo') as HTMLButtonElement | null;
const btnAlternarTema = document.getElementById('btn-alternar-tema') as HTMLButtonElement | null;

const subtituloPersonalizacao = document.getElementById('subtitulo-personalizacao') as HTMLParagraphElement | null;
const formPersonalizacao = document.getElementById('form-personalizacao') as HTMLFormElement | null;
const inputNome = document.getElementById('nome-personagem') as HTMLInputElement | null;
const selectClasse = document.getElementById('classe-personagem') as HTMLSelectElement | null;
const btnVoltarPersonalizacao = document.getElementById('btn-voltar-personalizacao') as HTMLButtonElement | null;

const gradePersonagens = document.getElementById('grade-personagens') as HTMLDivElement | null;
const btnVoltarEscolha = document.getElementById('btn-voltar-escolha') as HTMLButtonElement | null;
const btnConfirmarPersonagem = document.getElementById('btn-confirmar-personagem') as HTMLButtonElement | null;

const tituloArena = document.getElementById('titulo-arena') as HTMLHeadingElement | null;
const resumoArena = document.getElementById('resumo-arena') as HTMLParagraphElement | null;
const badgeDia = document.getElementById('badge-dia') as HTMLSpanElement | null;
const badgeRound = document.getElementById('badge-round') as HTMLSpanElement | null;
const badgeIncome = document.getElementById('badge-income') as HTMLSpanElement | null;
const btnPassarRodada = document.getElementById('btn-passar-rodada') as HTMLButtonElement | null;
const btnTrocarModo = document.getElementById('btn-trocar-modo') as HTMLButtonElement | null;

const painelLojistas = document.getElementById('painel-lojistas') as HTMLDivElement | null;
const gradeLojistas = document.getElementById('grade-lojistas') as HTMLDivElement | null;
const painelLojaAberta = document.getElementById('painel-loja-aberta') as HTMLDivElement | null;
const tituloLojaAberta = document.getElementById('titulo-loja-aberta') as HTMLHeadingElement | null;
const subtituloLojaAberta = document.getElementById('subtitulo-loja-aberta') as HTMLParagraphElement | null;
const btnSairLoja = document.getElementById('btn-sair-loja') as HTMLButtonElement | null;
const gradeItens = document.getElementById('grade-itens') as HTMLDivElement | null;

const painelCombateTicks = document.getElementById('painel-combate-ticks') as HTMLDivElement | null;
const tituloCombate = document.getElementById('titulo-combate') as HTMLHeadingElement | null;
const subtituloCombate = document.getElementById('subtitulo-combate') as HTMLParagraphElement | null;
const btnIniciarCombate = document.getElementById('btn-iniciar-combate') as HTMLButtonElement | null;
const btnConcluirCombate = document.getElementById('btn-concluir-combate') as HTMLButtonElement | null;
const nomeOponente = document.getElementById('nome-oponente') as HTMLElement | null;
const statusOponente = document.getElementById('status-oponente') as HTMLElement | null;
const barraVidaOponente = document.getElementById('barra-vida-oponente') as HTMLDivElement | null;
const textoVidaOponente = document.getElementById('texto-vida-oponente') as HTMLSpanElement | null;
const itensOponenteEl = document.getElementById('itens-oponente') as HTMLDivElement | null;
const logCombateTicks = document.getElementById('log-combate-ticks') as HTMLUListElement | null;

const painelBau = document.getElementById('painel-bau') as HTMLDivElement | null;
const btnFecharBau = document.getElementById('btn-fechar-bau') as HTMLButtonElement | null;
const listaItensBau = document.getElementById('lista-itens-bau') as HTMLDivElement | null;

const infoTabuleiro = document.getElementById('info-tabuleiro') as HTMLParagraphElement | null;
const retanguloArena = document.getElementById('retangulo-arena') as HTMLDivElement | null;
const caixaBau = document.getElementById('caixa-bau') as HTMLButtonElement | null;
const contadorBau = document.getElementById('contador-bau') as HTMLElement | null;
const barraVidaJogador = document.getElementById('barra-vida-jogador') as HTMLDivElement | null;
const textoVidaJogador = document.getElementById('texto-vida-jogador') as HTMLSpanElement | null;
const incomeGoldBox = document.getElementById('income-gold-box') as HTMLSpanElement | null;
const valorGold = document.getElementById('valor-gold') as HTMLElement | null;

/** Aplica o tema escolhido ('claro' ou 'escuro') no corpo da página e atualiza o botão. */
function aplicarTema(escuro: boolean): void {
  document.body.classList.toggle('tema-escuro', escuro);
  if (btnAlternarTema) {
    btnAlternarTema.textContent = escuro ? 'Tema: Escuro' : 'Tema: Claro';
  }
  try {
    localStorage.setItem(CHAVE_TEMA_STORAGE, escuro ? 'escuro' : 'claro');
  } catch {
    // Ignora caso localStorage esteja indisponível
  }
}

/** Restaura o tema salvo anteriormente no navegador. */
function inicializarTema(): void {
  let escuro = false;
  try {
    escuro = localStorage.getItem(CHAVE_TEMA_STORAGE) === 'escuro';
  } catch {
    escuro = false;
  }
  aplicarTema(escuro);
}

/** Exibe mensagens de erro vindas das exceções de domínio ou validação na tela. */
function exibirErro(mensagem: string): void {
  if (!alertaErro) return;
  alertaErro.textContent = mensagem;
  alertaErro.hidden = false;
}

/** Oculta o alerta de erro atual. */
function limparErro(): void {
  if (!alertaErro) return;
  alertaErro.textContent = '';
  alertaErro.hidden = true;
}

/** Alterna qual seção (etapa do fluxo) fica visível na tela. */
function mostrarTela(ativa: HTMLElement | null): void {
  const telas = [telaModos, telaPersonalizacao, telaEscolhaPersonagem, telaArena];
  for (const tela of telas) {
    if (tela) {
      tela.hidden = tela !== ativa;
    }
  }
  document.body.classList.toggle('modo-batalha-ativo', ativa === telaArena);
}

/** Oculta todos os painéis superiores da arena e exibe apenas o informado. */
function mostrarPainelSuperior(ativo: HTMLElement | null): void {
  const paineis = [painelLojistas, painelLojaAberta, painelCombateTicks, painelBau];
  for (const painel of paineis) {
    if (painel) {
      painel.hidden = painel !== ativo;
    }
  }
}

/** Interrompe o loop de ticks caso haja uma batalha em andamento. */
function pararLoopTicks(): void {
  if (intervaloTicksId !== null) {
    window.clearInterval(intervaloTicksId);
    intervaloTicksId = null;
  }
  combateEmAndamento = false;
}

/** Fábrica de interface: instancia a subclasse concreta de Personagem conforme a classe escolhida. */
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

/** Carrega `itens_catalogo.json` uma única vez e popula o `CatalogoItens`. */
async function garantirCatalogoItens(): Promise<void> {
  if (catalogoCarregado) return;
  const resposta = await fetch('./itens_catalogo.json');
  if (!resposta.ok) {
    throw new Error('Não foi possível carregar o catálogo de itens (itens_catalogo.json).');
  }
  const dados = (await resposta.json()) as CatalogoItensJson;
  catalogoItens.carregarDeJson(dados);
  catalogoCarregado = true;
}

/** Preenche o `<select>` de classes da tela de personalização. */
function popularSelectClasses(): void {
  if (!selectClasse) return;
  for (const classe of CLASSES_DISPONIVEIS) {
    const option = document.createElement('option');
    option.value = classe.valor;
    option.textContent = classe.rotulo;
    selectClasse.appendChild(option);
  }
}

/** Renderiza as 3 cartas iniciais de modo lado a lado (Duelo, Sobrevivência, Arena de Fantasmas). */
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
      limparErro();
      modoSelecionado = modo;
      if (btnIniciarModo) {
        btnIniciarModo.disabled = false;
      }
      renderizarCartasDeModos();
    });

    gradeModos.appendChild(botao);
  }
}

/** Renderiza a grade de personagens pré-definidos para o Modo Sobrevivência. */
function renderizarEscolhaPersonagens(): void {
  if (!gradePersonagens) return;
  gradePersonagens.innerHTML = '';

  for (const preset of PERSONAGENS_SOBREVIVENCIA) {
    const instanciaPreview = criarPersonagem(preset.classe, preset.id, preset.nome);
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
    stats.textContent = `Vida ${instanciaPreview.vidaMaxima} • Atq ${instanciaPreview.ataque} • Def ${instanciaPreview.defesa} • Haste ${instanciaPreview.aceleracao} • Ouro ${instanciaPreview.ouro}`;

    botao.append(titulo, resumo, stats);
    botao.addEventListener('click', () => {
      limparErro();
      personagemPreSelecionado = preset;
      if (btnConfirmarPersonagem) {
        btnConfirmarPersonagem.disabled = false;
      }
      renderizarEscolhaPersonagens();
    });

    gradePersonagens.appendChild(botao);
  }
}

/** Atualiza a barra de vida do jogador acima do meio círculo. */
function atualizarBarraVidaJogador(): void {
  if (!jogadorAtual) return;
  const pct = Math.max(0, Math.min(100, (jogadorAtual.vida / jogadorAtual.vidaMaxima) * 100));
  if (barraVidaJogador) {
    barraVidaJogador.style.width = `${pct}%`;
  }
  if (textoVidaJogador) {
    const sufixoEscudo = jogadorAtual.escudo > 0 ? ` (+${jogadorAtual.escudo} Escudo)` : '';
    textoVidaJogador.textContent = `${jogadorAtual.vida} / ${jogadorAtual.vidaMaxima}${sufixoEscudo}`;
  }
}

/** Atualiza na tela o indicador de Dia, Round, Income, Gold, Baú e barra de vida. */
function renderizarEstadoCicloEOuro(): void {
  if (!jogadorAtual || !cicloDeDias) return;

  if (valorGold) {
    valorGold.textContent = String(jogadorAtual.ouro);
  }
  if (incomeGoldBox) {
    incomeGoldBox.textContent = `+${cicloDeDias.incomePorRound}`;
  }
  if (contadorBau) {
    const qtd = tabuleiroAtual.inventarioBau.length;
    contadorBau.textContent = qtd === 1 ? '1 item' : `${qtd} itens`;
  }
  if (badgeDia) {
    badgeDia.textContent = `Dia ${cicloDeDias.diaAtual}`;
  }
  if (badgeRound) {
    const tipo = cicloDeDias.obterTipoDeRound();
    const rotulo = cicloDeDias.roundAtual === 3 ? 'PvP / Batalha' : cicloDeDias.obterRotuloTipoRound(tipo);
    badgeRound.textContent = `Round ${cicloDeDias.roundAtual}/${cicloDeDias.roundsPorDia} — ${rotulo}`;
    badgeRound.className = 'badge-ciclo';
    if (cicloDeDias.roundAtual === 3 || tipo === 'PVP') {
      badgeRound.classList.add('round-pvp');
    }
  }
  if (badgeIncome) {
    badgeIncome.textContent = `+${cicloDeDias.incomePorRound} Ouro/rodada`;
  }

  atualizarBarraVidaJogador();
}

/** Exibe os círculos clicáveis dos lojistas acima do tabuleiro (nome no meio, o que vende embaixo). */
function mostrarPainelLojistas(): void {
  lojaAberta = null;
  ofertasDaLoja = [];
  mostrarPainelSuperior(painelLojistas);
  renderizarCirculosLojistas();
}

/** Renderiza os círculos dos lojistas sorteados para a rodada. */
function renderizarCirculosLojistas(): void {
  if (!gradeLojistas) return;
  gradeLojistas.innerHTML = '';

  for (const loja of lojistasDaRodada) {
    const circulo = document.createElement('button');
    circulo.type = 'button';
    circulo.className = 'circulo-lojista';
    circulo.title = loja.descricao;

    const nome = document.createElement('span');
    nome.className = 'circulo-lojista-nome';
    nome.textContent = loja.nomeLojista;

    const vende = document.createElement('span');
    vende.className = 'circulo-lojista-vende';
    vende.textContent = loja.oQueVende;

    circulo.append(nome, vende);
    circulo.addEventListener('click', () => {
      void abrirLoja(loja);
    });

    gradeLojistas.appendChild(circulo);
  }
}

/** Abre a loja do lojista clicado e gera até 3 ofertas compatíveis com a especialidade dele. */
async function abrirLoja(loja: Loja): Promise<void> {
  limparErro();
  try {
    await garantirCatalogoItens();
    lojaAberta = loja;
    const classeFiltro = classeAtual ? MAPA_CLASSE_ITEM[classeAtual] : undefined;
    ofertasDaLoja = loja.gerarOfertas(catalogoItens, 3, classeFiltro);

    if (tituloLojaAberta) {
      tituloLojaAberta.textContent = `${loja.nomeLojista} — ${loja.nome}`;
    }
    if (subtituloLojaAberta) {
      subtituloLojaAberta.textContent = loja.descricao;
    }

    mostrarPainelSuperior(painelLojaAberta);
    renderizarOfertasDaLoja();
  } catch (erro) {
    const mensagem = erro instanceof Error ? erro.message : 'Erro ao abrir loja.';
    exibirErro(mensagem);
  }
}

/** Renderiza os 3 itens da loja aberta (topo: nome, meio: descrição + tamanho, embaixo: efeito + Comprar). */
function renderizarOfertasDaLoja(): void {
  if (!gradeItens) return;
  gradeItens.innerHTML = '';

  if (ofertasDaLoja.length === 0) {
    const aviso = document.createElement('p');
    aviso.className = 'texto-suave';
    aviso.textContent = 'Todos os itens desta loja já foram comprados.';
    gradeItens.appendChild(aviso);
    return;
  }

  for (const item of ofertasDaLoja) {
    const card = document.createElement('article');
    card.className = 'carta-item';

    const topo = document.createElement('h3');
    topo.className = 'carta-item-topo';
    topo.textContent = item.nome;

    const meio = document.createElement('p');
    meio.className = 'carta-item-meio';
    meio.textContent = item.obterDescricao();

    const embaixo = document.createElement('div');
    embaixo.className = 'carta-item-efeito';
    embaixo.textContent = item.efeito;

    const btnComprar = document.createElement('button');
    btnComprar.type = 'button';
    btnComprar.className = 'btn-comprar-item';
    btnComprar.textContent = `Comprar (${item.custoOuro} Gold)`;
    btnComprar.addEventListener('click', () => comprarItemDaLoja(item));

    card.append(topo, meio, embaixo, btnComprar);
    gradeItens.appendChild(card);
  }
}

/** Compra o item da loja aberta, desconta Gold e posiciona no Tabuleiro conforme seu tamanho. */
function comprarItemDaLoja(item: Item): void {
  limparErro();
  if (!jogadorAtual || !lojaAberta) return;

  try {
    if (tabuleiroAtual.encontrarPosicaoLivre(item.tamanhoEspacos) === null) {
      throw new Error(
        `Sem espaço livre no tabuleiro para "${item.nome}" (${item.tamanhoEspacos} espaço(s)).`,
      );
    }

    lojaAberta.comprarItem(jogadorAtual, item);
    tabuleiroAtual.adicionarItem(item);
    ofertasDaLoja = ofertasDaLoja.filter((oferta) => oferta.id !== item.id);

    renderizarEstadoCicloEOuro();
    renderizarOfertasDaLoja();
    renderizarTabuleiro();
  } catch (erro) {
    const mensagem = erro instanceof Error ? erro.message : 'Erro ao comprar item.';
    exibirErro(mensagem);
  }
}

/** Renderiza os itens guardados no Baú com opção de Equipar ou Vender [E]. */
function renderizarPainelBau(): void {
  if (!listaItensBau) return;
  listaItensBau.innerHTML = '';

  const itensBau = tabuleiroAtual.inventarioBau;
  if (itensBau.length === 0) {
    const vazio = document.createElement('p');
    vazio.className = 'texto-suave';
    vazio.textContent = 'Baú vazio. Arraste um item do tabuleiro até o Baú para guardar.';
    listaItensBau.appendChild(vazio);
    return;
  }

  for (const entrada of itensBau) {
    const card = document.createElement('div');
    card.className = 'card-item-bau';

    card.addEventListener('pointerenter', () => {
      instanciaSobCursor = entrada.instanciaId;
    });
    card.addEventListener('pointerleave', () => {
      if (instanciaSobCursor === entrada.instanciaId) {
        instanciaSobCursor = null;
      }
    });

    const titulo = document.createElement('strong');
    titulo.textContent = entrada.item.nome;

    const desc = document.createElement('span');
    desc.className = 'texto-suave';
    desc.textContent = `${entrada.item.tamanhoEspacos} esp. • Venda: +${Tabuleiro.calcularValorVenda(entrada.item)} Gold`;

    const acoes = document.createElement('div');
    acoes.className = 'acoes-bau';

    const btnEquipar = document.createElement('button');
    btnEquipar.type = 'button';
    btnEquipar.className = 'btn-primario';
    btnEquipar.textContent = 'Equipar';
    btnEquipar.addEventListener('click', () => {
      limparErro();
      try {
        tabuleiroAtual.equiparDoBau(entrada.instanciaId);
        renderizarEstadoCicloEOuro();
        renderizarTabuleiro();
        renderizarPainelBau();
      } catch (erro) {
        exibirErro(erro instanceof Error ? erro.message : 'Não foi possível equipar o item.');
      }
    });

    const btnVender = document.createElement('button');
    btnVender.type = 'button';
    btnVender.className = 'btn-secundario';
    btnVender.textContent = 'Vender [E]';
    btnVender.addEventListener('click', () => venderItemPorId(entrada.instanciaId));

    acoes.append(btnEquipar, btnVender);
    card.append(titulo, desc, acoes);
    listaItensBau.appendChild(card);
  }
}

/** Vende o item informado (seja do tabuleiro ou do Baú) e atualiza o saldo de Gold. */
function venderItemPorId(instanciaId: string): void {
  if (!jogadorAtual || combateEmAndamento) return;
  limparErro();

  const resultado = tabuleiroAtual.venderItem(instanciaId, jogadorAtual);
  if (!resultado) return;

  if (instanciaSobCursor === instanciaId) {
    instanciaSobCursor = null;
  }

  renderizarEstadoCicloEOuro();
  renderizarTabuleiro();
  if (painelBau && !painelBau.hidden) {
    renderizarPainelBau();
  }
  if (infoTabuleiro) {
    infoTabuleiro.textContent = `Vendido "${resultado.item.nome}" por +${resultado.ouroGanho} Gold!`;
  }
}

/** Verifica se um ponto `(clientX, clientY)` está sobre o botão do Baú. */
function ponteiroSobreOBau(clientX: number, clientY: number): boolean {
  if (!caixaBau) return false;
  const rect = caixaBau.getBoundingClientRect();
  return (
    clientX >= rect.left &&
    clientX <= rect.right &&
    clientY >= rect.top &&
    clientY <= rect.bottom
  );
}

/**
 * Renderiza o retângulo do tabuleiro LIMPO (sem quadradinhos tracejados) com itens
 * proporcionais (1, 2 ou 3 espaços) e drag-and-drop fluido para reorganizar ou guardar no Baú.
 */
function renderizarTabuleiro(): void {
  if (!retanguloArena) return;
  retanguloArena.innerHTML = '';
  elementosItensTabuleiro = new Map<string, HTMLElement>();

  const ocupados = tabuleiroAtual.espacosOcupados;
  if (infoTabuleiro) {
    infoTabuleiro.textContent =
      ocupados === 0
        ? `Tabuleiro (0/${tabuleiroAtual.capacidadeEspacos} espaços) • Clique em um lojista acima para comprar itens.`
        : `Tabuleiro (${ocupados}/${tabuleiroAtual.capacidadeEspacos} espaços) • Arraste para mover ou solte no Baú • Passe o mouse e aperte [E] para vender.`;
  }

  const trilha = document.createElement('div');
  trilha.className = 'trilha-slots';

  const preview = document.createElement('div');
  preview.className = 'preview-slot';
  preview.hidden = true;
  trilha.appendChild(preview);

  for (const entrada of tabuleiroAtual.itens) {
    const card = criarElementoItemNoTabuleiro(entrada, trilha, preview);
    elementosItensTabuleiro.set(entrada.instanciaId, card);
    trilha.appendChild(card);
  }

  retanguloArena.appendChild(trilha);
}

/**
 * Cria o elemento visual de um item no tabuleiro com barra de recarga (para ticks),
 * hover para venda com tecla `E` e arraste fluido para reorganizar ou soltar no Baú.
 */
function criarElementoItemNoTabuleiro(
  entrada: ItemNoTabuleiro,
  trilha: HTMLElement,
  preview: HTMLElement,
): HTMLElement {
  const el = document.createElement('div');
  el.className = `item-tabuleiro tamanho-${entrada.item.tamanhoEspacos}`;
  el.style.left = `${entrada.posicaoInicio * PASSO_SLOT_PX}px`;
  el.title = `${entrada.item.nome} (${entrada.item.tamanhoEspacos} esp.) — [E] Vender (+${Tabuleiro.calcularValorVenda(entrada.item)} Gold)\n${entrada.item.efeito}`;

  const nome = document.createElement('div');
  nome.className = 'item-tab-nome';
  nome.textContent = entrada.item.nome;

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
  el.append(nome, meta, rodape);

  el.addEventListener('pointerenter', () => {
    instanciaSobCursor = entrada.instanciaId;
  });
  el.addEventListener('pointerleave', () => {
    if (instanciaSobCursor === entrada.instanciaId) {
      instanciaSobCursor = null;
    }
  });

  el.addEventListener('pointerdown', (eventoInicio) => {
    if (combateEmAndamento) return;
    eventoInicio.preventDefault();
    el.setPointerCapture(eventoInicio.pointerId);
    instanciaSobCursor = entrada.instanciaId;

    const inicioX = eventoInicio.clientX;
    const inicioY = eventoInicio.clientY;
    const leftInicialPx = entrada.posicaoInicio * PASSO_SLOT_PX;
    const larguraItemPx =
      entrada.item.tamanhoEspacos * LARGURA_SLOT_PX +
      (entrada.item.tamanhoEspacos - 1) * GAP_SLOT_PX;

    el.classList.add('arrastando');
    preview.hidden = false;
    preview.style.width = `${larguraItemPx}px`;
    preview.style.left = `${leftInicialPx}px`;

    const aoMover = (eventoMove: PointerEvent): void => {
      const dx = eventoMove.clientX - inicioX;
      const dy = eventoMove.clientY - inicioY;
      el.style.transform = `translate3d(${dx}px, ${dy}px, 0) scale(1.04)`;

      const sobreBau = ponteiroSobreOBau(eventoMove.clientX, eventoMove.clientY);
      caixaBau?.classList.toggle('alvo-soltar', sobreBau);
      preview.hidden = sobreBau;

      if (!sobreBau) {
        const novaLeftAprox = leftInicialPx + dx;
        const slotAlvo = Math.max(
          0,
          Math.min(
            tabuleiroAtual.capacidadeEspacos - entrada.item.tamanhoEspacos,
            Math.round(novaLeftAprox / PASSO_SLOT_PX),
          ),
        );

        if (slotAlvo !== entrada.posicaoInicio) {
          const moveu = tabuleiroAtual.moverItemPara(entrada.instanciaId, slotAlvo);
          if (moveu) {
            preview.style.left = `${entrada.posicaoInicio * PASSO_SLOT_PX}px`;
            for (const outro of tabuleiroAtual.itens) {
              if (outro.instanciaId === entrada.instanciaId) continue;
              const outroEl = elementosItensTabuleiro.get(outro.instanciaId);
              if (outroEl) {
                outroEl.style.left = `${outro.posicaoInicio * PASSO_SLOT_PX}px`;
              }
            }
          }
        }
      }
    };

    const aoSoltar = (eventoFim: PointerEvent): void => {
      el.removeEventListener('pointermove', aoMover);
      el.removeEventListener('pointerup', aoSoltar);
      el.removeEventListener('pointercancel', aoSoltar);
      caixaBau?.classList.remove('alvo-soltar');

      el.classList.remove('arrastando');
      el.style.transform = '';
      preview.hidden = true;

      if (ponteiroSobreOBau(eventoFim.clientX, eventoFim.clientY)) {
        tabuleiroAtual.moverParaBau(entrada.instanciaId);
        renderizarEstadoCicloEOuro();
        renderizarTabuleiro();
        if (painelBau && !painelBau.hidden) {
          renderizarPainelBau();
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

/** Prepara a batalha por ticks da Rodada 3 (PvP contra um adversário equipado com itens). */
async function prepararBatalhaRodada3(): Promise<void> {
  if (!jogadorAtual) return;
  limparErro();
  pararLoopTicks();

  try {
    await garantirCatalogoItens();
    const rival = new Paladino(`rival-r3-${Date.now()}`, 'Rival da Arena (PvP)');
    const itensSorteadosRival = catalogoItens.sortearItens(3, 'Paladino').map((item, idx) => ({
      instanciaId: `rival-item-${idx}`,
      item,
    }));

    motorTicksAtual = new MotorBatalhaTicks(
      jogadorAtual,
      tabuleiroAtual.itens,
      rival,
      itensSorteadosRival,
      45,
    );

    if (tituloCombate) {
      tituloCombate.textContent = `Rodada 3 — Batalha PvP por Ticks`;
    }
    if (subtituloCombate) {
      subtituloCombate.textContent =
        'Os itens reduzem o tempo de recarga a cada tick e disparam automaticamente ao zerar.';
    }
    if (nomeOponente) {
      nomeOponente.textContent = `${rival.nome} (${rival.classe})`;
    }
    if (btnIniciarCombate) {
      btnIniciarCombate.hidden = false;
      btnIniciarCombate.disabled = false;
    }
    if (btnConcluirCombate) {
      btnConcluirCombate.hidden = true;
    }
    if (logCombateTicks) {
      logCombateTicks.innerHTML = '<li>Clique em "Iniciar Batalha" para começar os ticks.</li>';
    }

    atualizarUICombateTicks(motorTicksAtual.itensJogador, motorTicksAtual.itensInimigo);
    mostrarPainelSuperior(painelCombateTicks);
  } catch (erro) {
    exibirErro(erro instanceof Error ? erro.message : 'Erro ao preparar batalha por ticks.');
  }
}

/** Atualiza barras de vida e recargas (cooldown) de todos os itens durante o combate por ticks. */
function atualizarUICombateTicks(
  itensJogador: readonly EstadoItemTick[],
  itensInimigo: readonly EstadoItemTick[],
): void {
  if (!motorTicksAtual) return;

  const inimigo = motorTicksAtual.inimigo;
  const pctInimigo = Math.max(0, Math.min(100, (inimigo.vida / inimigo.vidaMaxima) * 100));
  if (barraVidaOponente) {
    barraVidaOponente.style.width = `${pctInimigo}%`;
  }
  if (textoVidaOponente) {
    const escudoTxt = inimigo.escudo > 0 ? ` (+${inimigo.escudo} Escudo)` : '';
    textoVidaOponente.textContent = `${inimigo.vida} / ${inimigo.vidaMaxima}${escudoTxt}`;
  }
  if (statusOponente) {
    statusOponente.textContent = `Atq ${inimigo.ataque} • Def ${inimigo.defesa} • Haste ${inimigo.aceleracao}`;
  }

  atualizarBarraVidaJogador();

  // Renderiza itens do oponente com barra de recarga
  if (itensOponenteEl) {
    itensOponenteEl.innerHTML = '';
    for (const est of itensInimigo) {
      const card = document.createElement('div');
      card.className = est.disparouNesteTick ? 'card-item-combate disparando' : 'card-item-combate';

      const topo = document.createElement('strong');
      topo.textContent = est.item.nome;

      const tempo = document.createElement('span');
      tempo.className = 'texto-suave';
      tempo.textContent = `${est.tempoRestante.toFixed(1)}s / ${est.tempoRecarga.toFixed(1)}s`;

      const barra = document.createElement('div');
      barra.className = 'barra-cooldown';
      const fill = document.createElement('div');
      fill.className = 'barra-cooldown-fill';
      const progresso = Math.max(0, Math.min(100, (1 - est.tempoRestante / est.tempoRecarga) * 100));
      fill.style.width = `${progresso}%`;
      barra.appendChild(fill);

      card.append(topo, tempo, barra);
      itensOponenteEl.appendChild(card);
    }
  }

  // Atualiza barras de recarga diretamente nos itens do jogador no tabuleiro
  for (const est of itensJogador) {
    const el = elementosItensTabuleiro.get(est.instanciaId);
    if (!el) continue;

    el.classList.toggle('disparando', est.disparouNesteTick);
    const fill = el.querySelector('[data-role="cd-fill"]') as HTMLElement | null;
    const texto = el.querySelector('[data-role="cd-texto"]') as HTMLElement | null;
    const progresso = Math.max(0, Math.min(100, (1 - est.tempoRestante / est.tempoRecarga) * 100));

    if (fill) fill.style.width = `${progresso}%`;
    if (texto) texto.textContent = `${est.tempoRestante.toFixed(1)}s`;
  }
}

/** Inicia o loop de ticks (100ms) da batalha da Rodada 3. */
function iniciarCombatePorTicks(): void {
  if (!motorTicksAtual || !jogadorAtual || combateEmAndamento) return;
  combateEmAndamento = true;
  if (btnIniciarCombate) btnIniciarCombate.disabled = true;
  if (logCombateTicks) logCombateTicks.innerHTML = '';

  intervaloTicksId = window.setInterval(() => {
    if (!motorTicksAtual || !jogadorAtual) {
      pararLoopTicks();
      return;
    }

    const res = motorTicksAtual.avancarTick(0.1);
    atualizarUICombateTicks(res.itensJogador, res.itensInimigo);

    if (logCombateTicks && res.eventos.length > 0) {
      for (const ev of res.eventos) {
        const li = document.createElement('li');
        li.textContent = ev;
        logCombateTicks.prepend(li);
      }
    }

    if (res.encerrada) {
      pararLoopTicks();
      if (res.vencedor?.id === jogadorAtual.id) {
        jogadorAtual.ganharOuro(4);
        if (logCombateTicks) {
          const li = document.createElement('li');
          li.textContent = 'Recompensa de vitória: +4 Gold!';
          logCombateTicks.prepend(li);
        }
      }
      renderizarEstadoCicloEOuro();
      if (btnIniciarCombate) btnIniciarCombate.hidden = true;
      if (btnConcluirCombate) btnConcluirCombate.hidden = false;
    }
  }, 100);
}

/**
 * Inicializa qualquer modo no Dia 1, Round 1, com Tabuleiro vazio, Baú vazio,
 * 5 de Gold e 3 lojistas clicáveis em círculos acima do retângulo.
 */
function entrarNaArena(
  personagem: Personagem,
  classe: ClasseDisponivel,
  modo: CartaDeModo,
): void {
  limparErro();
  pararLoopTicks();
  jogadorAtual = personagem;
  classeAtual = classe;
  cicloDeDias = new CicloDeDias(5, 3, 6);
  tabuleiroAtual = new Tabuleiro(10);
  lojistasDaRodada = sortearLojas(3);
  motorTicksAtual = null;

  try {
    if (modo.tipo === 'DUELO') {
      const oponente = new Paladino('oponente-duelo', 'Rival do Duelo');
      batalhaAtual = new ModoDuelo(personagem, oponente);
    } else if (modo.tipo === 'SOBREVIVENCIA') {
      const fila = [
        new Arqueiro('fantasma-1', 'Fantasma Explorador'),
        new Vampiro('fantasma-2', 'Fantasma Carmesim'),
      ];
      batalhaAtual = new ModoSobrevivencia(personagem, fila);
    } else {
      const fantasma = new Barbaro('fantasma-arena', 'Fantasma da Arena');
      batalhaAtual = new ModoArenaFantasmas(personagem, fantasma);
    }

    batalhaAtual.iniciarBatalha();

    if (tituloArena) tituloArena.textContent = modo.titulo;
    if (resumoArena) {
      resumoArena.textContent = `${personagem.nome} (${personagem.classe})`;
    }

    renderizarEstadoCicloEOuro();
    mostrarPainelLojistas();
    renderizarTabuleiro();
    mostrarTela(telaArena);
  } catch (erro) {
    const mensagem = erro instanceof Error ? erro.message : 'Erro ao iniciar a batalha.';
    exibirErro(mensagem);
  }
}

/** Avança uma rodada, concede income de ouro e abre a batalha por ticks ao chegar na Rodada 3. */
function avancarRodadaAtual(): void {
  limparErro();
  if (!jogadorAtual || !cicloDeDias || combateEmAndamento) return;

  try {
    jogadorAtual.restaurarVidaTotal();
    const res = cicloDeDias.avancarRound(jogadorAtual);
    renderizarEstadoCicloEOuro();
    renderizarTabuleiro();

    if (res.roundAtual === 3) {
      void prepararBatalhaRodada3();
      return;
    }

    lojistasDaRodada = sortearLojas(3);
    mostrarPainelLojistas();
  } catch (erro) {
    const mensagem = erro instanceof Error ? erro.message : 'Erro ao avançar rodada.';
    exibirErro(mensagem);
  }
}

/** Reseta o estado da partida e retorna para a tela inicial de escolha de 3 modos. */
function voltarParaModos(): void {
  limparErro();
  pararLoopTicks();
  modoSelecionado = null;
  personagemPreSelecionado = null;
  classeAtual = null;
  jogadorAtual = null;
  batalhaAtual = null;
  cicloDeDias = null;
  motorTicksAtual = null;
  tabuleiroAtual.limpar();
  lojistasDaRodada = [];
  lojaAberta = null;
  ofertasDaLoja = [];

  if (btnIniciarModo) btnIniciarModo.disabled = true;
  if (btnConfirmarPersonagem) btnConfirmarPersonagem.disabled = true;
  if (inputNome) inputNome.value = '';
  if (selectClasse) selectClasse.value = '';
  if (valorGold) valorGold.textContent = '0';
  if (contadorBau) contadorBau.textContent = '0 itens';

  renderizarCartasDeModos();
  mostrarTela(telaModos);
}

// Eventos de navegação, combate, Baú e atalho de teclado [E]
btnIniciarModo?.addEventListener('click', () => {
  limparErro();
  if (!modoSelecionado) {
    exibirErro('Selecione uma das 3 cartas de modo antes de continuar.');
    return;
  }

  if (modoSelecionado.fluxo === 'ESCOLHA_PERSONAGEM') {
    personagemPreSelecionado = null;
    if (btnConfirmarPersonagem) btnConfirmarPersonagem.disabled = true;
    renderizarEscolhaPersonagens();
    mostrarTela(telaEscolhaPersonagem);
  } else {
    if (subtituloPersonalizacao) {
      subtituloPersonalizacao.textContent = `${modoSelecionado.titulo} — Escolha o nome e a classe do seu personagem.`;
    }
    mostrarTela(telaPersonalizacao);
  }
});

formPersonalizacao?.addEventListener('submit', (evento) => {
  evento.preventDefault();
  limparErro();

  if (!modoSelecionado) {
    exibirErro('Nenhum modo de batalha selecionado.');
    return;
  }

  const nome = inputNome?.value.trim() ?? '';
  const classe = selectClasse?.value as ClasseDisponivel | '';

  if (!nome) {
    exibirErro('Digite o nome do personagem para continuar.');
    return;
  }
  if (!classe) {
    exibirErro('Selecione uma classe para continuar.');
    return;
  }

  try {
    const personagem = criarPersonagem(classe, `jogador-${Date.now()}`, nome);
    entrarNaArena(personagem, classe, modoSelecionado);
  } catch (erro) {
    const mensagem = erro instanceof Error ? erro.message : 'Erro ao criar personagem.';
    exibirErro(mensagem);
  }
});

btnConfirmarPersonagem?.addEventListener('click', () => {
  limparErro();
  if (!modoSelecionado || !personagemPreSelecionado) {
    exibirErro('Escolha um personagem para iniciar o Modo Sobrevivência.');
    return;
  }

  try {
    const personagem = criarPersonagem(
      personagemPreSelecionado.classe,
      `${personagemPreSelecionado.id}-${Date.now()}`,
      personagemPreSelecionado.nome,
    );
    entrarNaArena(personagem, personagemPreSelecionado.classe, modoSelecionado);
  } catch (erro) {
    const mensagem = erro instanceof Error ? erro.message : 'Erro ao selecionar personagem.';
    exibirErro(mensagem);
  }
});

btnPassarRodada?.addEventListener('click', avancarRodadaAtual);
btnIniciarCombate?.addEventListener('click', iniciarCombatePorTicks);
btnConcluirCombate?.addEventListener('click', avancarRodadaAtual);

btnSairLoja?.addEventListener('click', () => {
  limparErro();
  mostrarPainelLojistas();
});

caixaBau?.addEventListener('click', () => {
  if (combateEmAndamento) return;
  if (painelBau && !painelBau.hidden) {
    mostrarPainelLojistas();
  } else {
    renderizarPainelBau();
    mostrarPainelSuperior(painelBau);
  }
});

btnFecharBau?.addEventListener('click', () => {
  mostrarPainelLojistas();
});

// Tecla [E] para vender o item sob o cursor (no tabuleiro ou no Baú)
window.addEventListener('keydown', (evento) => {
  if (evento.key.toLowerCase() !== 'e') return;
  const alvoTag = (evento.target as HTMLElement | null)?.tagName;
  if (alvoTag === 'INPUT' || alvoTag === 'TEXTAREA' || alvoTag === 'SELECT') return;
  if (!instanciaSobCursor || combateEmAndamento) return;

  evento.preventDefault();
  venderItemPorId(instanciaSobCursor);
});

btnAlternarTema?.addEventListener('click', () => {
  const estaEscuro = document.body.classList.contains('tema-escuro');
  aplicarTema(!estaEscuro);
});

btnVoltarPersonalizacao?.addEventListener('click', voltarParaModos);
btnVoltarEscolha?.addEventListener('click', voltarParaModos);
btnTrocarModo?.addEventListener('click', voltarParaModos);

// Inicialização da aplicação
inicializarTema();
popularSelectClasses();
renderizarCartasDeModos();
mostrarTela(telaModos);
