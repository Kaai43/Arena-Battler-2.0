/**
 * Testes automatizados do elenco de seis classes.
 *
 * Sem framework: usa `assert` manual e um contexto determinístico.
 * Execução: `npm test` (compila com tsc e roda o JS gerado).
 */

import { CONFIG } from '../integracao/nucleo/Config.js';
import { Personagem } from '../integracao/nucleo/Personagem.js';
import {
  Atordoado,
  Veneno,
} from '../integracao/nucleo/EfeitoDeStatus.js';
import {
  Ataque,
  Atributo,
  ClasseDePersonagem,
  Combatente,
  ContextoDeHabilidade,
  Distancia,
  ModoDeJogo,
  ResultadoDeDano,
  TagDeCombate,
  TipoDeAlvo,
  TipoDeDano,
  TipoDeEfeito,
  TODAS_AS_CLASSES,
} from '../integracao/nucleo/Tipos.js';
import { JogadorDerrotadoError } from '../integracao/modos-d3lwin/excecoes/JogadorDerrotadoError.js';
import { MunicaoInsuficienteError } from '../integracao/modos-d3lwin/excecoes/MunicaoInsuficienteError.js';
import { OuroInsuficienteError } from '../integracao/modos-d3lwin/excecoes/OuroInsuficienteError.js';
import { BatalhaInvalidaError } from '../integracao/modos-d3lwin/excecoes/BatalhaInvalidaError.js';
import { CriacaoInvalidaError } from '../integracao/modos-d3lwin/excecoes/CriacaoInvalidaError.js';
import { JogadorDeDuelo } from '../integracao/modos-d3lwin/JogadorDeDuelo.js';
import { Jogo } from '../integracao/modos-d3lwin/Jogo.js';
import { Duelo } from '../integracao/modos-d3lwin/modos/Duelo.js';
import { REGISTRO_DE_CLASSES } from '../integracao/classes/personagens.js';
import { Barbaro } from '../integracao/classes/Barbaro.js';
import { Paladino } from '../integracao/classes/Paladino.js';
import { Arqueiro } from '../integracao/classes/Arqueiro.js';
import { Alquimista } from '../integracao/classes/Alquimista.js';
import { Invocador } from '../integracao/classes/Invocador.js';
import { Vampiro } from '../integracao/classes/Vampiro.js';
import {
  EspiritoElemental,
  GuardiaoRunico,
} from '../integracao/classes/Criaturas.js';

declare const process: { exitCode: number };

// ---------------------------------------------------------------------------
// Infraestrutura de teste
// ---------------------------------------------------------------------------

class ContextoDeTeste implements ContextoDeHabilidade {
  public readonly modo: ModoDeJogo;
  public readonly aliados: Personagem[];
  public readonly inimigos: Combatente[];
  public acaoConsumida = false;
  private readonly valores: number[];

  public constructor(opcoes: {
    modo?: ModoDeJogo;
    aliados?: Personagem[];
    inimigos?: Combatente[];
    aleatorios?: number[];
  } = {}) {
    this.modo = opcoes.modo ?? ModoDeJogo.SOLO;
    this.aliados = opcoes.aliados ?? [];
    this.inimigos = opcoes.inimigos ?? [];
    this.valores = [...(opcoes.aleatorios ?? [0.5])];
  }

  public proximoAleatorio(): number {
    if (this.valores.length > 1) {
      return this.valores.shift() ?? 0.5;
    }
    return this.valores[0] ?? 0.5;
  }

  public consumirAcao(): void {
    this.acaoConsumida = true;
  }
}

class CombatenteFake implements Combatente {
  public readonly nome: string;
  public readonly tags: ReadonlySet<TagDeCombate>;
  public readonly pontosDeVida = 10_000;
  public readonly pontosDeVidaMaximos = 10_000;
  public readonly defesaFisica = 0;
  public readonly defesaMagica = 0;
  public readonly esquiva = 0;
  public ultimoDano = 0;

  public constructor(nome = 'Alvo', tags: TagDeCombate[] = []) {
    this.nome = nome;
    this.tags = new Set(tags);
  }

  public estaVivo(): boolean {
    return true;
  }

  public temTag(tag: TagDeCombate): boolean {
    return this.tags.has(tag);
  }

  public receberDano(ataque: Ataque): ResultadoDeDano {
    this.ultimoDano = ataque.danoBruto;
    return {
      danoBruto: ataque.danoBruto,
      danoMitigado: 0,
      danoInterceptado: 0,
      danoFinal: ataque.danoBruto,
      esquivou: false,
      critico: false,
      morreu: false,
    };
  }

  public sofrerDanoDireto(quantidade: number): number {
    return quantidade;
  }

  public aplicarEfeito(): boolean {
    return true;
  }

  public removerEfeito(): boolean {
    return true;
  }

  public temEfeito(): boolean {
    return false;
  }
}

/** Contexto sem crítico e com acerto garantido. */
function contextoDeterministico(
  inimigos: Combatente[] = [],
  aliados: Personagem[] = [],
): ContextoDeTeste {
  return new ContextoDeTeste({
    aleatorios: [0.5, 0.99],
    inimigos,
    aliados,
  });
}

function assert(condicao: boolean, mensagem: string): void {
  if (!condicao) throw new Error(mensagem);
}

function esperaErro<T extends Error>(
  classe: new (...args: never[]) => T,
  corpo: () => void,
): T {
  try {
    corpo();
  } catch (erro) {
    if (erro instanceof classe) return erro;
    throw new Error(`Esperava ${classe.name}, recebeu ${String(erro)}.`);
  }
  throw new Error(`Esperava ${classe.name}, mas nada foi lançado.`);
}

// ---------------------------------------------------------------------------
// Apoio ao modo Duelo
// ---------------------------------------------------------------------------

/** Distribui os 20 pontos do nível 5, completando o restante em FORÇA. */
function distribuicaoDePontos(
  adicionais: Partial<Record<Atributo, number>> = {},
): Record<Atributo, number> {
  const pontos: Record<Atributo, number> = {
    [Atributo.FORCA]: 0,
    [Atributo.AGILIDADE]: 0,
    [Atributo.RESISTENCIA]: 0,
    [Atributo.VITALIDADE]: 0,
    [Atributo.INTELIGENCIA]: 0,
    [Atributo.CARISMA]: 0,
  };
  let soma = 0;
  for (const atributo of Object.values(Atributo) as Atributo[]) {
    const valor = adicionais[atributo] ?? 0;
    pontos[atributo] = valor;
    soma += valor;
  }
  const total = (CONFIG.duelo.nivelInicial - 1) * CONFIG.pontosPorNivel;
  pontos[Atributo.FORCA] += total - soma;
  return pontos;
}

/** Nomes das três primeiras habilidades desbloqueadas da classe. */
function habilidadesPadrao(classe: ClasseDePersonagem): readonly string[] {
  const personagem = REGISTRO_DE_CLASSES[classe].criar(
    'Auxiliar',
    CONFIG.duelo.nivelInicial,
  );
  return personagem.habilidades
    .filter((habilidade) => habilidade.desbloqueada(personagem))
    .slice(0, CONFIG.duelo.habilidadesEquipadas)
    .map((habilidade) => habilidade.nome);
}

/** Cria um jogador de duelo válido para os testes. */
function criarJogadorDeTeste(
  numero: 1 | 2,
  classe: ClasseDePersonagem,
  nome: string,
  adicionais: Partial<Record<Atributo, number>> = {},
  habilidades?: readonly string[],
): JogadorDeDuelo {
  return JogadorDeDuelo.criar(numero, {
    nome,
    classe,
    pontos: distribuicaoDePontos(adicionais),
    habilidades: habilidades ?? habilidadesPadrao(classe),
  });
}

let aprovados = 0;
const falhas: string[] = [];

function teste(nome: string, corpo: () => void): void {
  try {
    corpo();
    aprovados += 1;
  } catch (erro) {
    const detalhe = erro instanceof Error ? erro.message : String(erro);
    falhas.push(`${nome}: ${detalhe}`);
  }
}

// ---------------------------------------------------------------------------
// Elenco
// ---------------------------------------------------------------------------

teste('O elenco possui exatamente seis classes e todas as fábricas criam', () => {
  assert(TODAS_AS_CLASSES.length === 6, 'deveria haver 6 classes');
  const instancias: Personagem[] = [
    new Barbaro('B', 1),
    new Paladino('P', 1),
    new Arqueiro('A', 1),
    new Alquimista('Q', 1),
    new Invocador('I', 1),
    new Vampiro('V', 1),
  ];
  const classes = instancias.map((p) => p.classe).sort();
  assert(
    classes.join(',') === [...TODAS_AS_CLASSES].sort().join(','),
    'as classes criadas divergem do enum',
  );
});

teste('Bárbaro ganha dano conforme perde vida e nunca desce de 1 PV', () => {
  const barbaro = new Barbaro('Ragnar', 5);
  const alvo = new CombatenteFake();
  const danoCheio = barbaro.atacarBasico(
    alvo,
    contextoDeterministico([alvo]),
  ).danoFinal;

  barbaro.sofrerDanoDireto(barbaro.pontosDeVida - 1);
  assert(barbaro.pontosDeVida === 1, 'deveria ficar com 1 PV');
  const danoFerido = barbaro.atacarBasico(
    alvo,
    contextoDeterministico([alvo]),
  ).danoFinal;

  assert(
    danoFerido > danoCheio,
    `dano ferido (${danoFerido}) deveria superar o cheio (${danoCheio})`,
  );
  assert(barbaro.pontosDeVida >= 1, 'não pode morrer ao atacar');
});

teste('Vampiro drena vida no ataque e respeita a vida máxima', () => {
  const vampiro = new Vampiro('Drakul', 5);
  const alvo = new CombatenteFake();
  vampiro.sofrerDanoDireto(vampiro.pontosDeVida - 10);
  const vidaAntes = vampiro.pontosDeVida;

  const resultado = vampiro.atacarBasico(
    alvo,
    contextoDeterministico([alvo]),
  );
  assert(resultado.danoFinal > 0, 'ataque deveria causar dano');
  assert(vampiro.pontosDeVida > vidaAntes, 'deveria recuperar vida');

  vampiro.curar(1_000);
  const segundo = vampiro.atacarBasico(
    alvo,
    contextoDeterministico([alvo]),
  );
  assert(segundo.danoFinal > 0, 'segundo ataque deveria causar dano');
  assert(
    vampiro.pontosDeVida === vampiro.pontosDeVidaMaximos,
    `cura deveria parar no máximo (${vampiro.pontosDeVida}/${vampiro.pontosDeVidaMaximos})`,
  );
});

teste('Paladino converte ouro em escudo e lança OuroInsuficienteError', () => {
  const paladino = new Paladino('Lancelot', 5);
  const cfg = CONFIG.paladino.economia;
  const ouroAntes = paladino.ouro;
  const pontos = paladino.converterOuroEmEscudo(10);

  assert(pontos > 0, 'deveria gerar escudo');
  assert(
    paladino.escudo === pontos,
    `escudo ${paladino.escudo} deveria ser ${pontos}`,
  );
  assert(paladino.ouro === ouroAntes - 10, 'deveria gastar 10 de ouro');

  const erro = esperaErro(OuroInsuficienteError, () =>
    paladino.converterOuroEmEscudo(paladino.ouro + 1),
  );
  assert(erro instanceof OuroInsuficienteError, 'tipo do erro');
  assert(cfg.escudoMaximoDoPaladino > 0, 'teto configurado');
});

teste('Alquimista gasta munição, envenena e falha sem reagentes', () => {
  const alquimista = new Alquimista('Paracelso', 5);
  const alvo = new Arqueiro('Cobaia', 5);
  const contexto = contextoDeterministico([alvo]);

  const municaoAntes = alquimista.municao;
  const frasco = alquimista.usarHabilidade(
    'Frasco Ácido',
    contexto,
    [alvo],
  );
  assert(frasco.sucesso, frasco.mensagem);
  assert(
    alquimista.municao === municaoAntes - 1,
    'Frasco Ácido deveria gastar 1 de munição',
  );

  const vidaAntes = alvo.pontosDeVida;
  const bomba = alquimista.usarHabilidade(
    'Bomba de Fumaça Tóxica',
    contexto,
    [alvo],
  );
  assert(bomba.sucesso, bomba.mensagem);
  alvo.finalizarTurno(contexto);
  assert(alvo.pontosDeVida < vidaAntes, 'Veneno deveria causar dano por turno');

  alquimista.recuperarTotalmente();
  alquimista.municao = 0;
  esperaErro(MunicaoInsuficienteError, () =>
    alquimista.usarHabilidade('Frasco Ácido', contexto, [alvo]),
  );
});

teste('Invocador escala com criaturas e elas agem no fim do turno', () => {
  const invocador = new Invocador('Morgana', 5);
  const alvo = new Arqueiro('Alvo', 5);
  const contexto = contextoDeterministico([alvo]);

  const base = invocador.bonusDeCriaturas;
  const invocacao = invocador.usarHabilidade(
    'Invocar Espírito Elemental',
    contexto,
    [],
  );
  assert(invocacao.sucesso, invocacao.mensagem);
  assert(invocador.criaturasAtivas === 1, 'deveria ter 1 criatura');
  assert(
    invocador.bonusDeCriaturas > base,
    'bônus deveria crescer com a criatura',
  );

  const vidaAntes = alvo.pontosDeVida;
  invocador.finalizarTurno(contexto);
  assert(alvo.pontosDeVida < vidaAntes, 'criatura deveria atacar o inimigo');
  assert(invocador.criaturasAtivas === 1, 'criatura deveria seguir ativa');
});

teste('Segunda criatura amplia o bônus e o guardião absorve dano', () => {
  const invocador = new Invocador('Senhora das Feras', 5);
  invocador.adicionarCriatura(new EspiritoElemental(30, 4, 10));
  const umBonus = invocador.bonusDeCriaturas;
  invocador.adicionarCriatura(new EspiritoElemental(30, 4, 10));
  assert(
    invocador.bonusDeCriaturas === umBonus * 2,
    'bônus deveria dobrar com duas criaturas',
  );

  invocador.criaturas[0]?.sofrerDano(1_000);
  invocador.adicionarCriatura(new GuardiaoRunico(40, 4, 12));
  const vidaAntes = invocador.pontosDeVida;
  const ataque: Ataque = {
    origem: new CombatenteFake('Atacante'),
    danoBruto: 10,
    tipo: TipoDeDano.FISICO,
    distancia: Distancia.CORPO_A_CORPO,
    chanceDeAcerto: 1,
    chanceDeCritico: 0,
    multiplicadorCritico: 1.5,
  };
  const guardiao = invocador.criaturas.find(
    (criatura): criatura is GuardiaoRunico =>
      criatura instanceof GuardiaoRunico,
  );
  const vidaDoGuardiao = guardiao?.vida ?? 0;
  invocador.receberDano(ataque, contextoDeterministico());
  assert(
    (guardiao?.vida ?? 0) < vidaDoGuardiao,
    'o guardião deveria perder vida ao absorver',
  );
  assert(
    invocador.pontosDeVida >= vidaAntes - 1,
    'o dano no Invocador deveria ser reduzido',
  );
});

teste('Personagem derrotado lança JogadorDerrotadoError ao agir', () => {
  const arqueiro = new Arqueiro('Legolas', 5);
  arqueiro.sofrerDanoDireto(arqueiro.pontosDeVida);
  assert(!arqueiro.estaVivo(), 'deveria estar derrotado');

  esperaErro(JogadorDerrotadoError, () =>
    arqueiro.atacarBasico(
      new CombatenteFake(),
      contextoDeterministico(),
    ),
  );
  esperaErro(JogadorDerrotadoError, () =>
    arqueiro.usarHabilidade('Tiro Crítico', contextoDeterministico(), []),
  );
});

teste('Escudo absorve dano antes da vida', () => {
  const paladino = new Paladino('Escudeiro', 5);
  paladino.adicionarEscudo(50);
  const vidaAntes = paladino.pontosDeVida;
  const ataque: Ataque = {
    origem: new CombatenteFake('Atacante'),
    danoBruto: 40,
    tipo: TipoDeDano.FISICO,
    distancia: Distancia.CORPO_A_CORPO,
    chanceDeAcerto: 1,
    chanceDeCritico: 0,
    multiplicadorCritico: 1.5,
  };
  paladino.receberDano(ataque, contextoDeterministico());
  assert(paladino.escudo < 50, 'escudo deveria ser consumido');
  assert(
    paladino.pontosDeVida === vidaAntes,
    'vida não deveria cair enquanto há escudo',
  );
});

teste('Controle concede imunidade após o término', () => {
  const alvo = new Arqueiro('Controlado', 5);
  alvo.aplicarEfeito(new Atordoado(1, alvo));
  assert(!alvo.podeAgir, 'Atordoado deveria impedir a ação');
  alvo.finalizarTurno(contextoDeterministico());
  assert(alvo.podeAgir, 'deveria voltar a agir');
  assert(
    alvo.temEfeito(TipoDeEfeito.IMUNIDADE_A_CONTROLE),
    'deveria receber imunidade pós-controle',
  );
});

teste('Veneno tem dano por turno configurado', () => {
  const alvo = new Arqueiro('Envenenado', 5);
  const veneno = new Veneno(4, 3);
  alvo.aplicarEfeito(veneno);
  assert(alvo.temEfeito(TipoDeEfeito.VENENO), 'deveria estar envenenado');
  const vidaAntes = alvo.pontosDeVida;
  alvo.finalizarTurno(contextoDeterministico());
  assert(alvo.pontosDeVida <= vidaAntes - 1, 'Veneno deveria ferir');
});

// ---------------------------------------------------------------------------
// Modo Duelo
// ---------------------------------------------------------------------------

teste('Criação rejeita distribuição de pontos acima do saldo', () => {
  const classe = ClasseDePersonagem.BARBARO;
  const pontos = distribuicaoDePontos();
  pontos[Atributo.FORCA] += 1;
  const erro = esperaErro(CriacaoInvalidaError, () =>
    JogadorDeDuelo.criar(1, {
      nome: 'Excesso',
      classe,
      pontos,
      habilidades: habilidadesPadrao(classe),
    }),
  );
  assert(
    erro.message.includes('Distribua exatamente'),
    'a mensagem deveria orientar o saldo exato',
  );
});

teste('Criação rejeita personagem com pontos sobrando', () => {
  const classe = ClasseDePersonagem.BARBARO;
  const pontos = distribuicaoDePontos();
  pontos[Atributo.FORCA] -= 1;
  esperaErro(CriacaoInvalidaError, () =>
    JogadorDeDuelo.criar(1, {
      nome: 'Sobrando',
      classe,
      pontos,
      habilidades: habilidadesPadrao(classe),
    }),
  );
});

teste('Criação exige três habilidades conhecidas e desbloqueadas', () => {
  const classe = ClasseDePersonagem.ARQUEIRO;
  const tres = habilidadesPadrao(classe);
  esperaErro(CriacaoInvalidaError, () =>
    JogadorDeDuelo.criar(1, {
      nome: 'Duas',
      classe,
      pontos: distribuicaoDePontos(),
      habilidades: tres.slice(0, 2),
    }),
  );
  esperaErro(CriacaoInvalidaError, () =>
    JogadorDeDuelo.criar(1, {
      nome: 'Fantasma',
      classe,
      pontos: distribuicaoDePontos(),
      habilidades: [tres[0], tres[1], 'Habilidade Fantasma'],
    }),
  );
});

teste('Ordem do duelo segue a iniciativa, alterna e desempata por sorteio', () => {
  const j1 = criarJogadorDeTeste(1, ClasseDePersonagem.BARBARO, 'Ragnar');
  const j2 = criarJogadorDeTeste(2, ClasseDePersonagem.PALADINO, 'Lancelot');
  const duelo = new Duelo(j1, j2, () => 0.5);
  assert(duelo.jogadorDaVez.numero === 1, 'maior iniciativa deveria começar');
  duelo.executar({ tipo: 'PASSAR' });
  assert(duelo.jogadorDaVez.numero === 2, 'a vez deveria alternar');
  duelo.executar({ tipo: 'PASSAR' });
  assert(duelo.jogadorDaVez.numero === 1, 'a vez deveria voltar ao jogador 1');

  const a = criarJogadorDeTeste(1, ClasseDePersonagem.BARBARO, 'Empate A');
  const b = criarJogadorDeTeste(2, ClasseDePersonagem.BARBARO, 'Empate B');
  assert(
    new Duelo(a, b, () => 0.1).jogadorDaVez.numero === 1,
    'sorteio baixo deveria manter o jogador 1',
  );
  assert(
    new Duelo(a, b, () => 0.9).jogadorDaVez.numero === 2,
    'sorteio alto deveria colocar o jogador 2',
  );
});

teste('Duelo encerra no 0 de vida e bloqueia ações posteriores', () => {
  const j1 = criarJogadorDeTeste(1, ClasseDePersonagem.BARBARO, 'Vencedor');
  const j2 = criarJogadorDeTeste(2, ClasseDePersonagem.PALADINO, 'Derrotado');
  const duelo = new Duelo(j1, j2, () => 0.5);
  assert(duelo.jogadorDaVez.numero === 1, 'o bárbaro deveria começar');

  const alvo = duelo.oponente.personagem;
  alvo.sofrerDanoDireto(alvo.pontosDeVida);
  const eventos = duelo.executar({ tipo: 'PASSAR' });

  assert(duelo.encerrado, 'o duelo deveria encerrar');
  assert(
    duelo.resultado !== null && duelo.resultado.vencedor.numero === 1,
    'o jogador 1 deveria vencer',
  );
  assert(
    eventos.some((evento) => evento.mensagem.includes('venceu')),
    'o log deveria anunciar o vencedor',
  );
  esperaErro(BatalhaInvalidaError, () =>
    duelo.executar({ tipo: 'PASSAR' }),
  );
});

teste('Habilidade em recarga não consome o turno', () => {
  const j1 = criarJogadorDeTeste(1, ClasseDePersonagem.BARBARO, 'Ragnar');
  const j2 = criarJogadorDeTeste(2, ClasseDePersonagem.PALADINO, 'Lancelot');
  const duelo = new Duelo(j1, j2, () => 0.5);
  const daVez = duelo.jogadorDaVez;
  const oponente = duelo.oponente;
  const habilidade = daVez.habilidadesEquipadas.find(
    (candidata) => candidata.cooldownAtual(daVez.personagem.nivel) > 0,
  );
  if (habilidade === undefined) {
    throw new Error('o jogador da vez deveria ter habilidade com recarga');
  }

  const contexto = new ContextoDeTeste({
    modo: ModoDeJogo.DUELO,
    aliados: [daVez.personagem],
    inimigos: [oponente.personagem],
    aleatorios: [0.5, 0.99],
  });
  const alvos =
    habilidade.tipoDeAlvo === TipoDeAlvo.INIMIGO ||
    habilidade.tipoDeAlvo === TipoDeAlvo.INIMIGOS_EM_AREA
      ? [oponente.personagem]
      : [daVez.personagem];
  const uso = daVez.personagem.usarHabilidade(
    habilidade.nome,
    contexto,
    alvos,
  );
  assert(uso.sucesso, uso.mensagem);

  const turnoAntes = duelo.turno;
  const vezAntes = daVez.numero;
  const eventos = duelo.executar({
    tipo: 'HABILIDADE',
    nome: habilidade.nome,
  });

  assert(duelo.turno === turnoAntes, 'o turno não deveria avançar');
  assert(duelo.jogadorDaVez.numero === vezAntes, 'a vez não deveria trocar');
  assert(
    eventos.some((evento) => evento.mensagem.includes('não usa')),
    'o log deveria registrar a falha',
  );
});

teste('Revanche restaura vida, mana, efeitos e recargas', () => {
  const j1 = criarJogadorDeTeste(1, ClasseDePersonagem.PALADINO, 'Tanque');
  const j2 = criarJogadorDeTeste(2, ClasseDePersonagem.BARBARO, 'Dano');
  const duelo = new Duelo(j1, j2, () => 0.5);
  const p1 = j1.personagem;

  p1.sofrerDanoDireto(10);
  const habilidade = p1.habilidades.find(
    (candidata) => candidata.cooldownAtual(p1.nivel) > 0,
  );
  if (habilidade === undefined) {
    throw new Error('o Paladino deveria ter habilidade com recarga');
  }
  const contexto = new ContextoDeTeste({
    modo: ModoDeJogo.DUELO,
    aliados: [p1],
    inimigos: [j2.personagem],
    aleatorios: [0.5, 0.99],
  });
  const alvos =
    habilidade.tipoDeAlvo === TipoDeAlvo.INIMIGO ||
    habilidade.tipoDeAlvo === TipoDeAlvo.INIMIGOS_EM_AREA
      ? [j2.personagem]
      : [p1];
  const uso = p1.usarHabilidade(habilidade.nome, contexto, alvos);
  assert(uso.sucesso, uso.mensagem);
  p1.aplicarEfeito(new Veneno(3, 3));

  assert(p1.pontosDeVida < p1.pontosDeVidaMaximos, 'deveria estar ferido');
  assert(p1.efeitosAtivos.length > 0, 'deveria ter efeito ativo');
  assert(
    p1.habilidades.some((candidata) => candidata.recargaRestante > 0),
    'deveria ter recarga ativa',
  );

  duelo.reiniciar();

  assert(
    p1.pontosDeVida === p1.pontosDeVidaMaximos,
    'a vida deveria ser restaurada',
  );
  assert(p1.mana === p1.manaMaxima, 'a mana deveria ser restaurada');
  assert(p1.efeitosAtivos.length === 0, 'os efeitos deveriam ser removidos');
  assert(
    p1.habilidades.every((candidata) => candidata.recargaRestante === 0),
    'as recargas deveriam zerar',
  );
  assert(duelo.log.length === 0, 'o log deveria ser limpo');
  assert(duelo.turno === 1, 'o turno deveria voltar a 1');
  assert(!duelo.encerrado, 'o duelo deveria continuar aberto');
});

teste('Jogo exige os dois jogadores e descarta tudo em novoDuelo', () => {
  const jogo = new Jogo(() => 0.5);
  esperaErro(BatalhaInvalidaError, () => jogo.iniciarDuelo());

  jogo.criarJogador(1, {
    nome: 'Um',
    classe: ClasseDePersonagem.BARBARO,
    pontos: distribuicaoDePontos(),
    habilidades: habilidadesPadrao(ClasseDePersonagem.BARBARO),
  });
  esperaErro(BatalhaInvalidaError, () => jogo.iniciarDuelo());

  jogo.criarJogador(2, {
    nome: 'Dois',
    classe: ClasseDePersonagem.PALADINO,
    pontos: distribuicaoDePontos(),
    habilidades: habilidadesPadrao(ClasseDePersonagem.PALADINO),
  });
  const duelo = jogo.iniciarDuelo();
  assert(!duelo.encerrado, 'o duelo deveria começar aberto');

  jogo.novoDuelo();
  assert(
    jogo.jogador1 === null && jogo.jogador2 === null && jogo.duelo === null,
    'novoDuelo deveria limpar jogadores e duelo',
  );
});

// ---------------------------------------------------------------------------
// Resultado
// ---------------------------------------------------------------------------

for (const falha of falhas) {
  console.error(`FALHOU: ${falha}`);
}
const total = aprovados + falhas.length;
console.log(`${aprovados}/${total} testes aprovados.`);
if (falhas.length > 0) {
  process.exitCode = 1;
}
