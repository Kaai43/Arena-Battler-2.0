/**
 * Fluxo da interface do modo Duelo local.
 *
 * A tela apenas coleta dados, chama `Jogo` e renderiza o que o domínio devolve.
 * Nenhuma regra de batalha (dano, ordem, vitória) vive neste arquivo.
 */

import { JogadorDeDuelo } from '../gameplay/JogadorDeDuelo';
import type { DadosDeCriacao } from '../gameplay/JogadorDeDuelo';
import { Jogo } from '../gameplay/Jogo';
import type { AcaoDeDuelo, Duelo, EventoDeDuelo } from '../gameplay/modos/Duelo';
import { REGISTRO_DE_CLASSES } from '../personagens/classes/personagens';
import { CONFIG } from '../personagens/nucleo/Config';
import type { Habilidade } from '../personagens/nucleo/Habilidade';
import type { Personagem } from '../personagens/nucleo/Personagem';
import { Atributo, ClasseDePersonagem } from '../personagens/nucleo/Tipos';
import {
  criarElemento,
  exigirElemento,
  limpar,
  limparMensagem,
  mostrarMensagem,
  mostrarTela,
} from './dom';
import { renderizarPainel } from './painelPersonagem';
import { ATRIBUTOS, ROTULOS_DE_ATRIBUTO } from './rotulos';

interface EstadoDeCriacao {
  numero: 1 | 2;
  etapa: 1 | 2 | 3 | 4;
  nome: string;
  classe: ClasseDePersonagem | null;
  pontos: Record<Atributo, number>;
  habilidades: string[];
}

const jogo = new Jogo(() => Math.random());
let estado: EstadoDeCriacao = estadoInicial(1);

/** Cria um mapa de pontos zerado. */
function pontosZerados(): Record<Atributo, number> {
  return {
    [Atributo.FORCA]: 0,
    [Atributo.AGILIDADE]: 0,
    [Atributo.RESISTENCIA]: 0,
    [Atributo.VITALIDADE]: 0,
    [Atributo.INTELIGENCIA]: 0,
    [Atributo.CARISMA]: 0,
  };
}

/** Estado inicial de criação para um jogador. */
function estadoInicial(numero: 1 | 2): EstadoDeCriacao {
  return {
    numero,
    etapa: 1,
    nome: '',
    classe: null,
    pontos: pontosZerados(),
    habilidades: [],
  };
}

/** Exibe o texto de qualquer exceção do domínio. */
function mostrarErro(erro: unknown): void {
  if (erro instanceof Error) {
    mostrarMensagem(erro.message);
    return;
  }
  mostrarMensagem('Ocorreu um erro inesperado.');
}

/** Recomeça o fluxo inteiro no menu. */
function reiniciarTudo(): void {
  jogo.novoDuelo();
  estado = estadoInicial(1);
  limparMensagem();
  mostrarTela('menu');
}

/** Abre a criação do jogador 1. */
function iniciarCriacao(): void {
  jogo.novoDuelo();
  estado = estadoInicial(1);
  limparMensagem();
  renderizarCriacao();
}

/** Cria a prévia visual do personagem em construção. */
function criarPrevia(): Personagem | null {
  if (estado.classe === null) {
    return null;
  }
  const metadados = REGISTRO_DE_CLASSES[estado.classe];
  const personagem = metadados.criar(
    estado.nome.length > 0 ? estado.nome : 'Sem nome',
    CONFIG.duelo.nivelInicial,
  );
  for (const atributo of ATRIBUTOS) {
    const quantidade = estado.pontos[atributo];
    if (quantidade > 0) {
      personagem.distribuirPontos(atributo, quantidade);
    }
  }
  // Os pontos elevam vida/mana máximas; a prévia deve aparecer cheia.
  personagem.recuperarTotalmente();
  return personagem;
}

/** Resolve as habilidades escolhidas dentro da prévia. */
function habilidadesSelecionadas(
  previa: Personagem | null,
): readonly Habilidade[] {
  if (previa === null) {
    return [];
  }
  const selecionadas: Habilidade[] = [];
  for (const nome of estado.habilidades) {
    const habilidade = previa.habilidades.find(
      (candidata) => candidata.nome === nome,
    );
    if (habilidade !== undefined) {
      selecionadas.push(habilidade);
    }
  }
  return selecionadas;
}

/** Renderiza a tela de criação inteira (etapa + painel). */
function renderizarCriacao(): void {
  mostrarTela('criacao');
  exigirElemento<HTMLElement>(
    'indicador-jogador',
  ).textContent = `Jogador ${estado.numero} de 2`;

  const itensDaEtapa = document.querySelectorAll<HTMLElement>(
    '#lista-etapas [data-etapa]',
  );
  itensDaEtapa.forEach((item) => {
    const ativa = Number(item.dataset.etapa) === estado.etapa;
    item.classList.toggle('etapa-ativa', ativa);
    if (ativa) {
      item.setAttribute('aria-current', 'step');
    } else {
      item.removeAttribute('aria-current');
    }
  });

  const conteudo = exigirElemento<HTMLElement>('conteudo-criacao');
  limpar(conteudo);
  if (estado.etapa === 1) {
    renderizarEtapaNomeEClasse(conteudo);
  } else if (estado.etapa === 2) {
    renderizarEtapaDePontos(conteudo);
  } else if (estado.etapa === 3) {
    renderizarEtapaDeHabilidades(conteudo);
  } else {
    renderizarEtapaDeResumo(conteudo);
  }

  const painel = exigirElemento<HTMLElement>('painel-criacao');
  if (estado.etapa === 1) {
    painel.hidden = true;
    limpar(painel);
  } else {
    painel.hidden = false;
    const previa = criarPrevia();
    if (previa === null) {
      limpar(painel);
      painel.append(
        criarElemento('p', 'Escolha a classe para ver o painel.', 'texto-suave'),
      );
    } else {
      renderizarPainel(painel, previa, habilidadesSelecionadas(previa));
    }
  }
}

/** Etapa 1: nome e classe. */
function renderizarEtapaNomeEClasse(conteudo: HTMLElement): void {
  const formulario = criarElemento('form', undefined, 'form-etapa');
  formulario.noValidate = true;

  const campoNome = criarElemento('div', undefined, 'campo');
  const rotuloNome = criarElemento('label', 'Nome do personagem');
  rotuloNome.htmlFor = 'nome-personagem';
  const entradaNome = criarElemento('input');
  entradaNome.id = 'nome-personagem';
  entradaNome.type = 'text';
  entradaNome.autocomplete = 'off';
  entradaNome.maxLength = CONFIG.duelo.tamanhoMaximoDoNome;
  entradaNome.value = estado.nome;
  entradaNome.placeholder = 'Digite o nome...';
  campoNome.append(rotuloNome, entradaNome);

  const campoClasse = criarElemento('div', undefined, 'campo');
  const rotuloClasse = criarElemento('label', 'Classe');
  rotuloClasse.htmlFor = 'classe-personagem';
  const selecaoClasse = criarElemento('select');
  selecaoClasse.id = 'classe-personagem';
  const opcaoVazia = criarElemento('option', 'Selecione uma classe...');
  opcaoVazia.value = '';
  selecaoClasse.append(opcaoVazia);
  for (const metadados of Object.values(REGISTRO_DE_CLASSES)) {
    const opcao = criarElemento('option', metadados.nomeExibido);
    opcao.value = metadados.classe;
    opcao.selected = estado.classe === metadados.classe;
    selecaoClasse.append(opcao);
  }
  campoClasse.append(rotuloClasse, selecaoClasse);

  const descricao = criarElemento('p', undefined, 'descricao-classe');
  const atualizarDescricao = (): void => {
    const metadados = Object.values(REGISTRO_DE_CLASSES).find(
      (candidato) => candidato.classe === selecaoClasse.value,
    );
    descricao.textContent =
      metadados === undefined
        ? 'Selecione uma classe para ver a descrição.'
        : `${metadados.papel}: ${metadados.descricao}`;
  };
  selecaoClasse.addEventListener('change', atualizarDescricao);
  atualizarDescricao();

  const acoes = criarElemento('div', undefined, 'acoes-etapa');
  const continuar = criarElemento('button', 'Continuar', 'botao-principal');
  continuar.type = 'submit';
  acoes.append(continuar);

  formulario.append(campoNome, campoClasse, descricao, acoes);
  formulario.addEventListener('submit', (evento) => {
    evento.preventDefault();
    try {
      estado.nome = JogadorDeDuelo.validarNome(entradaNome.value);
    } catch (erro) {
      mostrarErro(erro);
      return;
    }
    if (selecaoClasse.value === '') {
      mostrarMensagem('Selecione uma classe para continuar.');
      return;
    }
    estado.classe = selecaoClasse.value as ClasseDePersonagem;
    estado.pontos = pontosZerados();
    estado.habilidades = [];
    estado.etapa = 2;
    limparMensagem();
    renderizarCriacao();
  });

  conteudo.append(formulario);
}

/** Etapa 2: distribuição dos pontos de atributo. */
function renderizarEtapaDePontos(conteudo: HTMLElement): void {
  const previa = criarPrevia();
  const restantes = previa === null ? 0 : previa.pontosDisponiveis;

  conteudo.append(
    criarElemento(
      'p',
      `Distribua todos os pontos do nível ${CONFIG.duelo.nivelInicial}. Restantes: ${restantes}.`,
      'texto-instrucao',
    ),
  );

  const lista = criarElemento('ul', undefined, 'lista-pontos');
  for (const atributo of ATRIBUTOS) {
    const item = criarElemento('li', undefined, 'item-ponto');
    item.append(
      criarElemento('span', ROTULOS_DE_ATRIBUTO[atributo], 'rotulo-atributo'),
    );

    const menos = criarElemento('button', '−', 'botao-ponto');
    menos.type = 'button';
    menos.dataset.atributo = atributo;
    menos.dataset.delta = '-1';
    menos.setAttribute(
      'aria-label',
      `Remover um ponto de ${ROTULOS_DE_ATRIBUTO[atributo]}`,
    );
    menos.disabled = estado.pontos[atributo] <= 0;

    const valor = criarElemento(
      'output',
      String(estado.pontos[atributo]),
      'valor-ponto',
    );

    const mais = criarElemento('button', '+', 'botao-ponto');
    mais.type = 'button';
    mais.dataset.atributo = atributo;
    mais.dataset.delta = '1';
    mais.setAttribute(
      'aria-label',
      `Adicionar um ponto em ${ROTULOS_DE_ATRIBUTO[atributo]}`,
    );
    mais.disabled = restantes <= 0;

    item.append(menos, valor, mais);
    lista.append(item);
  }
  conteudo.append(lista);

  const acoes = criarElemento('div', undefined, 'acoes-etapa');
  const voltar = criarElemento('button', 'Voltar', 'botao-secundario');
  voltar.type = 'button';
  voltar.addEventListener('click', () => {
    estado.etapa = 1;
    renderizarCriacao();
  });

  const continuar = criarElemento('button', 'Continuar', 'botao-principal');
  continuar.type = 'button';
  continuar.disabled = restantes !== 0;
  continuar.addEventListener('click', () => {
    estado.etapa = 3;
    limparMensagem();
    renderizarCriacao();
  });

  acoes.append(voltar, continuar);
  conteudo.append(acoes);

  lista.addEventListener('click', (evento) => {
    const alvo = evento.target;
    if (!(alvo instanceof HTMLButtonElement)) {
      return;
    }
    const atributo = alvo.dataset.atributo as Atributo | undefined;
    const delta = Number(alvo.dataset.delta);
    if (atributo === undefined || !Number.isInteger(delta)) {
      return;
    }
    const atual = estado.pontos[atributo];
    if (delta > 0) {
      const atualPrevia = criarPrevia();
      if (atualPrevia === null || atualPrevia.pontosDisponiveis <= 0) {
        return;
      }
    } else if (atual <= 0) {
      return;
    }
    estado.pontos[atributo] = atual + delta;
    renderizarCriacao();
  });
}

/** Etapa 3: escolha das três habilidades equipadas. */
function renderizarEtapaDeHabilidades(conteudo: HTMLElement): void {
  const previa = criarPrevia();
  if (previa === null) {
    conteudo.append(criarElemento('p', 'Escolha uma classe primeiro.'));
    return;
  }

  const limite = CONFIG.duelo.habilidadesEquipadas;
  conteudo.append(
    criarElemento(
      'p',
      `Escolha exatamente ${limite} habilidades. O ataque básico está sempre disponível.`,
      'texto-instrucao',
    ),
  );

  const lista = criarElemento('ul', undefined, 'lista-habilidades');
  for (const habilidade of previa.habilidades) {
    const desbloqueada = habilidade.desbloqueada(previa);
    const item = criarElemento('li', undefined, 'habilidade-opcao');

    const rotulo = criarElemento('label', undefined, 'rotulo-habilidade');
    const caixa = criarElemento('input');
    caixa.type = 'checkbox';
    caixa.value = habilidade.nome;
    caixa.checked = estado.habilidades.includes(habilidade.nome);
    caixa.disabled = !desbloqueada;
    caixa.addEventListener('change', () => {
      if (caixa.checked) {
        if (estado.habilidades.length >= limite) {
          caixa.checked = false;
          mostrarMensagem(
            `Você só pode equipar ${limite} habilidades. Desmarque uma antes.`,
          );
          return;
        }
        estado.habilidades.push(habilidade.nome);
      } else {
        estado.habilidades = estado.habilidades.filter(
          (nome) => nome !== habilidade.nome,
        );
      }
      limparMensagem();
      renderizarCriacao();
    });

    const custo = habilidade.custoAtual(
      previa.nivel,
      previa.manaMaxima,
    );
    const texto = criarElemento('span', undefined, 'texto-habilidade');
    texto.append(
      criarElemento('strong', habilidade.nome),
      criarElemento(
        'span',
        `Mana: ${custo} • Recarga: ${habilidade.cooldownAtual(
          previa.nivel,
        )} turno(s)`,
        'detalhe-habilidade',
      ),
    );
    rotulo.append(caixa, texto);
    item.append(rotulo, criarElemento('p', habilidade.descricao, 'descricao-habilidade'));

    if (!desbloqueada) {
      item.append(
        criarElemento(
          'p',
          `Bloqueada até o nível ${habilidade.nivelMinimoDesbloqueio}.`,
          'aviso-habilidade',
        ),
      );
    }
    lista.append(item);
  }
  conteudo.append(lista);

  conteudo.append(
    criarElemento(
      'p',
      `Selecionadas: ${estado.habilidades.length} / ${limite}`,
      'contador-habilidades',
    ),
  );

  const acoes = criarElemento('div', undefined, 'acoes-etapa');
  const voltar = criarElemento('button', 'Voltar', 'botao-secundario');
  voltar.type = 'button';
  voltar.addEventListener('click', () => {
    estado.etapa = 2;
    renderizarCriacao();
  });

  const revisar = criarElemento('button', 'Revisar personagem', 'botao-principal');
  revisar.type = 'button';
  revisar.disabled = estado.habilidades.length !== limite;
  revisar.addEventListener('click', () => {
    estado.etapa = 4;
    limparMensagem();
    renderizarCriacao();
  });

  acoes.append(voltar, revisar);
  conteudo.append(acoes);
}

/** Etapa 4: resumo e confirmação. */
function renderizarEtapaDeResumo(conteudo: HTMLElement): void {
  const previa = criarPrevia();
  if (previa === null) {
    conteudo.append(criarElemento('p', 'Escolha uma classe primeiro.'));
    return;
  }

  conteudo.append(
    criarElemento(
      'p',
      'Confira o painel ao lado. Depois de confirmar, o personagem não pode mais ser editado.',
      'texto-instrucao',
    ),
  );

  const resumo = criarElemento('dl', undefined, 'resumo-personagem');
  resumo.append(
    criarElemento('dt', 'Nome'),
    criarElemento('dd', previa.nome),
    criarElemento('dt', 'Classe'),
    criarElemento('dd', REGISTRO_DE_CLASSES[previa.classe].nomeExibido),
    criarElemento('dt', 'Nível'),
    criarElemento('dd', String(previa.nivel)),
    criarElemento('dt', 'Habilidades'),
    criarElemento('dd', estado.habilidades.join(', ')),
  );
  conteudo.append(resumo);

  const acoes = criarElemento('div', undefined, 'acoes-etapa');
  const voltar = criarElemento('button', 'Voltar', 'botao-secundario');
  voltar.type = 'button';
  voltar.addEventListener('click', () => {
    estado.etapa = 3;
    renderizarCriacao();
  });

  const confirmar = criarElemento(
    'button',
    'Confirmar personagem',
    'botao-principal',
  );
  confirmar.type = 'button';
  confirmar.addEventListener('click', () => {
    const classe = estado.classe;
    if (classe === null) {
      mostrarMensagem('Escolha uma classe antes de confirmar.');
      return;
    }
    const dados: DadosDeCriacao = {
      nome: estado.nome,
      classe,
      pontos: estado.pontos,
      habilidades: estado.habilidades,
    };
    try {
      jogo.criarJogador(estado.numero, dados);
      limparMensagem();
      if (estado.numero === 1) {
        estado = estadoInicial(2);
        renderizarCriacao();
      } else {
        jogo.iniciarDuelo();
        renderizarArena();
      }
    } catch (erro) {
      mostrarErro(erro);
    }
  });

  acoes.append(voltar, confirmar);
  conteudo.append(acoes);
}

/** Renderiza a arena inteira a partir do estado atual do duelo. */
function renderizarArena(): void {
  const duelo = jogo.duelo;
  const jogador1 = jogo.jogador1;
  const jogador2 = jogo.jogador2;
  if (duelo === null || jogador1 === null || jogador2 === null) {
    mostrarTela('menu');
    return;
  }

  mostrarTela('arena');
  renderizarPainel(
    exigirElemento<HTMLElement>('painel-jogador-1'),
    jogador1.personagem,
    jogador1.habilidadesEquipadas,
  );
  renderizarPainel(
    exigirElemento<HTMLElement>('painel-jogador-2'),
    jogador2.personagem,
    jogador2.habilidadesEquipadas,
  );

  const daVez = duelo.jogadorDaVez;
  exigirElemento<HTMLElement>('indicador-turno').textContent = duelo.encerrado
    ? 'Duelo encerrado.'
    : `Turno ${duelo.turno} — vez de ${daVez.personagem.nome} (Jogador ${daVez.numero})`;

  renderizarAcoes(duelo);
  renderizarLog(duelo.log);

  if (duelo.encerrado) {
    renderizarResultado(duelo);
  }
}

/** Monta os botões de ação do jogador da vez. */
function renderizarAcoes(duelo: Duelo): void {
  const container = exigirElemento<HTMLElement>('acoes-turno');
  limpar(container);
  if (duelo.encerrado) {
    return;
  }

  const daVez = duelo.jogadorDaVez;
  const personagem = daVez.personagem;

  if (!personagem.podeAgir) {
    const continuar = criarElemento(
      'button',
      'Continuar (turno perdido)',
      'botao-principal',
    );
    continuar.type = 'button';
    continuar.addEventListener('click', () => {
      executarAcao({ tipo: 'PASSAR' });
    });
    container.append(continuar);
    return;
  }

  const ataque = criarElemento('button', 'Ataque básico', 'botao-acao');
  ataque.type = 'button';
  ataque.addEventListener('click', () => {
    executarAcao({ tipo: 'ATAQUE_BASICO' });
  });
  container.append(ataque);

  for (const habilidade of daVez.habilidadesEquipadas) {
    const custo = habilidade.custoAtual(
      personagem.nivel,
      personagem.manaMaxima,
    );
    const semUsos =
      habilidade.usosNoCombateAtual >= habilidade.usosMaximosPorCombate;
    const botao = criarElemento(
      'button',
      `${habilidade.nome} (mana ${custo})`,
      'botao-acao',
    );
    botao.type = 'button';
    botao.title = habilidade.descricao;
    botao.disabled =
      !habilidade.disponivelPorCooldown ||
      custo > personagem.mana ||
      semUsos;
    botao.addEventListener('click', () => {
      executarAcao({ tipo: 'HABILIDADE', nome: habilidade.nome });
    });
    container.append(botao);
  }

  const passar = criarElemento('button', 'Passar a vez', 'botao-secundario');
  passar.type = 'button';
  passar.addEventListener('click', () => {
    executarAcao({ tipo: 'PASSAR' });
  });
  container.append(passar);
}

/** Executa uma ação e trata qualquer exceção do domínio. */
function executarAcao(acao: AcaoDeDuelo): void {
  const duelo = jogo.duelo;
  if (duelo === null) {
    return;
  }
  try {
    duelo.executar(acao);
    limparMensagem();
  } catch (erro) {
    mostrarErro(erro);
  }
  renderizarArena();
}

/** Reescreve o log completo com os eventos atuais. */
function renderizarLog(eventos: readonly EventoDeDuelo[]): void {
  const log = exigirElemento<HTMLOListElement>('log-combate');
  limpar(log);
  for (const evento of eventos) {
    const item = criarElemento('li', undefined, 'evento-log');
    item.append(
      criarElemento('span', `T${evento.turno}`, 'log-turno'),
      criarElemento('span', `${evento.autor}: `, 'log-autor'),
      criarElemento('span', evento.mensagem, 'log-mensagem'),
    );
    log.append(item);
  }
  log.scrollTop = log.scrollHeight;
}

/** Preenche e mostra a tela de resultado. */
function renderizarResultado(duelo: Duelo): void {
  const resultado = duelo.resultado;
  if (resultado === null) {
    return;
  }
  exigirElemento<HTMLElement>('texto-resultado').textContent =
    `${resultado.vencedor.personagem.nome} (Jogador ${
      resultado.vencedor.numero
    }) venceu o duelo em ${resultado.turnos} turno(s).`;
  mostrarTela('resultado');
}

/** Liga os botões fixos do HTML. */
function configurarBotoesFixos(): void {
  exigirElemento<HTMLButtonElement>('btn-iniciar').addEventListener(
    'click',
    iniciarCriacao,
  );

  exigirElemento<HTMLButtonElement>('btn-revanche').addEventListener(
    'click',
    () => {
      const duelo = jogo.duelo;
      if (duelo === null) {
        reiniciarTudo();
        return;
      }
      try {
        duelo.reiniciar();
        limparMensagem();
        renderizarArena();
      } catch (erro) {
        mostrarErro(erro);
      }
    },
  );

  exigirElemento<HTMLButtonElement>('btn-novo-duelo').addEventListener(
    'click',
    reiniciarTudo,
  );
}

configurarBotoesFixos();
mostrarTela('menu');
