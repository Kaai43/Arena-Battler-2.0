/**
 * Testes automatizados das novas habilidades e das extensões de núcleo.
 *
 * Sem framework: usa apenas `assert` manual e um contexto determinístico.
 * Execução: `npm test` (compila com tsc e roda o JS gerado).
 */

import { CONFIG } from '../2 - Jogadores/nucleo/Config';
import { Habilidade } from '../2 - Jogadores/nucleo/Habilidade';
import { Personagem } from '../2 - Jogadores/nucleo/Personagem';
import {
  Atordoado,
  Berserk,
  EfeitoDeBarreira,
  EfeitoModificadorDeDano,
  ImunidadeADebuffs,
  Lentidao,
  ProtecaoDivina,
  Queimadura,
  Regeneracao,
  Sangramento,
  Veneno,
} from '../2 - Jogadores/nucleo/EfeitoDeStatus';
import {
  alvoDeProvocacao,
  alvoEhVulneravelAoSagrado,
} from '../2 - Jogadores/nucleo/Helpers';
import {
  Ataque,
  Atributo,
  Combatente,
  ContextoDeHabilidade,
  Distancia,
  Elemento,
  ModoDeJogo,
  ResultadoDeDano,
  TagDeCombate,
  TipoDeDano,
  TipoDeEfeito,
} from '../2 - Jogadores/nucleo/Tipos';
import { Guerreiro } from '../2 - Jogadores/personagens/Guerreiro';
import { Arqueiro } from '../2 - Jogadores/personagens/Arqueiro';
import { Curandeiro } from '../2 - Jogadores/personagens/Curandeiro';
import { Clerigo } from '../2 - Jogadores/personagens/Clerigo';
import { Barbaro } from '../2 - Jogadores/personagens/Barbaro';
import { Paladino } from '../2 - Jogadores/personagens/Paladino';
import { Mago } from '../2 - Jogadores/personagens/Mago';
import { Invocador } from '../2 - Jogadores/personagens/Invocador';
import { Necromante } from '../2 - Jogadores/personagens/Necromante';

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

function assert(condicao: boolean, mensagem: string): void {
  if (!condicao) throw new Error(mensagem);
}

function quase(actual: number, esperado: number, epsilon = 0.001): void {
  assert(
    Math.abs(actual - esperado) <= epsilon,
    `esperado ${esperado}, recebido ${actual}`,
  );
}

function habilidade(personagem: Personagem, nome: string): Habilidade {
  const encontrada = personagem.habilidades.find(
    (candidata) => candidata.nome === nome,
  );
  if (encontrada === undefined) {
    throw new Error(`Habilidade "${nome}" não encontrada.`);
  }
  return encontrada;
}

function ataqueFake(
  origem: Combatente,
  tipo: TipoDeDano,
  distancia: Distancia,
  danoBruto = 100,
): Ataque {
  return {
    origem,
    danoBruto,
    tipo,
    distancia,
    chanceDeAcerto: 1,
    chanceDeCritico: 0,
    multiplicadorCritico: 1.5,
  };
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
// Núcleo: efeitos
// ---------------------------------------------------------------------------

teste('EfeitoModificadorDeDano aplica multiplicador geral', () => {
  const alvo = new Guerreiro('Alvo', 10);
  const efeito = new EfeitoModificadorDeDano({
    tipo: TipoDeEfeito.ARMADURA_QUEBRADA,
    nome: 'Teste',
    duracao: 2,
    multiplicadorDeDanoRecebido: 1.2,
  });
  quase(
    efeito.modificarDanoRecebido(
      alvo,
      100,
      ataqueFake(alvo, TipoDeDano.FISICO, Distancia.CORPO_A_CORPO),
    ),
    120,
  );
});

teste('EfeitoModificadorDeDano respeita filtro de distância', () => {
  const alvo = new Guerreiro('Alvo', 10);
  const efeito = new EfeitoModificadorDeDano({
    tipo: TipoDeEfeito.ARMADILHA,
    nome: 'Armadilha',
    duracao: 2,
    multiplicadorDeDanoRecebido: 1.3,
    filtroDeDistanciaRecebida: Distancia.DISTANCIA,
  });
  quase(
    efeito.modificarDanoRecebido(
      alvo,
      100,
      ataqueFake(alvo, TipoDeDano.FISICO, Distancia.CORPO_A_CORPO),
    ),
    100,
  );
  quase(
    efeito.modificarDanoRecebido(
      alvo,
      100,
      ataqueFake(alvo, TipoDeDano.FISICO, Distancia.DISTANCIA),
    ),
    130,
  );
});

teste('EfeitoModificadorDeDano multiplica bônus sagrado', () => {
  const alvo = new Guerreiro('Alvo', 10);
  const efeito = new EfeitoModificadorDeDano({
    tipo: TipoDeEfeito.MARCADO_PELO_JULGAMENTO,
    nome: 'Julgamento',
    duracao: 3,
    multiplicadorDeDanoRecebido: 1.1,
    multiplicadorDeDanoRecebidoSagrado: 1.25,
  });
  quase(
    efeito.modificarDanoRecebido(
      alvo,
      100,
      ataqueFake(alvo, TipoDeDano.SAGRADO, Distancia.DISTANCIA),
    ),
    137.5,
  );
  quase(
    efeito.modificarDanoRecebido(
      alvo,
      100,
      ataqueFake(alvo, TipoDeDano.FISICO, Distancia.DISTANCIA),
    ),
    110,
  );
});

teste('EfeitoDeBarreira absorve parcialmente e esgota', () => {
  const barreira = new EfeitoDeBarreira(
    TipoDeEfeito.BARREIRA_ARCANA,
    'Barreira',
    50,
    3,
  );
  const primeira = barreira.absorverDano(30);
  quase(primeira.absorvido, 30);
  quase(primeira.restante, 0);
  assert(!primeira.esgotou, 'não deveria esgotar com 20 restantes');

  const segunda = barreira.absorverDano(30);
  quase(segunda.absorvido, 20);
  quase(segunda.restante, 10);
  assert(segunda.esgotou, 'deveria esgotar');
});

teste('Atordoado impede ação e concede imunidade pós-controle', () => {
  const alvo = new Guerreiro('Alvo', 10);
  alvo.aplicarEfeito(new Atordoado(1));
  assert(!alvo.podeAgir, 'Atordoado deveria impedir a ação');
  alvo.removerEfeito(TipoDeEfeito.ATORDOADO);
  assert(alvo.podeAgir, 'deveria voltar a agir');
  assert(
    alvo.temEfeito(TipoDeEfeito.IMUNIDADE_A_CONTROLE),
    'deveria receber imunidade pós-controle',
  );
  assert(
    !alvo.aplicarEfeito(new Atordoado(1)),
    'imunidade deveria bloquear novo Atordoado',
  );
});

teste('ImunidadeADebuffs bloqueia negativos e permite positivos', () => {
  const alvo = new Guerreiro('Alvo', 10);
  alvo.aplicarEfeito(new ImunidadeADebuffs(1));
  assert(
    !alvo.aplicarEfeito(new Veneno(5, 3)),
    'Veneno deveria ser bloqueado',
  );
  assert(
    alvo.aplicarEfeito(new Regeneracao(5, 3)),
    'Regeneração deveria passar',
  );
});

teste('removerEfeitosNegativos remove só os negativos', () => {
  const alvo = new Guerreiro('Alvo', 10);
  alvo.aplicarEfeito(new Veneno(5, 3));
  alvo.aplicarEfeito(new Sangramento(5, 3));
  alvo.aplicarEfeito(new Regeneracao(5, 3));
  const removidos = alvo.removerEfeitosNegativos();
  assert(removidos.length === 2, `esperava 2 removidos, veio ${removidos.length}`);
  assert(!alvo.temEfeito(TipoDeEfeito.VENENO), 'Veneno deveria sair');
  assert(!alvo.temEfeito(TipoDeEfeito.SANGRAMENTO), 'Sangramento deveria sair');
  assert(alvo.temEfeito(TipoDeEfeito.REGENERACAO), 'Regeneração deveria ficar');
});

// ---------------------------------------------------------------------------
// Núcleo: Habilidade
// ---------------------------------------------------------------------------

teste('Habilidade cobra mana, inicia cooldown e limita usos', () => {
  const curandeiro = new Curandeiro('Cura', 10);
  const aliado = new Guerreiro('Aliado', 10);
  const contexto = new ContextoDeTeste({
    modo: ModoDeJogo.PARTY,
    aliados: [curandeiro, aliado],
  });
  const reviver = habilidade(curandeiro, 'Reviver');
  assert(reviver.usosMaximosPorCombate === 1, 'Reviver deveria ter 1 uso');

  aliado.sofrerDanoDireto(aliado.pontosDeVida);
  const manaAntes = curandeiro.mana;
  const resultado = reviver.usar(curandeiro, contexto, [aliado]);
  assert(resultado.sucesso, `Reviver falhou: ${resultado.mensagem}`);
  assert(curandeiro.mana < manaAntes, 'deveria gastar mana');
  assert(reviver.recargaRestante > 0, 'deveria iniciar cooldown');

  reviver.zerarCooldown();
  const segundo = reviver.usar(curandeiro, contexto, [aliado]);
  assert(!segundo.sucesso, 'segundo uso deveria falhar');
  assert(
    segundo.mensagem.includes('máximo de vezes'),
    `mensagem inesperada: ${segundo.mensagem}`,
  );
});

// ---------------------------------------------------------------------------
// Mago: foco, maestria e herança
// ---------------------------------------------------------------------------

teste('Mago exige 10 usos e razão 2x para foco', () => {
  const mago = new Mago('Mago', 10);
  for (let i = 0; i < 9; i += 1) mago.registrarUsoDeElemento(Elemento.FOGO);
  assert(!mago.focoEmElemento(Elemento.FOGO), '9 usos não deveria liberar');
  mago.registrarUsoDeElemento(Elemento.FOGO);
  assert(mago.focoEmElemento(Elemento.FOGO), '10 usos deveria liberar');

  for (let i = 0; i < 6; i += 1) mago.registrarUsoDeElemento(Elemento.GELO);
  assert(
    !mago.focoEmElemento(Elemento.FOGO),
    '10 usos contra 6 de gelo não satisfaz a razão 2x',
  );
  for (let i = 0; i < 4; i += 1) mago.registrarUsoDeElemento(Elemento.FOGO);
  assert(mago.focoEmElemento(Elemento.FOGO), '14 usos contra 6 satisfaz a razão 2x');
});

teste('Mago exige 6 usos em cada elemento para maestria', () => {
  const mago = new Mago('Mago', 10);
  for (const elemento of [Elemento.FOGO, Elemento.GELO, Elemento.RAIO]) {
    for (let i = 0; i < 5; i += 1) mago.registrarUsoDeElemento(elemento);
  }
  assert(!mago.temMaestriaElemental, '5 usos em cada não deveria bastar');
  for (const elemento of [Elemento.FOGO, Elemento.GELO, Elemento.RAIO]) {
    mago.registrarUsoDeElemento(elemento);
  }
  assert(mago.temMaestriaElemental, '6 usos em cada deveria bastar');
});

teste('Invocador e Necromante não herdam as magias novas', () => {
  const nomesMago = new Mago('Mago', 10).habilidades.map((h) => h.nome);
  assert(nomesMago.includes('Escudo Arcano'), 'Mago deveria ter Escudo Arcano');
  assert(nomesMago.includes('Cataclismo'), 'Mago deveria ter Cataclismo');

  const nomesInvocador = new Invocador('Invocador', 10).habilidades.map(
    (h) => h.nome,
  );
  assert(
    !nomesInvocador.includes('Escudo Arcano'),
    'Invocador não deveria herdar Escudo Arcano',
  );
  assert(
    nomesInvocador.includes('Invocar Familiar'),
    'Invocador deveria manter suas habilidades',
  );

  const nomesNecromante = new Necromante('Necromante', 10).habilidades.map(
    (h) => h.nome,
  );
  assert(
    !nomesNecromante.includes('Cataclismo'),
    'Necromante não deveria herdar Cataclismo',
  );
  assert(
    nomesNecromante.includes('Drenar Vida'),
    'Necromante deveria manter suas habilidades',
  );
});

// ---------------------------------------------------------------------------
// Guerreiro
// ---------------------------------------------------------------------------

teste('Golpe Giratório atinge todos os vivos e ignora mortos', () => {
  const guerreiro = new Guerreiro('Guerreiro', 10);
  const alvoA = new Guerreiro('A', 50);
  const alvoB = new Guerreiro('B', 50);
  const morto = new Guerreiro('Morto', 50);
  morto.sofrerDanoDireto(morto.pontosDeVida);
  const contexto = new ContextoDeTeste({ inimigos: [alvoA, alvoB, morto] });

  const resultado = habilidade(guerreiro, 'Golpe Giratório').usar(
    guerreiro,
    contexto,
  );
  assert(resultado.sucesso, resultado.mensagem);
  assert(resultado.alvosAfetados.length === 2, 'deveria atingir 2 vivos');
  assert(alvoA.pontosDeVida < alvoA.pontosDeVidaMaximos, 'A deveria perder PV');
  assert(alvoB.pontosDeVida < alvoB.pontosDeVidaMaximos, 'B deveria perder PV');
  assert(morto.pontosDeVida === 0, 'morto não deveria ser tocado');
});

teste('Quebra-Armadura aplica vulnerabilidade sem empilhar duração', () => {
  const guerreiro = new Guerreiro('Guerreiro', 10);
  const alvo = new Guerreiro('Alvo', 50);
  const contexto = new ContextoDeTeste({ inimigos: [alvo] });

  const resultado = habilidade(guerreiro, 'Quebra-Armadura').usar(
    guerreiro,
    contexto,
  );
  assert(resultado.sucesso, resultado.mensagem);
  const efeito = alvo.obterEfeito(TipoDeEfeito.ARMADURA_QUEBRADA);
  assert(efeito !== undefined, 'deveria aplicar Armadura Quebrada');
  const duracaoInicial = efeito?.duracao ?? 0;

  alvo.aplicarEfeito(
    new EfeitoModificadorDeDano({
      tipo: TipoDeEfeito.ARMADURA_QUEBRADA,
      nome: 'Armadura Quebrada',
      duracao: duracaoInicial,
      multiplicadorDeDanoRecebido: 1.2,
    }),
  );
  const apos = alvo.obterEfeito(TipoDeEfeito.ARMADURA_QUEBRADA);
  assert(
    (apos?.duracao ?? 0) <= duracaoInicial + 1,
    'reaplicação não deveria somar durações',
  );
  quase(
    apos?.modificarDanoRecebido(
      alvo,
      100,
      ataqueFake(alvo, TipoDeDano.FISICO, Distancia.CORPO_A_CORPO),
    ) ?? 0,
    120,
  );
});

teste('Segundo Fôlego cura, remove Sangramento e não remove Veneno', () => {
  const guerreiro = new Guerreiro('Guerreiro', 10);
  guerreiro.sofrerDanoDireto(60);
  guerreiro.aplicarEfeito(new Sangramento(5, 3));
  guerreiro.aplicarEfeito(new Veneno(5, 3));
  const vidaAntes = guerreiro.pontosDeVida;
  const contexto = new ContextoDeTeste();

  const resultado = habilidade(guerreiro, 'Segundo Fôlego').usar(
    guerreiro,
    contexto,
  );
  assert(resultado.sucesso, resultado.mensagem);
  assert(guerreiro.pontosDeVida > vidaAntes, 'deveria curar');
  assert(
    !guerreiro.temEfeito(TipoDeEfeito.SANGRAMENTO),
    'deveria remover Sangramento',
  );
  assert(
    guerreiro.temEfeito(TipoDeEfeito.VENENO),
    'não deveria remover Veneno',
  );
});

teste('Segundo Fôlego falha com vida cheia e sem Sangramento', () => {
  const guerreiro = new Guerreiro('Guerreiro', 10);
  const contexto = new ContextoDeTeste();
  const resultado = habilidade(guerreiro, 'Segundo Fôlego').usar(
    guerreiro,
    contexto,
  );
  assert(!resultado.sucesso, 'deveria falhar');
  assert(resultado.mensagem.includes('não teria efeito'), resultado.mensagem);
});

// ---------------------------------------------------------------------------
// Arqueiro
// ---------------------------------------------------------------------------

teste('Chuva de Flechas aplica Lentidão nos sobreviventes', () => {
  const arqueiro = new Arqueiro('Arqueiro', 10);
  const alvo = new Guerreiro('Alvo', 50);
  const contexto = new ContextoDeTeste({ inimigos: [alvo] });

  const resultado = habilidade(arqueiro, 'Chuva de Flechas').usar(
    arqueiro,
    contexto,
  );
  assert(resultado.sucesso, resultado.mensagem);
  assert(alvo.temEfeito(TipoDeEfeito.LENTIDAO), 'deveria aplicar Lentidão');
});

teste('Mira Afiada força crítico e é consumida pelo Tiro Crítico', () => {
  const arqueiro = new Arqueiro('Arqueiro', 10);
  const alvo = new Guerreiro('Alvo', 50);
  const contexto = new ContextoDeTeste({
    inimigos: [alvo],
    aleatorios: [0.5, 0.99],
  });

  assert(
    habilidade(arqueiro, 'Mira Afiada').usar(arqueiro, contexto).sucesso,
    'Mira Afiada deveria funcionar',
  );
  assert(
    arqueiro.temEfeito(TipoDeEfeito.MIRA_AFIADA),
    'deveria estar com Mira Afiada',
  );

  const tiro = habilidade(arqueiro, 'Tiro Crítico').usar(arqueiro, contexto);
  assert(tiro.sucesso, tiro.mensagem);
  assert(
    !arqueiro.temEfeito(TipoDeEfeito.MIRA_AFIADA),
    'Mira Afiada deveria ser consumida',
  );
});

teste('Recuo Ágil restaura distância e falha quando repetido', () => {
  const arqueiro = new Arqueiro('Arqueiro', 10);
  arqueiro.definirDistanciaMantida(false);
  const contexto = new ContextoDeTeste();
  const recuo = habilidade(arqueiro, 'Recuo Ágil');

  const primeiro = recuo.usar(arqueiro, contexto);
  assert(primeiro.sucesso, primeiro.mensagem);
  assert(arqueiro.estaMantendoDistancia, 'deveria restaurar a distância');
  assert(
    arqueiro.temEfeito(TipoDeEfeito.ESQUIVA_AUMENTADA),
    'deveria ganhar esquiva',
  );

  recuo.zerarCooldown();
  const segundo = recuo.usar(arqueiro, contexto);
  assert(!segundo.sucesso, 'repetir deveria falhar');
  assert(segundo.mensagem.includes('não teria efeito'), segundo.mensagem);
});

teste('Armadilha aplica Imobilizado e vulnerabilidade só à distância', () => {
  const arqueiro = new Arqueiro('Arqueiro', 10);
  const alvo = new Guerreiro('Alvo', 50);
  const contexto = new ContextoDeTeste({ inimigos: [alvo] });

  const resultado = habilidade(arqueiro, 'Armadilha').usar(arqueiro, contexto);
  assert(resultado.sucesso, resultado.mensagem);
  assert(alvo.temEfeito(TipoDeEfeito.IMOBILIZADO), 'deveria imobilizar');
  const efeito = alvo.obterEfeito(TipoDeEfeito.ARMADILHA);
  assert(efeito !== undefined, 'deveria aplicar vulnerabilidade');
  quase(
    efeito?.modificarDanoRecebido(
      alvo,
      100,
      ataqueFake(alvo, TipoDeDano.FISICO, Distancia.CORPO_A_CORPO),
    ) ?? 0,
    100,
  );
  quase(
    efeito?.modificarDanoRecebido(
      alvo,
      100,
      ataqueFake(alvo, TipoDeDano.FISICO, Distancia.DISTANCIA),
    ) ?? 0,
    130,
  );
});

// ---------------------------------------------------------------------------
// Curandeiro
// ---------------------------------------------------------------------------

teste('Cura em Grupo custa 1,5x a Cura Simples e cura todos os vivos', () => {
  const curandeiro = new Curandeiro('Curandeiro', 10);
  const aliadoA = new Guerreiro('A', 10);
  const aliadoB = new Guerreiro('B', 10);
  const morto = new Guerreiro('Morto', 10);
  morto.sofrerDanoDireto(morto.pontosDeVida);
  aliadoA.sofrerDanoDireto(50);
  aliadoB.sofrerDanoDireto(50);
  curandeiro.sofrerDanoDireto(30);
  const contexto = new ContextoDeTeste({
    modo: ModoDeJogo.PARTY,
    aliados: [curandeiro, aliadoA, aliadoB, morto],
  });

  const cura = habilidade(curandeiro, 'Cura em Grupo');
  quase(
    cura.custoDeManaBase,
    CONFIG.curandeiro.curaSimples.custoDeMana *
      CONFIG.curandeiro.curaEmGrupo.multiplicadorDeCustoDaCuraSimples,
  );
  const resultado = cura.usar(curandeiro, contexto);
  assert(resultado.sucesso, resultado.mensagem);
  assert(aliadoA.pontosDeVida > aliadoA.pontosDeVidaMaximos - 50, 'A curado');
  assert(aliadoB.pontosDeVida > aliadoB.pontosDeVidaMaximos - 50, 'B curado');
  assert(curandeiro.pontosDeVida > curandeiro.pontosDeVidaMaximos - 30, 'C curado');
  assert(morto.pontosDeVida === 0, 'morto não deveria ser curado');
});

teste('Escudo de Luz aplica barreira no aliado', () => {
  const curandeiro = new Curandeiro('Curandeiro', 10);
  const aliado = new Guerreiro('Aliado', 10);
  const contexto = new ContextoDeTeste({
    modo: ModoDeJogo.PARTY,
    aliados: [curandeiro, aliado],
  });

  const resultado = habilidade(curandeiro, 'Escudo de Luz').usar(
    curandeiro,
    contexto,
    [aliado],
  );
  assert(resultado.sucesso, resultado.mensagem);
  assert(
    aliado.temEfeito(TipoDeEfeito.BARREIRA_DE_LUZ),
    'deveria aplicar barreira',
  );
});

teste('Reviver falha em SOLO e revive com 30% em PARTY', () => {
  const curandeiroSolo = new Curandeiro('Solo', 10);
  const mortoSolo = new Guerreiro('Morto', 10);
  mortoSolo.sofrerDanoDireto(mortoSolo.pontosDeVida);
  const contextoO = new ContextoDeTeste({ modo: ModoDeJogo.SOLO });
  const solo = habilidade(curandeiroSolo, 'Reviver').usar(
    curandeiroSolo,
    contextoO,
    [mortoSolo],
  );
  assert(!solo.sucesso, 'deveria falhar em SOLO');
  assert(solo.mensagem.includes('SOLO'), solo.mensagem);

  const curandeiro = new Curandeiro('Curandeiro', 10);
  const morto = new Guerreiro('Morto', 10);
  morto.sofrerDanoDireto(morto.pontosDeVida);
  const contexto = new ContextoDeTeste({
    modo: ModoDeJogo.PARTY,
    aliados: [curandeiro, morto],
  });
  const resultado = habilidade(curandeiro, 'Reviver').usar(
    curandeiro,
    contexto,
    [morto],
  );
  assert(resultado.sucesso, resultado.mensagem);
  assert(morto.estaVivo(), 'deveria reviver');
  quase(
    morto.pontosDeVida,
    Math.floor(morto.pontosDeVidaMaximos * 0.3),
    1,
  );
});

// ---------------------------------------------------------------------------
// Clérigo
// ---------------------------------------------------------------------------

teste('Exorcismo usa 2,5x contra vulneráveis e 0,8x contra resistentes', () => {
  const clerigo = new Clerigo('Clérigo', 10);
  const vulneravel = new CombatenteFake('Vulnerável', [
    TagDeCombate.MORTO_VIVO,
  ]);
  const resistente = new CombatenteFake('Resistente');
  const contextoV = new ContextoDeTeste({
    inimigos: [vulneravel],
    aleatorios: [0.99],
  });
  const contextoR = new ContextoDeTeste({
    inimigos: [resistente],
    aleatorios: [0.99],
  });

  const exorcismo = habilidade(clerigo, 'Exorcismo');
  assert(exorcismo.usar(clerigo, contextoV, [vulneravel]).sucesso, 'vulnerável');
  exorcismo.zerarCooldown();
  assert(exorcismo.usar(clerigo, contextoR, [resistente]).sucesso, 'resistente');

  quase(vulneravel.ultimoDano / resistente.ultimoDano, 2.5 / 0.8, 0.01);
  assert(alvoEhVulneravelAoSagrado(vulneravel), 'tag deveria contar');
  assert(!alvoEhVulneravelAoSagrado(resistente), 'sem tag não deveria contar');
});

teste('Purificar remove debuffs, mantém buffs e concede imunidade', () => {
  const clerigo = new Clerigo('Clérigo', 10);
  const aliado = new Guerreiro('Aliado', 10);
  aliado.aplicarEfeito(new Veneno(5, 3));
  aliado.aplicarEfeito(new Lentidao(0.3, 3));
  aliado.aplicarEfeito(new Regeneracao(5, 3));
  const contexto = new ContextoDeTeste({
    modo: ModoDeJogo.PARTY,
    aliados: [clerigo, aliado],
  });

  const resultado = habilidade(clerigo, 'Purificar').usar(
    clerigo,
    contexto,
    [aliado],
  );
  assert(resultado.sucesso, resultado.mensagem);
  assert(!aliado.temEfeito(TipoDeEfeito.VENENO), 'Veneno deveria sair');
  assert(!aliado.temEfeito(TipoDeEfeito.LENTIDAO), 'Lentidão deveria sair');
  assert(
    aliado.temEfeito(TipoDeEfeito.REGENERACAO),
    'Regeneração deveria ficar',
  );
  assert(
    aliado.temEfeito(TipoDeEfeito.IMUNIDADE_A_DEBUFFS),
    'deveria conceder imunidade',
  );
  assert(
    !aliado.aplicarEfeito(new Veneno(5, 3)),
    'imunidade deveria bloquear novo debuff',
  );
});

teste('Julgamento Divino aplica +10% geral e +25% sagrado', () => {
  const clerigo = new Clerigo('Clérigo', 10);
  const alvo = new Guerreiro('Alvo', 50);
  const contexto = new ContextoDeTeste({ inimigos: [alvo] });

  const resultado = habilidade(clerigo, 'Julgamento Divino').usar(
    clerigo,
    contexto,
    [alvo],
  );
  assert(resultado.sucesso, resultado.mensagem);
  const efeito = alvo.obterEfeito(TipoDeEfeito.MARCADO_PELO_JULGAMENTO);
  assert(efeito !== undefined, 'deveria marcar o alvo');
  quase(
    efeito?.modificarDanoRecebido(
      alvo,
      100,
      ataqueFake(alvo, TipoDeDano.FISICO, Distancia.DISTANCIA),
    ) ?? 0,
    110,
  );
  quase(
    efeito?.modificarDanoRecebido(
      alvo,
      100,
      ataqueFake(alvo, TipoDeDano.SAGRADO, Distancia.DISTANCIA),
    ) ?? 0,
    137.5,
  );
});

// ---------------------------------------------------------------------------
// Bárbaro
// ---------------------------------------------------------------------------

teste('Golpe Devastador cobra 10% da vida atual e respeita piso de 1 PV', () => {
  const barbaro = new Barbaro('Bárbaro', 10);
  const alvo = new CombatenteFake('Alvo');
  const contexto = new ContextoDeTeste({ inimigos: [alvo] });

  const vidaAntes = barbaro.pontosDeVida;
  const resultado = habilidade(barbaro, 'Golpe Devastador').usar(
    barbaro,
    contexto,
    [alvo],
  );
  assert(resultado.sucesso, resultado.mensagem);
  quase(
    vidaAntes - barbaro.pontosDeVida,
    Math.floor(vidaAntes * CONFIG.barbaro.golpeDevastador.fracaoDeVidaAtualComoCusto),
    1,
  );

  barbaro.sofrerDanoDireto(barbaro.pontosDeVida - 1);
  const golpe = habilidade(barbaro, 'Golpe Devastador');
  golpe.zerarCooldown();
  assert(golpe.usar(barbaro, contexto, [alvo]).sucesso, 'deveria funcionar com 1 PV');
  assert(barbaro.pontosDeVida === 1, 'não deveria ficar abaixo de 1 PV');
});

teste('Grito Intimidador reduz o dano causado pelos inimigos', () => {
  const barbaro = new Barbaro('Bárbaro', 10);
  const alvo = new Guerreiro('Alvo', 50);
  const contexto = new ContextoDeTeste({ inimigos: [alvo] });

  const resultado = habilidade(barbaro, 'Grito Intimidador').usar(
    barbaro,
    contexto,
  );
  assert(resultado.sucesso, resultado.mensagem);
  const efeito = alvo.obterEfeito(TipoDeEfeito.INTIMIDADO);
  assert(efeito !== undefined, 'deveria intimidar');
  quase(
    efeito?.modificarDanoCausado(alvo, 100, TipoDeDano.FISICO) ?? 0,
    80,
  );
});

teste('Sede de Sangue exige Berserk, cura 10% e termina com o Berserk', () => {
  const barbaro = new Barbaro('Bárbaro', 10);
  const contexto = new ContextoDeTeste();
  const sede = habilidade(barbaro, 'Sede de Sangue');

  assert(!sede.usar(barbaro, contexto).sucesso, 'deveria falhar sem Berserk');

  barbaro.aplicarEfeito(new Berserk(1.5, 3, barbaro));
  sede.zerarCooldown();
  assert(sede.usar(barbaro, contexto).sucesso, 'deveria funcionar com Berserk');

  barbaro.sofrerDanoDireto(100);
  const vidaAntes = barbaro.pontosDeVida;
  barbaro.registrarDanoCausado(100);
  quase(barbaro.pontosDeVida - vidaAntes, 10, 1);

  barbaro.removerEfeito(TipoDeEfeito.BERSERK);
  barbaro.iniciarTurno(contexto);
  assert(
    !barbaro.temEfeito(TipoDeEfeito.SEDE_DE_SANGUE),
    'Sede deveria terminar sem Berserk',
  );
});

// ---------------------------------------------------------------------------
// Paladino
// ---------------------------------------------------------------------------

teste('Martelo da Justiça escala com Resistência', () => {
  const paladino = new Paladino('Paladino', 10);
  const alvo = new CombatenteFake('Alvo');
  const contexto = new ContextoDeTeste({
    inimigos: [alvo],
    aleatorios: [0.99],
  });

  const resultado = habilidade(paladino, 'Martelo da Justiça').usar(
    paladino,
    contexto,
    [alvo],
  );
  assert(resultado.sucesso, resultado.mensagem);
  const esperado =
    (paladino.ataqueFisico *
      CONFIG.paladino.marteloDaJustica.multiplicadorDeAtaque +
      paladino.atributo(Atributo.RESISTENCIA) *
        CONFIG.paladino.marteloDaJustica.multiplicadorDeResistencia +
      CONFIG.paladino.marteloDaJustica.danoBase) *
    paladino.eficienciaDasHabilidades;
  quase(alvo.ultimoDano, esperado, 1);
});

teste('Provocar aplica Provocado e o helper força o alvo', () => {
  const paladino = new Paladino('Paladino', 10);
  const inimigo = new Guerreiro('Inimigo', 50);
  const contexto = new ContextoDeTeste({
    modo: ModoDeJogo.PARTY,
    aliados: [paladino],
    inimigos: [inimigo],
  });

  const resultado = habilidade(paladino, 'Provocar').usar(paladino, contexto);
  assert(resultado.sucesso, resultado.mensagem);
  assert(
    inimigo.temEfeito(TipoDeEfeito.PROVOCADO),
    'inimigo deveria estar provocado',
  );
  assert(
    alvoDeProvocacao(inimigo) === paladino,
    'helper deveria apontar para o Paladino',
  );
  assert(
    paladino.temEfeito(TipoDeEfeito.PROVOCADO),
    'Paladino deveria receber redução',
  );

  paladino.sofrerDanoDireto(paladino.pontosDeVida);
  assert(
    alvoDeProvocacao(inimigo) === undefined,
    'provocador morto deveria liberar o alvo',
  );
});

teste('Retribuição reflete 20% do dano absorvido', () => {
  const paladino = new Paladino('Paladino', 10);
  const aliado = new Guerreiro('Aliado', 10);
  const atacante = new CombatenteFake('Atacante');
  paladino.definirModoDaProtecao(ModoDeJogo.PARTY);
  paladino.aplicarEfeito(new ProtecaoDivina(0.5, 1000, 3, paladino));

  const contexto = new ContextoDeTeste({
    modo: ModoDeJogo.PARTY,
    aliados: [paladino, aliado],
  });
  const ataque: Ataque = {
    origem: atacante,
    danoBruto: 100,
    tipo: TipoDeDano.FISICO,
    distancia: Distancia.CORPO_A_CORPO,
    chanceDeAcerto: 1,
    chanceDeCritico: 0,
    multiplicadorCritico: 1.5,
  };

  const restante = paladino.interceptarDanoDeAliado(aliado, ataque, contexto);
  assert(restante < 100, 'deveria absorver parte do dano');
  quase(
    atacante.ultimoDano,
    100 * CONFIG.paladino.retribuicao.fracaoRefletida,
    1,
  );
});

teste('Imposição de Mãos cura com base na vida máxima do Paladino', () => {
  const paladino = new Paladino('Paladino', 10);
  const aliado = new Guerreiro('Aliado', 10);
  aliado.sofrerDanoDireto(aliado.pontosDeVida - 1);
  const contexto = new ContextoDeTeste({
    modo: ModoDeJogo.PARTY,
    aliados: [paladino, aliado],
  });

  const resultado = habilidade(paladino, 'Imposição de Mãos').usar(
    paladino,
    contexto,
    [aliado],
  );
  assert(resultado.sucesso, resultado.mensagem);
  const esperado =
    paladino.pontosDeVidaMaximos *
    CONFIG.paladino.imposicaoDeMaos.fracaoDaVidaMaximaDoPaladino;
  quase(resultado.curaRealizada, Math.min(esperado, aliado.pontosDeVidaMaximos - 1), 1);
});

// ---------------------------------------------------------------------------
// Mago: magias novas
// ---------------------------------------------------------------------------

teste('Escudo Arcano aplica barreira pessoal', () => {
  const mago = new Mago('Mago', 10);
  const contexto = new ContextoDeTeste();
  const resultado = habilidade(mago, 'Escudo Arcano').usar(mago, contexto);
  assert(resultado.sucesso, resultado.mensagem);
  assert(
    mago.temEfeito(TipoDeEfeito.BARREIRA_ARCANA),
    'deveria aplicar barreira',
  );
});

teste('Corrente Elétrica atinge até 3 alvos com dano decrescente', () => {
  const mago = new Mago('Mago', 10);
  const alvos = [
    new CombatenteFake('A'),
    new CombatenteFake('B'),
    new CombatenteFake('C'),
    new CombatenteFake('D'),
  ];
  const contexto = new ContextoDeTeste({ inimigos: alvos });

  const resultado = habilidade(mago, 'Corrente Elétrica').usar(
    mago,
    contexto,
    [alvos[0]],
  );
  assert(resultado.sucesso, resultado.mensagem);
  assert(resultado.alvosAfetados.length === 3, 'deveria atingir 3 alvos');
  assert(alvos[0].ultimoDano > alvos[1].ultimoDano, 'dano deveria cair');
  assert(alvos[1].ultimoDano > alvos[2].ultimoDano, 'dano deveria cair');
  assert(alvos[3].ultimoDano === 0, 'quarto alvo não deveria ser atingido');
});

teste('Meditação recupera mana, reduz cooldown e consome a ação', () => {
  const mago = new Mago('Mago', 10);
  const contexto = new ContextoDeTeste();
  const outra = habilidade(mago, 'Bola de Fogo');
  mago.gastarMana(Math.floor(mago.manaMaxima * 0.5));
  outra.iniciarCooldown(mago.nivel);
  const manaAntes = mago.mana;
  const recargaAntes = outra.recargaRestante;

  const resultado = habilidade(mago, 'Meditação').usar(mago, contexto);
  assert(resultado.sucesso, resultado.mensagem);
  assert(mago.mana > manaAntes, 'deveria recuperar mana');
  assert(
    outra.recargaRestante === Math.max(0, recargaAntes - 1),
    'deveria reduzir a recarga em 1',
  );
  assert(contexto.acaoConsumida, 'deveria consumir a ação');
});

teste('Explosão Ígnea consome Queimadura e causa dano extra', () => {
  const mago = new Mago('Mago', 10);
  const semQueimadura = new Guerreiro('Sem', 50);
  const comQueimadura = new Guerreiro('Com', 50);
  comQueimadura.aplicarEfeito(new Queimadura(10, 3, mago));

  const contextoA = new ContextoDeTeste({
    inimigos: [semQueimadura],
    aleatorios: [0.99],
  });
  const contextoB = new ContextoDeTeste({
    inimigos: [comQueimadura],
    aleatorios: [0.99],
  });
  const explosao = habilidade(mago, 'Explosão Ígnea');
  const danoSem = explosao.usar(mago, contextoA, [semQueimadura]);
  explosao.zerarCooldown();
  const danoCom = explosao.usar(mago, contextoB, [comQueimadura]);

  assert(danoSem.sucesso, danoSem.mensagem);
  assert(danoCom.sucesso, danoCom.mensagem);
  assert(
    danoCom.danoCausado > danoSem.danoCausado,
    'queimadura deveria aumentar o dano',
  );
  assert(
    !comQueimadura.temEfeito(TipoDeEfeito.QUEIMADURA),
    'Queimadura deveria ser consumida',
  );
});

// ---------------------------------------------------------------------------
// Resultado
// ---------------------------------------------------------------------------

console.log(`Testes aprovados: ${aprovados}`);
if (falhas.length > 0) {
  console.log(`Falhas: ${falhas.length}`);
  for (const falha of falhas) {
    console.log(` - ${falha}`);
  }
  process.exitCode = 1;
} else {
  console.log('Todos os testes passaram.');
}
