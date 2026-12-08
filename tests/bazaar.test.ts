/**
 * Suíte de testes automatizados da Arena de Batalha 2.0 — Edição O Bazar.
 * Sem frameworks externos (TypeScript puro).
 *
 * Execução: `npm test`
 */
import {
  Alquimista,
  Arqueiro,
  Barbaro,
  Invocador,
  Item,
  Paladino,
  Vampiro,
} from '../src/models/index.js';
import {
  CatalogoItens,
  CatalogoSkills,
  CicloDeDias,
  EncontroEvento,
  GeradorDeEncontros,
  ModoArenaFantasmas,
  ModoDuelo,
  ModoSobrevivencia,
  MotorBatalhaTicks,
  RegistroJogadores,
  SistemaOuro,
  Tabuleiro,
} from '../src/engine/index.js';
import {
  BatalhaInvalidaError,
  FantasmaInvalidoError,
  InventarioCheioError,
  JogadorDerrotadoError,
  JogadorDuplicadoError,
  JogadorNaoEncontradoError,
  MunicaoInsuficienteError,
  OuroInsuficienteError,
} from '../src/errors/index.js';

let aprovados = 0;
let falhas = 0;

function testar(nome: string, fn: () => void): void {
  try {
    fn();
    aprovados += 1;
    console.log(`  ✔ ${nome}`);
  } catch (erro) {
    falhas += 1;
    console.error(`  ✘ ${nome}:`, erro instanceof Error ? erro.message : erro);
  }
}

function afirmar(condicao: boolean, mensagem: string): void {
  if (!condicao) {
    throw new Error(mensagem);
  }
}

function afirmarErro<T extends Error>(
  fn: () => void,
  classeErro: new (...args: never[]) => T,
  descricao: string,
): void {
  try {
    fn();
  } catch (erro) {
    if (erro instanceof classeErro) {
      return;
    }
    throw new Error(
      `${descricao}: esperava ${classeErro.name}, recebeu ${(erro as Error).name}`,
    );
  }
  throw new Error(`${descricao}: esperava lançar ${classeErro.name}, mas não lançou erro.`);
}

function criarItemTeste(
  id: string,
  nome: string,
  custoOuro: number,
  tags: string[],
  efeito = 'Causa dano ao inimigo.',
  recargaSegundos: number | null = 3.0,
): Item {
  return new Item({
    id,
    nome,
    classe: 'Neutro',
    tags,
    tipo: recargaSegundos !== null ? 'Ativo' : 'Passivo',
    recargaSegundos,
    custoOuro,
    municao: null,
    efeito,
  });
}

console.log('=== Suíte O Bazar — Arena de Batalha 2.0 ===');

// Cenário 1: Comportamento próprio das 6 classes
testar('C01 — Habilidades distintas das 6 classes (Fúria, Roubo de Vida, Ouro→Escudo, Munição, Criaturas)', () => {
  const barbaro = new Barbaro('b1', 'Kael');
  const danoCheio = barbaro.calcularDano();
  barbaro.receberDano(60, true);
  afirmar(
    barbaro.calcularDano() > danoCheio,
    'Bárbaro com vida reduzida deve causar mais dano (Fúria).',
  );

  const vampiro = new Vampiro('v1', 'Draven');
  const alvo = new Barbaro('alvo', 'Alvo');
  vampiro.receberDano(30, true);
  const vidaAntes = vampiro.vida;
  vampiro.atacar(alvo);
  afirmar(
    vampiro.vida > vidaAntes && vampiro.vida <= vampiro.vidaMaxima,
    'Vampiro deve recuperar vida ao atacar sem ultrapassar vidaMaxima.',
  );

  const paladino = new Paladino('p1', 'Aurelia');
  paladino.ganharOuro(10);
  const escudoAntes = paladino.escudo;
  paladino.converterOuroEmEscudo(5);
  afirmar(paladino.escudo > escudoAntes, 'Paladino deve converter ouro em escudo.');

  const invocador = new Invocador('i1', 'Orion');
  const dano1 = invocador.calcularDano();
  invocador.invocarCriatura('Lobo Espectral');
  afirmar(invocador.calcularDano() > dano1, 'Invocador deve escalar dano com mais criaturas.');

  const arqueiro = new Arqueiro('a1', 'Lyra');
  afirmar(arqueiro.aceleracao > barbaro.aceleracao, 'Arqueiro deve possuir alta Aceleração.');
});

// Cenário 2: Ciclo Dia/Noite, Renda Diária e Juros Compostos (skill_08)
testar('C02 — Ciclo Dia/Noite (Horas 1-6), Renda Diária e Juros Compostos (skill_08)', () => {
  const heroi = new Paladino('p-dia', 'Solaris');
  heroi.ganharOuro(20); // saldo = 25g
  const ciclo = new CicloDeDias(5, 5, 6);
  const skillJuros = CatalogoSkills.buscarPorId('skill_08')!;

  afirmar(ciclo.obterPeriodo(1) === 'DIA', 'Hora 1 deve ser DIA.');
  afirmar(ciclo.obterTipoDeRound(3) === 'PVE', 'Hora 3 deve ser PVE.');
  afirmar(ciclo.obterPeriodo(4) === 'NOITE', 'Hora 4 deve ser NOITE.');
  afirmar(ciclo.obterTipoDeRound(6) === 'PVP', 'Hora 6 deve ser PVP.');

  let res = ciclo.avancarHora(heroi, [skillJuros]); // 2
  res = ciclo.avancarHora(heroi, [skillJuros]); // 3
  res = ciclo.avancarHora(heroi, [skillJuros]); // 4
  res = ciclo.avancarHora(heroi, [skillJuros]); // 5
  res = ciclo.avancarHora(heroi, [skillJuros]); // 6
  res = ciclo.avancarHora(heroi, [skillJuros]); // Dia 2, Hora 1

  afirmar(res.virouDia && res.diaAtual === 2 && res.horaAtual === 1, 'Deve virar para Dia 2 Hora 1.');
  afirmar(
    res.resumoViradaDia?.jurosExtras === 2 && res.resumoViradaDia?.rendaBase === 5,
    'Com 25g e skill_08, deve receber 5g de renda + 2g de juros.',
  );
  afirmar(heroi.ouro === 32, `Saldo esperado 32g, obtido ${heroi.ouro}g.`);
});

// Cenário 3: Economia, Venda completa (onSell), Comprador Especial e Upgrade Automático
testar('C03 — Venda com onSell (skill_09), Comprador Especial (+1g), Ferro Afia Ferro (skill_13) e Upgrade automático', () => {
  const heroi = new Barbaro('b-eco', 'Mercador');
  const tab = new Tabuleiro(10);
  const barganha = CatalogoSkills.buscarPorId('skill_09')!;
  const ferro = CatalogoSkills.buscarPorId('skill_13')!;
  tab.adicionarOuPromoverSkill(barganha, heroi);
  tab.adicionarOuPromoverSkill(ferro, heroi);

  const adaga = criarItemTeste('arma_01', 'Adaga', 4, ['Arma']);
  const aq1 = tab.adquirirItem(adaga);
  afirmar(!aq1.fezUpgrade, 'Primeira compra não deve ser upgrade.');

  // Segunda cópia do mesmo ID -> Upgrade automático Bronze -> Prata + dispara skill_13
  const aq2 = tab.adquirirItem(adaga);
  afirmar(aq2.fezUpgrade && aq2.itemAfetado.raridade === 'Prata', 'Cópia deve promover para Prata.');
  afirmar(
    aq2.itemAfetado.bonusPoderPermanente > 0,
    'Skill Ferro Afia Ferro deve aumentar poder permanente do item mais à esquerda.',
  );

  // Venda com comprador especializado em Arma + skill_09 (Barganha de Mercado)
  const vidaAntes = heroi.vidaMaxima;
  const ouroAntes = heroi.ouro;
  const instId = tab.itens[0].instanciaId;
  const venda = tab.venderItem(instId, heroi, { tagCompradorEspecial: 'Arma' })!;

  afirmar(venda.bonusComprador === 1, 'Comprador especializado deve pagar +1g extra.');
  afirmar(venda.bonusSkills >= 1, 'Skill Barganha de Mercado deve pagar +1g extra.');
  afirmar(heroi.vidaMaxima > vidaAntes, 'Skill Barganha de Mercado deve aumentar Vida Máxima.');
  afirmar(heroi.ouro === ouroAntes + venda.ouroTotal, 'Ouro total deve ser creditado.');
});

// Cenário 4: Catálogo das 20 Skills Passivas + Motor por Ticks (Bênção Solar, Último Fôlego e Tempestade)
testar('C04 — Catálogo de 20 Skills Passivas e ativação no MotorBatalhaTicks (Bênção Solar + Último Fôlego + Tempestade)', () => {
  const todas = CatalogoSkills.listarTodas();
  afirmar(todas.length === 20, `Esperava 20 skills, encontrou ${todas.length}.`);

  const heroi = new Paladino('p-tick', 'Guardião');
  const inimigo = new Barbaro('e-tick', 'Colosso');
  const bencaoSolar = CatalogoSkills.buscarPorId('skill_18')!;
  const ultimoFolego = CatalogoSkills.buscarPorId('skill_20')!;

  const arma = criarItemTeste('espada_t', 'Espada Teste', 4, ['Arma'], 'Causa dano.', 2.0);
  const motor = new MotorBatalhaTicks(
    heroi,
    [{ instanciaId: 'j1', item: arma }],
    inimigo,
    [{ instanciaId: 'i1', item: arma.clonar() }],
    {
      periodo: 'DIA',
      skillsJogador: [bencaoSolar, ultimoFolego],
      tempoLimiteSegundos: 45,
    },
  );

  const primeiroTick = motor.avancarTick(0.1);
  afirmar(
    primeiroTick.skillsDisparadasJogador.includes('skill_18') && heroi.escudo >= 20,
    'Bênção Solar deve disparar no início do combate de Dia concedendo Escudo.',
  );

  // Força golpe fatal no herói para validar Último Fôlego (skill_20)
  heroi.receberDano(9999, true);
  // Recria cenário limpo onde o motor aplica dano fatal durante o tick
  const heroi2 = new Arqueiro('a-fatal', 'Sobrevivente');
  heroi2.receberDano(heroi2.vida - 1, true);
  const motorFatal = new MotorBatalhaTicks(
    heroi2,
    [],
    new Barbaro('b-fatal', 'Carrasco'),
    [{ instanciaId: 'i-f', item: criarItemTeste('m_fatal', 'Martelo', 8, ['Arma'], 'Dano alto.', 1.0) }],
    { periodo: 'NOITE', skillsJogador: [ultimoFolego], tempoLimiteSegundos: 45 },
  );
  let salvou = false;
  for (let i = 0; i < 30 && !motorFatal.encerrada; i += 1) {
    const r = motorFatal.avancarTick(0.1);
    if (r.skillsDisparadasJogador.includes('skill_20')) {
      salvou = true;
      break;
    }
  }
  afirmar(salvou && heroi2.estaVivo(), 'Último Fôlego (skill_20) deve salvar o jogador com 1 PV e Escudo.');
});

// Cenário 5: Os 10 Encontros Polimórficos e Opção Secreta com Tag Amigo
testar('C05 — Os 10 Encontros polimórficos e opção secreta da Criatura Misteriosa (tag Amigo)', () => {
  const dez = GeradorDeEncontros.listarOsDezEncontrosBase();
  afirmar(dez.length === 10, `Esperava 10 encontros distintos, encontrou ${dez.length}.`);

  const tresHora1 = GeradorDeEncontros.gerarTresCartasDaHora(1, 'DIA');
  const tresHora3 = GeradorDeEncontros.gerarTresCartasDaHora(3, 'DIA');
  afirmar(tresHora1.length === 3 && tresHora3.length === 3, 'Cada hora deve oferecer 3 cartas.');

  const criatura = GeradorDeEncontros.criarCriaturaMisteriosa() as EncontroEvento;
  const heroi = new Invocador('inv-1', 'Orion');
  const tab = new Tabuleiro(10);
  const catalogo = new CatalogoItens();

  const opcoesSemAmigo = criatura.obterOpcoes({
    personagem: heroi,
    classeItem: 'Invocador',
    tabuleiro: tab,
    catalogoItens: catalogo,
    periodo: 'DIA',
  });
  afirmar(
    !opcoesSemAmigo.some((o) => o.secreta),
    'Sem item com tag Amigo, a opção secreta não deve aparecer.',
  );

  tab.adquirirItem(criarItemTeste('amigo_1', 'Lobo Companheiro', 4, ['Amigo']));
  const opcoesComAmigo = criatura.obterOpcoes({
    personagem: heroi,
    classeItem: 'Invocador',
    tabuleiro: tab,
    catalogoItens: catalogo,
    periodo: 'DIA',
  });
  const secreta = opcoesComAmigo.find((o) => o.secreta);
  afirmar(Boolean(secreta), 'Com item de tag Amigo, deve liberar a opção secreta.');
  const resSecreta = secreta!.executar({
    personagem: heroi,
    classeItem: 'Invocador',
    tabuleiro: tab,
    catalogoItens: catalogo,
    periodo: 'DIA',
  });
  afirmar(Boolean(resSecreta.skillRecebida) && tab.skills.length === 1, 'Opção secreta deve conceder 1 Skill gratuita.');
});

// Cenário 6: Os 3 Modos de Batalha e Serialização Base64 de Fantasma
testar('C06 — Os 3 modos de batalha (Duelo, Arena de Fantasmas Base64 e Sobrevivência)', () => {
  const a = new Barbaro('duelo-a', 'Kael');
  const b = new Arqueiro('duelo-b', 'Lyra');
  const duelo = new ModoDuelo(a, b);
  duelo.iniciarBatalha();
  while (duelo.emAndamento) {
    duelo.executarTurno();
  }
  afirmar(a.vida === a.vidaMaxima && b.vida === b.vidaMaxima, 'Duelo deve restaurar vida ao final.');

  // Exportação e importação Base64 de Fantasma preservando itens e skills
  a.adicionarSkillId('skill_01');
  const snap = a.toSnapshot([{ id: 'neutro_07', raridade: 'Prata' }]);
  const codigo = ModoArenaFantasmas.exportarCodigoFantasma(snap);
  const importado = ModoArenaFantasmas.importarCodigoFantasma(codigo);
  afirmar(
    importado.nome === 'Kael' &&
      importado.skillsIds?.includes('skill_01') === true &&
      importado.itens?.[0]?.raridade === 'Prata',
    'Snapshot Base64 deve preservar nome, itens e skillsIds.',
  );

  const sobrev = new ModoSobrevivencia(new Paladino('s1', 'Aurelia'), [
    new Arqueiro('f1', 'Fantasma 1'),
  ]);
  sobrev.iniciarBatalha();
  sobrev.executarTurno();
  afirmar(sobrev.logBatalha.length > 0, 'Sobrevivência deve registrar turnos no log.');
});

// Cenário 7: Todas as Exceções Personalizadas obrigatórias
testar('C07 — Lançamento das exceções personalizadas (7 classes de erro)', () => {
  const reg = new RegistroJogadores();
  const h1 = new Barbaro('id-1', 'Ragnar');
  reg.cadastrar(h1);
  afirmarErro(
    () => reg.cadastrar(new Paladino('id-2', 'Ragnar')),
    JogadorDuplicadoError,
    'Nome duplicado',
  );
  afirmarErro(() => reg.buscarPorId('nao-existe'), JogadorNaoEncontradoError, 'ID inexistente');

  afirmarErro(
    () => new ModoDuelo(h1, h1).iniciarBatalha(),
    BatalhaInvalidaError,
    'Duelo contra si mesmo',
  );

  const morto = new Arqueiro('morto', 'Derrotado');
  morto.receberDano(9999, true);
  afirmarErro(() => morto.atacar(h1), JogadorDerrotadoError, 'Derrotado tentando atacar');

  afirmarErro(
    () => new SistemaOuro().pagarReroll(h1, 999),
    OuroInsuficienteError,
    'Reroll sem ouro',
  );

  const alq = new Alquimista('alq-1', 'Vesper');
  for (let i = 0; i < 4; i += 1) {
    alq.lancarPocao(new Barbaro(`alvo-${i}`, `Alvo${i}`), 'VENENO');
  }
  afirmarErro(
    () => alq.lancarPocao(h1, 'QUEIMADURA'),
    MunicaoInsuficienteError,
    'Alquimista sem munição',
  );

  afirmarErro(
    () => ModoArenaFantasmas.importarCodigoFantasma('###codigo-invalido###'),
    FantasmaInvalidoError,
    'Código Base64 corrompido',
  );

  const tabCheio = new Tabuleiro(3, 4);
  const grande = criarItemTeste('g1', 'Altar Gigante', 9, ['Propriedade']);
  for (let i = 0; i < 5; i += 1) {
    tabCheio.adquirirItem(criarItemTeste(`g_${i}`, `Grande ${i}`, 9, ['Propriedade']), true);
  }
  afirmarErro(
    () => tabCheio.adquirirItem(grande, true),
    InventarioCheioError,
    'Tabuleiro e mochila cheios',
  );
});

console.log(`\nResultado O Bazar: ${aprovados}/${aprovados + falhas} cenários aprovados.`);
if (falhas > 0) {
  throw new Error(`${falhas} cenário(s) falharam na suíte O Bazar.`);
}
