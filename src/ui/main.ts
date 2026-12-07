import {
  Alquimista,
  Arqueiro,
  Barbaro,
  Invocador,
  Paladino,
  Personagem,
  Vampiro,
} from '../models/index.js';
import {
  ModoArenaFantasmas,
  ModoBatalha,
  ModoDuelo,
  ModoSobrevivencia,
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

let modoSelecionado: CartaDeModo | null = null;
let personagemPreSelecionado: PersonagemPreDefinido | null = null;
let jogadorAtual: Personagem | null = null;
let batalhaAtual: ModoBatalha | null = null;

// Elementos de interface
const alertaErro = document.getElementById('alerta-erro') as HTMLDivElement | null;
const telaModos = document.getElementById('tela-modos') as HTMLElement | null;
const telaPersonalizacao = document.getElementById('tela-personalizacao') as HTMLElement | null;
const telaEscolhaPersonagem = document.getElementById('tela-escolha-personagem') as HTMLElement | null;
const telaArena = document.getElementById('tela-arena') as HTMLElement | null;

const gradeModos = document.getElementById('grade-modos') as HTMLDivElement | null;
const btnIniciarModo = document.getElementById('btn-iniciar-modo') as HTMLButtonElement | null;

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
const gradeAtributos = document.getElementById('grade-atributos') as HTMLDivElement | null;
const btnExecutarTurno = document.getElementById('btn-executar-turno') as HTMLButtonElement | null;
const btnTrocarModo = document.getElementById('btn-trocar-modo') as HTMLButtonElement | null;
const listaLog = document.getElementById('lista-log') as HTMLUListElement | null;

function exibirErro(mensagem: string): void {
  if (!alertaErro) return;
  alertaErro.textContent = mensagem;
  alertaErro.hidden = false;
}

function limparErro(): void {
  if (!alertaErro) return;
  alertaErro.textContent = '';
  alertaErro.hidden = true;
}

function mostrarTela(ativa: HTMLElement | null): void {
  const telas = [telaModos, telaPersonalizacao, telaEscolhaPersonagem, telaArena];
  for (const tela of telas) {
    if (tela) {
      tela.hidden = tela !== ativa;
    }
  }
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

function popularSelectClasses(): void {
  if (!selectClasse) return;
  for (const classe of CLASSES_DISPONIVEIS) {
    const option = document.createElement('option');
    option.value = classe.valor;
    option.textContent = classe.rotulo;
    selectClasse.appendChild(option);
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

function renderizarAtributos(personagem: Personagem): void {
  if (!gradeAtributos) return;

  const itens: Array<[string, string]> = [
    ['Vida', `${personagem.vida} / ${personagem.vidaMaxima}`],
    ['Ataque', String(personagem.ataque)],
    ['Defesa', String(personagem.defesa)],
    ['Aceleração (Haste)', String(personagem.aceleracao)],
    ['Escudo', String(personagem.escudo)],
    ['Ouro', String(personagem.ouro)],
  ];

  gradeAtributos.innerHTML = '';
  for (const [rotulo, valor] of itens) {
    const card = document.createElement('div');
    card.className = 'card-atributo';

    const span = document.createElement('span');
    span.textContent = rotulo;

    const strong = document.createElement('strong');
    strong.textContent = valor;

    card.append(span, strong);
    gradeAtributos.appendChild(card);
  }
}

function renderizarLog(mensagens: readonly string[]): void {
  if (!listaLog) return;
  listaLog.innerHTML = '';
  for (const mensagem of mensagens) {
    const li = document.createElement('li');
    li.textContent = mensagem;
    listaLog.appendChild(li);
  }
}

function entrarNaArena(personagem: Personagem, modo: CartaDeModo): void {
  limparErro();
  jogadorAtual = personagem;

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
      resumoArena.textContent = `${personagem.nome} (${personagem.classe}) — ${modo.descricao}`;
    }

    renderizarAtributos(personagem);
    renderizarLog(batalhaAtual.logBatalha);
    mostrarTela(telaArena);
  } catch (erro) {
    const mensagem = erro instanceof Error ? erro.message : 'Erro ao iniciar a batalha.';
    exibirErro(mensagem);
  }
}

function voltarParaModos(): void {
  limparErro();
  modoSelecionado = null;
  personagemPreSelecionado = null;
  jogadorAtual = null;
  batalhaAtual = null;

  if (btnIniciarModo) btnIniciarModo.disabled = true;
  if (btnConfirmarPersonagem) btnConfirmarPersonagem.disabled = true;
  if (inputNome) inputNome.value = '';
  if (selectClasse) selectClasse.value = '';

  renderizarCartasDeModos();
  mostrarTela(telaModos);
}

// Eventos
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
    entrarNaArena(personagem, modoSelecionado);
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
    entrarNaArena(personagem, modoSelecionado);
  } catch (erro) {
    const mensagem = erro instanceof Error ? erro.message : 'Erro ao selecionar personagem.';
    exibirErro(mensagem);
  }
});

btnExecutarTurno?.addEventListener('click', () => {
  limparErro();
  if (!batalhaAtual || !jogadorAtual) return;

  try {
    batalhaAtual.executarTurno();
    renderizarAtributos(jogadorAtual);
    renderizarLog(batalhaAtual.logBatalha);
  } catch (erro) {
    const mensagem = erro instanceof Error ? erro.message : 'Erro ao executar turno.';
    exibirErro(mensagem);
  }
});

btnVoltarPersonalizacao?.addEventListener('click', voltarParaModos);
btnVoltarEscolha?.addEventListener('click', voltarParaModos);
btnTrocarModo?.addEventListener('click', voltarParaModos);

// Inicialização
popularSelectClasses();
renderizarCartasDeModos();
mostrarTela(telaModos);
