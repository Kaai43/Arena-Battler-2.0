import {
  Alquimista,
  Arqueiro,
  Barbaro,
  Carta,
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

type ClasseDisponivel =
  | 'BARBARO'
  | 'PALADINO'
  | 'ARQUEIRO'
  | 'ALQUIMISTA'
  | 'INVOCADOR'
  | 'VAMPIRO';

type TipoModo = 'DUELO' | 'SOBREVIVENCIA' | 'FANTASMAS';

const CARTAS_INICIAIS: readonly Carta[] = [
  new Carta({
    id: 'pacote-ouro',
    titulo: 'Bolsa do Mercador',
    descricao: 'Comece com economia reforçada para investir cedo na loja ou no Paladino.',
    bonus: { ouro: 15, escudo: 5 },
  }),
  new Carta({
    id: 'pacote-ofensivo',
    titulo: 'Lâmina da Vanguarda',
    descricao: 'Foco ofensivo imediato para pressionar adversários desde o primeiro turno.',
    bonus: { ataque: 6, aceleracao: 10 },
  }),
  new Carta({
    id: 'pacote-baluarte',
    titulo: 'Égide do Sobrevivente',
    descricao: 'Resistência ampliada para aguentar sequências longas de batalhas.',
    bonus: { vida: 25, defesa: 4, escudo: 8 },
  }),
];

let cartaSelecionada: Carta | null = null;
let jogadorAtual: Personagem | null = null;

const alertaErro = document.getElementById('alerta-erro') as HTMLDivElement | null;
const telaCartas = document.getElementById('tela-cartas') as HTMLElement | null;
const telaPreparacao = document.getElementById('tela-preparacao') as HTMLElement | null;
const gradeCartas = document.getElementById('grade-cartas') as HTMLDivElement | null;
const inputNome = document.getElementById('nome-jogador') as HTMLInputElement | null;
const selectClasse = document.getElementById('classe-jogador') as HTMLSelectElement | null;
const btnConfirmar = document.getElementById('btn-confirmar-carta') as HTMLButtonElement | null;
const btnVoltar = document.getElementById('btn-voltar-cartas') as HTMLButtonElement | null;
const resumoJogador = document.getElementById('resumo-jogador') as HTMLParagraphElement | null;
const gradeAtributos = document.getElementById('grade-atributos') as HTMLDivElement | null;
const gradeModos = document.getElementById('grade-modos') as HTMLDivElement | null;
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

function formatarBonus(carta: Carta): string[] {
  const itens: string[] = [];
  const { vida, ataque, defesa, aceleracao, escudo, ouro } = carta.bonus;
  if (vida) itens.push(`+${vida} Vida`);
  if (ataque) itens.push(`+${ataque} Ataque`);
  if (defesa) itens.push(`+${defesa} Defesa`);
  if (aceleracao) itens.push(`+${aceleracao} Aceleração (Haste)`);
  if (escudo) itens.push(`+${escudo} Escudo`);
  if (ouro) itens.push(`+${ouro} Ouro`);
  return itens;
}

function renderizarCartasIniciais(): void {
  if (!gradeCartas) return;
  gradeCartas.innerHTML = '';

  for (const carta of CARTAS_INICIAIS) {
    const botao = document.createElement('button');
    botao.type = 'button';
    botao.className = 'carta-opcao';
    botao.setAttribute('role', 'radio');
    botao.setAttribute('aria-checked', String(cartaSelecionada?.id === carta.id));

    if (cartaSelecionada?.id === carta.id) {
      botao.classList.add('selecionada');
    }

    const titulo = document.createElement('div');
    titulo.className = 'carta-titulo';
    titulo.textContent = carta.titulo;

    const descricao = document.createElement('p');
    descricao.className = 'carta-descricao';
    descricao.textContent = carta.descricao;

    const listaBonus = document.createElement('ul');
    listaBonus.className = 'lista-bonus';
    for (const textoBonus of formatarBonus(carta)) {
      const li = document.createElement('li');
      li.className = 'badge-bonus';
      li.textContent = textoBonus;
      listaBonus.appendChild(li);
    }

    botao.append(titulo, descricao, listaBonus);
    botao.addEventListener('click', () => {
      limparErro();
      cartaSelecionada = carta;
      if (btnConfirmar) {
        btnConfirmar.disabled = false;
      }
      renderizarCartasIniciais();
    });

    gradeCartas.appendChild(botao);
  }
}

function renderizarAtributos(personagem: Personagem): void {
  if (!gradeAtributos || !resumoJogador) return;

  const cartaNome = personagem.cartas[0]?.titulo ?? 'Nenhuma';
  resumoJogador.textContent = `${personagem.nome} (${personagem.classe}) • Carta inicial: ${cartaNome}`;

  const atributos: Array<[string, string]> = [
    ['Vida', `${personagem.vida} / ${personagem.vidaMaxima}`],
    ['Ataque', String(personagem.ataque)],
    ['Defesa', String(personagem.defesa)],
    ['Aceleração (Haste)', String(personagem.aceleracao)],
    ['Escudo', String(personagem.escudo)],
    ['Ouro', String(personagem.ouro)],
  ];

  gradeAtributos.innerHTML = '';
  for (const [rotulo, valor] of atributos) {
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

function testarModo(tipo: TipoModo): void {
  if (!jogadorAtual) return;
  limparErro();

  try {
    let modo: ModoBatalha;
    if (tipo === 'DUELO') {
      const oponente = new Paladino('oponente-duelo', 'Rival do Duelo');
      modo = new ModoDuelo(jogadorAtual, oponente);
    } else if (tipo === 'SOBREVIVENCIA') {
      const fila = [
        new Arqueiro('fantasma-1', 'Fantasma Explorador'),
        new Vampiro('fantasma-2', 'Fantasma Carmesim'),
      ];
      modo = new ModoSobrevivencia(jogadorAtual, fila);
    } else {
      const fantasma = new Barbaro('fantasma-arena', 'Fantasma da Arena');
      modo = new ModoArenaFantasmas(jogadorAtual, fantasma);
    }

    modo.iniciarBatalha();
    modo.executarTurno();
    renderizarAtributos(jogadorAtual);
    renderizarLog(modo.logBatalha);
  } catch (erro) {
    const mensagem = erro instanceof Error ? erro.message : 'Erro inesperado ao iniciar modo.';
    exibirErro(mensagem);
  }
}

function renderizarModos(): void {
  if (!gradeModos) return;

  const modos: Array<{ tipo: TipoModo; titulo: string; descricao: string }> = [
    {
      tipo: 'DUELO',
      titulo: 'Modo Duelo',
      descricao: '1v1 direto entre dois personagens cadastrados (esqueleto inicial).',
    },
    {
      tipo: 'SOBREVIVENCIA',
      titulo: 'Modo Sobrevivência',
      descricao: 'Sequência de Fantasmas com vida persistente e recompensa de Ouro.',
    },
    {
      tipo: 'FANTASMAS',
      titulo: 'Arena de Fantasmas',
      descricao: 'PvP assíncrono contra builds salvas em snapshot local ou Base64.',
    },
  ];

  gradeModos.innerHTML = '';
  for (const item of modos) {
    const card = document.createElement('article');
    card.className = 'card-modo';

    const h4 = document.createElement('h4');
    h4.textContent = item.titulo;

    const p = document.createElement('p');
    p.textContent = item.descricao;

    const botao = document.createElement('button');
    botao.type = 'button';
    botao.className = 'btn-primario';
    botao.textContent = 'Testar Esqueleto';
    botao.addEventListener('click', () => testarModo(item.tipo));

    card.append(h4, p, botao);
    gradeModos.appendChild(card);
  }
}

btnConfirmar?.addEventListener('click', () => {
  limparErro();

  if (!cartaSelecionada) {
    exibirErro('Selecione 1 das 3 cartas iniciais antes de avançar.');
    return;
  }

  try {
    const nome = inputNome?.value ?? 'Desafiante';
    const classe = (selectClasse?.value ?? 'BARBARO') as ClasseDisponivel;
    const personagem = criarPersonagem(classe, `jogador-${Date.now()}`, nome);
    personagem.adicionarCarta(cartaSelecionada);
    jogadorAtual = personagem;

    if (telaCartas) telaCartas.hidden = true;
    if (telaPreparacao) telaPreparacao.hidden = false;

    renderizarAtributos(personagem);
    renderizarModos();
    renderizarLog([
      `Personagem ${personagem.nome} (${personagem.classe}) criado com a carta "${cartaSelecionada.titulo}".`,
      'Escolha um dos 3 modos acima para testar o esqueleto de batalha.',
    ]);
  } catch (erro) {
    const mensagem = erro instanceof Error ? erro.message : 'Erro ao criar personagem.';
    exibirErro(mensagem);
  }
});

btnVoltar?.addEventListener('click', () => {
  limparErro();
  cartaSelecionada = null;
  jogadorAtual = null;
  if (btnConfirmar) btnConfirmar.disabled = true;
  if (telaPreparacao) telaPreparacao.hidden = true;
  if (telaCartas) telaCartas.hidden = false;
  renderizarCartasIniciais();
});

renderizarCartasIniciais();
