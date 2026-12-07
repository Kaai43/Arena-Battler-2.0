/**
 * Controlador da interface web (DOM) da Arena de Batalha 2.0.
 *
 * Responsabilidade: renderizar telas, tema, círculos de lojistas, loja aberta,
 * tabuleiro com drag-and-drop fluido e delegar regras de negócio para `src/models/` e `src/engine/`.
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
  ItemNoTabuleiro,
  Loja,
  ModoArenaFantasmas,
  ModoBatalha,
  ModoDuelo,
  ModoSobrevivencia,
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
const LARGURA_SLOT_PX = 62;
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

const infoTabuleiro = document.getElementById('info-tabuleiro') as HTMLParagraphElement | null;
const retanguloArena = document.getElementById('retangulo-arena') as HTMLDivElement | null;
const contadorBau = document.getElementById('contador-bau') as HTMLElement | null;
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

/** Atualiza na tela o indicador de Dia, Round (Preparação / PvE / PvP), Income, Gold e Baú. */
function renderizarEstadoCicloEOuro(): void {
  if (!jogadorAtual || !cicloDeDias) return;

  if (valorGold) {
    valorGold.textContent = String(jogadorAtual.ouro);
  }
  if (contadorBau) {
    contadorBau.textContent = String(tabuleiroAtual.inventarioBau.length);
  }
  if (badgeDia) {
    badgeDia.textContent = `Dia ${cicloDeDias.diaAtual}`;
  }
  if (badgeRound) {
    const tipo = cicloDeDias.obterTipoDeRound();
    const rotulo = cicloDeDias.obterRotuloTipoRound(tipo);
    badgeRound.textContent = `Round ${cicloDeDias.roundAtual}/${cicloDeDias.roundsPorDia} — ${rotulo}`;
    badgeRound.className = 'badge-ciclo';
    if (tipo === 'PVE') {
      badgeRound.classList.add('round-pve');
    } else if (tipo === 'PVP') {
      badgeRound.classList.add('round-pvp');
    }
  }
  if (badgeIncome) {
    badgeIncome.textContent = `+${cicloDeDias.incomePorRound} Ouro/rodada`;
  }
}

/** Exibe os círculos clicáveis dos lojistas acima do tabuleiro (nome no meio, o que vende embaixo). */
function mostrarPainelLojistas(): void {
  lojaAberta = null;
  ofertasDaLoja = [];
  if (painelLojaAberta) painelLojaAberta.hidden = true;
  if (painelLojistas) painelLojistas.hidden = false;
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

    if (painelLojistas) painelLojistas.hidden = true;
    if (painelLojaAberta) painelLojaAberta.hidden = false;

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

/**
 * Renderiza o retângulo do tabuleiro com 10 slots e os itens comprados
 * (1 espaço = fino em pé, 2 = médio, 3 = grande) com drag-and-drop fluido via Pointer Events.
 */
function renderizarTabuleiro(): void {
  if (!retanguloArena) return;
  retanguloArena.innerHTML = '';

  const ocupados = tabuleiroAtual.espacosOcupados;
  if (infoTabuleiro) {
    infoTabuleiro.textContent =
      ocupados === 0
        ? `Tabuleiro vazio (0/${tabuleiroAtual.capacidadeEspacos} espaços) — clique em um lojista acima para comprar itens.`
        : `Tabuleiro (${ocupados}/${tabuleiroAtual.capacidadeEspacos} espaços) — arraste qualquer arma para esquerda, meio ou direita.`;
  }

  const trilha = document.createElement('div');
  trilha.className = 'trilha-slots';

  // Slots de fundo (10 espaços)
  for (let i = 0; i < tabuleiroAtual.capacidadeEspacos; i += 1) {
    const slot = document.createElement('div');
    slot.className = 'slot-fundo';
    trilha.appendChild(slot);
  }

  // Prévia visual do slot durante o arraste
  const preview = document.createElement('div');
  preview.className = 'preview-slot';
  preview.hidden = true;
  trilha.appendChild(preview);

  // Mapa de elementos para animar suavemente os outros itens durante o arraste
  const elementosPorInstancia = new Map<string, HTMLElement>();

  for (const entrada of tabuleiroAtual.itens) {
    const card = criarElementoItemNoTabuleiro(entrada, trilha, preview, elementosPorInstancia);
    elementosPorInstancia.set(entrada.instanciaId, card);
    trilha.appendChild(card);
  }

  retanguloArena.appendChild(trilha);
}

/**
 * Cria o elemento visual de um item no tabuleiro e configura o arrastar-e-soltar fluido
 * (`pointerdown` → `pointermove` → `pointerup`) com reordenação animada em tempo real.
 */
function criarElementoItemNoTabuleiro(
  entrada: ItemNoTabuleiro,
  trilha: HTMLElement,
  preview: HTMLElement,
  elementosPorInstancia: Map<string, HTMLElement>,
): HTMLElement {
  const el = document.createElement('div');
  el.className = `item-tabuleiro tamanho-${entrada.item.tamanhoEspacos}`;
  el.style.left = `${entrada.posicaoInicio * PASSO_SLOT_PX}px`;
  el.title = `${entrada.item.nome} (${entrada.item.tamanhoEspacos} espaço(s)): ${entrada.item.efeito}`;

  const nome = document.createElement('div');
  nome.className = 'item-tab-nome';
  nome.textContent = entrada.item.nome;

  const meta = document.createElement('div');
  meta.className = 'item-tab-meta';
  meta.textContent =
    entrada.item.tamanhoEspacos === 1
      ? '1 esp.'
      : `${entrada.item.tamanhoEspacos} esp.`;

  el.append(nome, meta);

  el.addEventListener('pointerdown', (eventoInicio) => {
    eventoInicio.preventDefault();
    el.setPointerCapture(eventoInicio.pointerId);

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
      el.style.transform = `translate3d(${dx}px, ${dy * 0.25}px, 0) scale(1.04)`;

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
          // Atualiza suavemente a posição de todos os outros itens no tabuleiro
          for (const outro of tabuleiroAtual.itens) {
            if (outro.instanciaId === entrada.instanciaId) continue;
            const outroEl = elementosPorInstancia.get(outro.instanciaId);
            if (outroEl) {
              outroEl.style.left = `${outro.posicaoInicio * PASSO_SLOT_PX}px`;
            }
          }
        }
      }
    };

    const aoSoltar = (): void => {
      el.removeEventListener('pointermove', aoMover);
      el.removeEventListener('pointerup', aoSoltar);
      el.removeEventListener('pointercancel', aoSoltar);

      el.classList.remove('arrastando');
      el.style.transform = '';
      el.style.left = `${entrada.posicaoInicio * PASSO_SLOT_PX}px`;
      preview.hidden = true;
      trilha.dataset.ultimaAtualizacao = String(Date.now());
    };

    el.addEventListener('pointermove', aoMover);
    el.addEventListener('pointerup', aoSoltar);
    el.addEventListener('pointercancel', aoSoltar);
  });

  return el;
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
  jogadorAtual = personagem;
  classeAtual = classe;
  cicloDeDias = new CicloDeDias(5, 3, 6);
  tabuleiroAtual = new Tabuleiro(10);
  lojistasDaRodada = sortearLojas(3);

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

/** Reseta o estado da partida e retorna para a tela inicial de escolha de 3 modos. */
function voltarParaModos(): void {
  limparErro();
  modoSelecionado = null;
  personagemPreSelecionado = null;
  classeAtual = null;
  jogadorAtual = null;
  batalhaAtual = null;
  cicloDeDias = null;
  tabuleiroAtual.limpar();
  lojistasDaRodada = [];
  lojaAberta = null;
  ofertasDaLoja = [];

  if (btnIniciarModo) btnIniciarModo.disabled = true;
  if (btnConfirmarPersonagem) btnConfirmarPersonagem.disabled = true;
  if (inputNome) inputNome.value = '';
  if (selectClasse) selectClasse.value = '';
  if (valorGold) valorGold.textContent = '0';
  if (contadorBau) contadorBau.textContent = '0';

  renderizarCartasDeModos();
  mostrarTela(telaModos);
}

// Eventos de navegação e interação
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

btnPassarRodada?.addEventListener('click', () => {
  limparErro();
  if (!jogadorAtual || !cicloDeDias) return;

  try {
    cicloDeDias.avancarRound(jogadorAtual);
    lojistasDaRodada = sortearLojas(3);
    renderizarEstadoCicloEOuro();
    mostrarPainelLojistas();
  } catch (erro) {
    const mensagem = erro instanceof Error ? erro.message : 'Erro ao avançar rodada.';
    exibirErro(mensagem);
  }
});

btnSairLoja?.addEventListener('click', () => {
  limparErro();
  mostrarPainelLojistas();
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
