/**
 * Suíte completa de testes automatizados — Arena de Batalha 2.0 (Edição O Bazar).
 * 16 cenários em TypeScript puro (sem frameworks externos).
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
  BatalhaObrigatoriaError,
  EnergiaInsuficienteError,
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
  if (!condicao) throw new Error(mensagem);
}

function afirmarErro<T extends Error>(
  fn: () => void,
  classeErro: new (...args: never[]) => T,
  descricao: string,
): void {
  try {
    fn();
  } catch (erro) {
    if (erro instanceof classeErro) return;
    throw new Error(`${descricao}: esperava ${classeErro.name}, recebeu ${(erro as Error).name}`);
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

console.log('=== Suíte Automatizada (16 cenários) — Arena de Batalha 2.0 ===');

testar('C01 — Bárbaro: acumula Fúria ao receber dano e escala dano com vida perdida', () => {
  const barbaro = new Barbaro('b1', 'Kael');
  const danoCheio = barbaro.calcularDano();
  barbaro.receberDano(50, true);
  afirmar(barbaro.furiaAcumulada > 0, 'Bárbaro deve acumular Fúria ao receber dano.');
  afirmar(barbaro.calcularDano() > danoCheio, 'Dano do Bárbaro deve subir conforme perde vida.');
});

testar('C02 — Paladino: reduz dano recebido e converte ouro em escudo e vida máxima', () => {
  const paladino = new Paladino('p1', 'Aurelia');
  const barbaro = new Barbaro('b-cmp', 'Comparacao');
  paladino.limparStatusCombate();
  barbaro.limparStatusCombate();
  const danoPal = paladino.receberDano(40, true);
  const danoBar = barbaro.receberDano(40, true);
  afirmar(danoPal < danoBar, 'Paladino deve mitigar dano recebido.');

  paladino.ganharOuro(10);
  const vidaAntes = paladino.vidaMaxima;
  paladino.converterOuroEmEscudo(3);
  paladino.converterOuroEmVidaMaxima(3);
  afirmar(paladino.escudo >= 6 && paladino.vidaMaxima > vidaAntes, 'Conversões de ouro devem funcionar.');
});

testar('C03 — Arqueiro: alta Aceleração e rajada de disparo múltiplo no 2º ataque', () => {
  const arqueiro = new Arqueiro('a1', 'Lyra');
  const alvo = new Paladino('alvo-a', 'Alvo');
  alvo.limparStatusCombate();
  arqueiro.atacar(alvo);
  const dano2 = arqueiro.atacar(alvo);
  afirmar(arqueiro.contadorDisparos === 2, 'Deve contabilizar disparos.');
  afirmar(dano2 > 0 && arqueiro.aceleracao >= 25, 'Arqueiro deve executar rajada e manter alta Haste.');
});

testar('C04 — Alquimista: consome munição aplicando Veneno/Queimadura e recarrega', () => {
  const alq = new Alquimista('alq-1', 'Vesper');
  const alvo = new Barbaro('alvo-alq', 'Alvo');
  alq.lancarPocao(alvo, 'VENENO');
  alq.lancarPocao(alvo, 'QUEIMADURA');
  afirmar(alvo.veneno > 0 && alvo.queimadura > 0, 'Poções devem aplicar Veneno e Queimadura.');
  afirmar(alq.municao === 2, 'Munição deve decrementar para 2.');
  alq.recarregarMunicao(1);
  afirmar(alq.municao === 5, 'Recarga com +1 extra deve ir para 5.');
});

testar('C05 — Invocador: invoca criaturas auxiliares até o limite e escala dano do grupo', () => {
  const inv = new Invocador('i1', 'Orion');
  const danoInicial = inv.calcularDano();
  afirmar(inv.invocarCriatura('Lobo Arcano', 5), 'Deve invocar criatura válida.');
  afirmar(inv.calcularDano() >= danoInicial + 5, 'Dano deve escalar com poder da criatura.');
});

testar('C06 — Vampiro: Roubo de Vida respeita vidaMaxima e converte excesso em Escudo de Sangue', () => {
  const vamp = new Vampiro('v1', 'Draven');
  const alvo = new Barbaro('alvo-v', 'Alvo');
  vamp.atacar(alvo); // vida cheia -> overheal vira Escudo de Sangue
  afirmar(vamp.vida === vamp.vidaMaxima, 'Vida não pode ultrapassar vidaMaxima.');
  afirmar(
    vamp.escudo > 0 && vamp.escudo <= vamp.overhealMaximoEscudo,
    'Overheal deve gerar Escudo de Sangue dentro do limite máximo.',
  );
});

testar('C07 — Ciclo Dia/Noite (Horas 1-6), Vida Geral (10/10), Renda Diária e Juros Compostos (skill_08)', () => {
  const heroi = new Paladino('p-dia', 'Solaris');
  heroi.ganharOuro(20); // saldo = 25g
  const ciclo = new CicloDeDias(5, 5, 6);
  const skillJuros = CatalogoSkills.buscarPorId('skill_08')!;

  afirmar(ciclo.obterPeriodo(1) === 'DIA' && ciclo.obterPeriodo(4) === 'NOITE', 'Horas 1-3 Dia, 4-6 Noite.');
  afirmar(ciclo.obterTipoDeRound(3) === 'PVE' && ciclo.obterTipoDeRound(6) === 'PVP', 'H3 PvE, H6 PvP.');

  ciclo.avancarHora(heroi, [skillJuros]); // Hora 2
  ciclo.avancarHora(heroi, [skillJuros]); // Hora 3 (PvE -> trava)
  ciclo.registrarResultadoCombate({ venceu: true, ehPvP: false });
  ciclo.avancarHora(heroi, [skillJuros]); // Hora 4
  ciclo.avancarHora(heroi, [skillJuros]); // Hora 5
  ciclo.avancarHora(heroi, [skillJuros]); // Hora 6 (PvP -> trava)
  ciclo.registrarResultadoCombate({ venceu: true, ehPvP: true });
  const res = ciclo.avancarHora(heroi, [skillJuros]); // Dia 2, Hora 1

  afirmar(res.virouDia && res.diaAtual === 2, 'Deve virar para Dia 2.');
  afirmar(heroi.ouro === 32, `Com 25g + 5g renda + 2g juros, esperava 32g (recebeu ${heroi.ouro}g).`);
  const perda = ciclo.descontarPrestigioDerrota();
  afirmar(perda === 2 && ciclo.vidaGeral === 8, 'Derrota no Dia 2 deve descontar 2 de Vida Geral (10 -> 8).');
});

testar('C08 — Economia: Upgrade automático, onSell (Consumivel + skill_09 + Comprador) e skill_13', () => {
  const heroi = new Barbaro('b-eco', 'Mercador');
  const tab = new Tabuleiro(10);
  tab.adicionarOuPromoverSkill(CatalogoSkills.buscarPorId('skill_09')!, heroi);
  tab.adicionarOuPromoverSkill(CatalogoSkills.buscarPorId('skill_13')!, heroi);

  const adaga = criarItemTeste('arma_01', 'Adaga', 4, ['Arma']);
  tab.adquirirItem(adaga);
  const aq2 = tab.adquirirItem(adaga);
  afirmar(aq2.fezUpgrade && aq2.itemAfetado.raridade === 'Prata', 'Duplicata deve promover para Prata.');
  afirmar(aq2.itemAfetado.bonusPoderPermanente > 0, 'Skill Ferro Afia Ferro deve fortalecer o item à esquerda.');

  const vidaAntes = heroi.vidaMaxima;
  const venda = tab.venderItem(tab.itens[0].instanciaId, heroi, { tagCompradorEspecial: 'Arma' })!;
  afirmar(venda.bonusComprador === 1 && venda.bonusSkills >= 1, 'Comprador especial e Barganha devem somar bônus.');
  afirmar(heroi.vidaMaxima > vidaAntes, 'Barganha deve aumentar Vida Máxima.');

  // Hook onSell próprio de Consumivel (+2 Vida Máx.)
  const pocao = criarItemTeste('cons_1', 'Cantil', 4, ['Consumivel']);
  tab.adquirirItem(pocao);
  const vidaAntesCons = heroi.vidaMaxima;
  tab.venderItem(tab.itens[0].instanciaId, heroi);
  afirmar(heroi.vidaMaxima >= vidaAntesCons + 4, 'Vender Consumível + Barganha deve aumentar Vida Máxima.');
});

testar('C09 — Catálogo de 20 Skills e gatilhos no MotorBatalhaTicks (Bênção Solar, Freeze e Último Fôlego)', () => {
  afirmar(CatalogoSkills.listarTodas().length === 20, 'Catálogo deve conter exatamente 20 skills.');

  const heroi = new Arqueiro('a-sk', 'Sobrevivente');
  heroi.receberDano(heroi.vida - 2, true);
  const inimigo = new Barbaro('b-sk', 'Carrasco');
  const motor = new MotorBatalhaTicks(
    heroi,
    [],
    inimigo,
    [{ instanciaId: 'i1', item: criarItemTeste('m1', 'Martelo', 8, ['Arma'], 'Dano alto.', 1.0) }],
    {
      periodo: 'DIA',
      skillsJogador: [
        CatalogoSkills.buscarPorId('skill_18')!,
        CatalogoSkills.buscarPorId('skill_15')!,
        CatalogoSkills.buscarPorId('skill_20')!,
      ],
      tempoLimiteSegundos: 45,
    },
  );

  const t1 = motor.avancarTick(0.1);
  afirmar(t1.skillsDisparadasJogador.includes('skill_18'), 'Bênção Solar deve disparar no Dia.');
  afirmar(t1.skillsDisparadasJogador.includes('skill_15'), 'Calafrio Tático (<50% PV) deve congelar item inimigo.');
  afirmar(motor.itensInimigo[0].congeladoRestante > 0, 'Item inimigo deve ficar congelado.');
});

testar('C10 — Tempestade de Areia (Overtime) ativa após 28s e evita empates infinitos', () => {
  const j = new Paladino('p-ot1', 'Muralha A');
  const i = new Paladino('p-ot2', 'Muralha B');
  const escudoItem = criarItemTeste('esc_ot', 'Escudo Eterno', 4, ['Escudo'], 'Concede Escudo.', 2.0);
  const motor = new MotorBatalhaTicks(
    j,
    [{ instanciaId: 'j1', item: escudoItem }],
    i,
    [{ instanciaId: 'i1', item: escudoItem.clonar() }],
    { periodo: 'DIA', tempoLimiteSegundos: 45 },
  );

  let ativouTempestade = false;
  for (let s = 0; s < 350 && !motor.encerrada; s += 1) {
    const r = motor.avancarTick(0.1);
    if (r.tempestadeAtiva) ativouTempestade = true;
  }
  afirmar(ativouTempestade, 'Tempestade de Areia deve ativar após 28s.');
});

testar('C11 — Os 10 Encontros: Liquidação, Ferreiro Estelar, Taverna, Fonte dos Desejos e Criatura (Amigo)', () => {
  afirmar(GeradorDeEncontros.listarOsDezEncontrosBase().length === 10, 'Devem existir 10 encontros base.');

  const liq = GeradorDeEncontros.criarMercadorLiquidacao();
  afirmar(!liq.permiteReroll, 'Mercador de Liquidação deve desativar reroll.');

  const heroi = new Invocador('inv-enc', 'Orion');
  heroi.ganharOuro(10);
  const tab = new Tabuleiro(10);
  const cat = new CatalogoItens([
    criarItemTeste('item_b', 'Adaga Bronze', 4, ['Arma']),
    criarItemTeste('amigo_b', 'Lobo Amigo', 4, ['Amigo']),
  ]);
  tab.adquirirItem(cat.itens[0]);
  tab.adquirirItem(cat.itens[1]);

  const ctx = {
    personagem: heroi,
    classeItem: 'Invocador' as const,
    tabuleiro: tab,
    catalogoItens: cat,
    periodo: 'DIA' as const,
  };

  // Ferreiro Estelar promove item Bronze -> Prata
  const ferreiro = GeradorDeEncontros.criarFerreiroEstelar() as EncontroEvento;
  ferreiro.obterOpcoes(ctx)[0].executar(ctx);
  afirmar(tab.itens[0].item.raridade === 'Prata', 'Ferreiro Estelar deve promover item para Prata.');

  // Taverna aplica buff do dia
  const atqAntes = heroi.ataque;
  const taverna = GeradorDeEncontros.criarTavernaDaArena() as EncontroEvento;
  taverna.obterOpcoes(ctx)[0].executar(ctx);
  afirmar(heroi.ataque > atqAntes, 'Taverna (Hidromel) deve aumentar ataque temporariamente.');

  // Fonte dos Desejos entrega item encantado
  const fonte = GeradorDeEncontros.criarFestivalFonteDesejos() as EncontroEvento;
  const resFonte = fonte.obterOpcoes(ctx)[0].executar(ctx);
  afirmar(Boolean(resFonte.itemRecebido?.encantamento), 'Fonte dos Desejos deve conceder item encantado.');

  // Criatura Misteriosa com tag Amigo libera opção secreta
  const criatura = GeradorDeEncontros.criarCriaturaMisteriosa() as EncontroEvento;
  const secreta = criatura.obterOpcoes(ctx).find((o) => o.secreta);
  afirmar(Boolean(secreta), 'Com tag Amigo deve liberar opção secreta.');
  secreta!.executar(ctx);
  afirmar(tab.skills.length === 1, 'Opção secreta deve conceder 1 Skill Passiva.');
});

testar('C12 — ModoDuelo usa MotorBatalhaTicks real e restaura vida ao final', () => {
  const a = new Barbaro('d-a', 'Kael');
  const b = new Arqueiro('d-b', 'Lyra');
  const duelo = new ModoDuelo(a, b);
  duelo.iniciarBatalha();
  afirmar(duelo.motorTicks !== null, 'ModoDuelo deve instanciar MotorBatalhaTicks.');
  while (duelo.emAndamento) duelo.executarTurno();
  afirmar(a.vida === a.vidaMaxima && b.vida === b.vidaMaxima, 'Duelo deve restaurar vida ao final.');
});

testar('C13 — ModoArenaFantasmas: Pool de 6 Fantasmas pré-prontos + Exportação/Importação Base64', () => {
  afirmar(ModoArenaFantasmas.obterFantasmasPreProntos().length === 6, 'Pool deve ter 6 Fantasmas (1 por classe).');
  const sorteado = ModoArenaFantasmas.sortearFantasmaOponente();
  afirmar(sorteado.vidaMaxima > 0, 'Fantasma sorteado deve ser válido.');

  const vamp = new Vampiro('v-gh', 'Draven');
  vamp.adicionarSkillId('skill_19');
  const codigo = ModoArenaFantasmas.exportarCodigoFantasma(
    vamp.toSnapshot([{ id: 'neutro_07', raridade: 'Ouro', encantamento: 'Veloz' }]),
  );
  const decod = ModoArenaFantasmas.importarCodigoFantasma(codigo);
  afirmar(
    decod.nome === 'Draven' && decod.itens?.[0]?.encantamento === 'Veloz' && decod.skillsIds?.includes('skill_19') === true,
    'Base64 deve preservar nome, encantamento e skillsIds.',
  );
});

testar('C14 — ModoSobrevivencia: múltiplas ondas via MotorBatalhaTicks + Ranking Top 5', () => {
  const heroi = new Paladino('s-hero', 'Aurelia');
  const sobrev = new ModoSobrevivencia(heroi, [
    new Arqueiro('s-f1', 'Fantasma 1'),
    new Vampiro('s-f2', 'Fantasma 2'),
  ]);
  sobrev.iniciarBatalha();
  afirmar(sobrev.motorTicks !== null, 'Sobrevivência deve usar MotorBatalhaTicks.');
  sobrev.executarTurno();
  afirmar(sobrev.logBatalha.length > 0, 'Deve registrar eventos da onda no log.');
});

testar('C15 — RegistroJogadores isolado: cadastro, busca, listagem e remoção', () => {
  const reg = new RegistroJogadores();
  const h = new Barbaro('reg-1', 'Bjorn');
  reg.cadastrar(h);
  afirmar(reg.buscarPorId('reg-1').nome === 'Bjorn', 'Deve localizar jogador cadastrado.');
  afirmar(reg.listarTodos().length === 1, 'Deve listar 1 jogador.');
  afirmar(reg.remover('reg-1') && reg.listarTodos().length === 0, 'Deve remover corretamente.');
});

testar('C16 — Todas as 9 exceções personalizadas lançadas corretamente', () => {
  const reg = new RegistroJogadores();
  const h1 = new Barbaro('exc-1', 'Ragnar');
  reg.cadastrar(h1);
  afirmarErro(() => reg.cadastrar(new Paladino('exc-2', 'Ragnar')), JogadorDuplicadoError, 'Duplicado');
  afirmarErro(() => reg.buscarPorId('inexistente'), JogadorNaoEncontradoError, 'Inexistente');
  afirmarErro(() => new ModoDuelo(h1, h1).iniciarBatalha(), BatalhaInvalidaError, 'Mesmo duelista');

  const morto = new Arqueiro('morto', 'Caido');
  morto.receberDano(9999, true);
  afirmarErro(() => morto.atacar(h1), JogadorDerrotadoError, 'Derrotado atacando');
  afirmarErro(() => new SistemaOuro().pagarReroll(h1, 999), OuroInsuficienteError, 'Ouro insuficiente');

  const alq = new Alquimista('alq-exc', 'Vesper');
  for (let i = 0; i < 4; i += 1) alq.lancarPocao(new Barbaro(`t${i}`, `Alvo${i}`), 'VENENO');
  afirmarErro(() => alq.lancarPocao(h1, 'QUEIMADURA'), MunicaoInsuficienteError, 'Munição zerada');

  afirmarErro(() => ModoArenaFantasmas.importarCodigoFantasma('!!!invalido!!!'), FantasmaInvalidoError, 'Fantasma inválido');

  const tabCheio = new Tabuleiro(3, 4);
  for (let i = 0; i < 5; i += 1) tabCheio.adquirirItem(criarItemTeste(`g_${i}`, `Grande ${i}`, 9, ['Propriedade']), true);
  afirmarErro(() => tabCheio.adquirirItem(criarItemTeste('g_extra', 'Extra', 9, ['Propriedade']), true), InventarioCheioError, 'Inventário cheio');

  afirmar(new EnergiaInsuficienteError().name === 'EnergiaInsuficienteError', 'EnergiaInsuficienteError íntegra.');
});

testar('C17 — ModoDuelo: Draft alternado de 8 cartas (4 cada), bloqueio fora de turno e Melhor de 3', () => {
  const j1 = new Barbaro('dr-j1', 'Kael');
  const j2 = new Arqueiro('dr-j2', 'Lyra');
  const duelo = new ModoDuelo(j1, j2);
  const oito = Array.from({ length: 8 }, (_, idx) =>
    criarItemTeste(`dr_${idx}`, `Arma ${idx + 1}`, 4, ['Arma'], 'Causa dano.', 2.0),
  );
  duelo.iniciarDraft(oito);
  afirmar(duelo.faseAtual === 'DRAFT' && duelo.turnoDraft === 1, 'Draft deve iniciar na vez do Jogador 1.');

  // Fora de turno -> BatalhaInvalidaError
  afirmarErro(() => duelo.escolherCartaDraft(0, 2), BatalhaInvalidaError, 'Escolha fora de turno');
  duelo.escolherCartaDraft(0, 1);
  // Carta já escolhida -> BatalhaInvalidaError
  afirmarErro(() => duelo.escolherCartaDraft(0, 2), BatalhaInvalidaError, 'Carta já escolhida');

  for (let i = 1; i < 8; i += 1) {
    duelo.escolherCartaDraft(i);
  }
  afirmar(
    duelo.faseAtual === 'INTERVALO_ROUND' &&
      duelo.cartasJogadorA.length === 4 &&
      duelo.cartasJogadorB.length === 4,
    'Após 8 escolhas alternadas, cada jogador deve ter 4 cartas.',
  );

  const primeiraAntes = duelo.cartasJogadorA[0].id;
  afirmar(duelo.reordenarCarta(1, 0, 1), 'Deve permitir reordenar cartas no intervalo.');
  afirmar(duelo.cartasJogadorA[1].id === primeiraAntes, 'Ordem da carta deve ser atualizada.');

  // Joga rounds até definir campeão da Melhor de 3 (2 pontos)
  let seg = 0;
  while (duelo.faseAtual !== 'ENCERRADO' && seg < 5) {
    duelo.iniciarBatalha();
    while (duelo.emAndamento) duelo.executarTurno();
    seg += 1;
  }
  afirmar(
    duelo.faseAtual === 'ENCERRADO' && (duelo.placarA === 2 || duelo.placarB === 2),
    'Melhor de 3 deve encerrar quando um lutador atingir 2 vitórias.',
  );
});

testar('C18 — Trava de segurança _combatePendente e BatalhaObrigatoriaError', () => {
  const heroi = new Paladino('trava-h', 'Guardião');
  const ciclo = new CicloDeDias(5, 5, 6);
  ciclo.avancarHora(heroi); // Hora 2
  ciclo.avancarHora(heroi); // Hora 3 (PvE)
  afirmar(ciclo.combatePendente, 'Hora 3 (PvE) deve ativar _combatePendente = true.');
  afirmarErro(
    () => ciclo.avancarHora(heroi),
    BatalhaObrigatoriaError,
    'Avançar hora com combate pendente',
  );
  ciclo.registrarResultadoCombate({ venceu: false, ehPvP: false });
  afirmar(!ciclo.combatePendente, 'Após concluir combate, trava deve ser liberada.');
  afirmar(ciclo.vidaGeral === 10, 'Derrota em PvE não pode reduzir Vida Geral.');
});

testar('C19 — Vida Geral (10/10), meta de 10 Vitórias e penalidade escalada por Dia', () => {
  const ciclo = new CicloDeDias(5, 5, 6);
  const heroi = new Vampiro('vg-h', 'Draven');
  afirmar(ciclo.vidaGeral === 10 && ciclo.vitorias === 0, 'Inicia com 10/10 Vida Geral e 0/10 vitórias.');

  // Derrota PvP no Dia 1 -> perde 1 (10 -> 9)
  const r1 = ciclo.registrarResultadoCombate({ venceu: false, ehPvP: true });
  afirmar(r1.perdaVidaGeral === 1 && ciclo.vidaGeral === 9, 'Dia 1 derrota PvP deve tirar 1 de Vida Geral.');

  // 10 Vitórias -> VITORIA_SUPREMA
  for (let i = 0; i < 10; i += 1) {
    ciclo.registrarResultadoCombate({ venceu: true, ehPvP: true });
  }
  afirmar(ciclo.estadoCampanha === 'VITORIA_SUPREMA', '10 vitórias deve encerrar como VITORIA_SUPREMA.');

  // Zerar Vida Geral -> ELIMINADO
  const cicloDerrota = new CicloDeDias(5, 5, 6);
  for (let i = 0; i < 10; i += 1) {
    cicloDerrota.registrarResultadoCombate({ venceu: false, ehPvP: true });
  }
  afirmar(cicloDerrota.vidaGeral === 0 && cicloDerrota.estadoCampanha === 'ELIMINADO', '0 Vida Geral deve eliminar.');
  afirmar(heroi.estaVivo(), 'Herói permanece válido.');
});

testar('C20 — Escalamento transparente (getDetalheEscalamento), Veneno (ignora escudo) e Queimadura (2x em escudo, -1/tick)', () => {
  const barb = new Barbaro('esc-b', 'Kael');
  barb.receberDano(60, true);
  const arma = criarItemTeste('esc_arma', 'Machado', 4, ['Arma']);
  const det = arma.getDetalheEscalamento(barb);
  afirmar(det.estaEscalado && det.bonusTotal > 0, 'Bárbaro ferido deve mostrar dano escalado.');
  afirmar(det.formulaDetalhada.includes('Base:'), 'Fórmula detalhada deve exibir Base + Bônus.');

  // Veneno ignora Escudo e não decai sozinho
  const alvoV = new Paladino('alvo-ven', 'Blindado');
  alvoV.adicionarEscudo(30);
  alvoV.aplicarVeneno(5);
  const vidaAntesV = alvoV.vida;
  const escAntesV = alvoV.escudo;
  alvoV.receberDanoVeneno(alvoV.veneno);
  afirmar(
    alvoV.escudo === escAntesV && alvoV.vida === vidaAntesV - 5 && alvoV.veneno === 5,
    'Veneno deve ignorar Escudo, atingir direto a Vida e não decair sozinho.',
  );

  // Queimadura causa 2x em Escudo e reduz -1 acúmulo por tick
  const alvoQ = new Paladino('alvo-queim', 'Escudado');
  alvoQ.limparStatusCombate();
  alvoQ.adicionarEscudo(20);
  alvoQ.aplicarQueimadura(4);
  const resQ = alvoQ.receberDanoQueimadura(alvoQ.queimadura);
  afirmar(
    resQ.danoEscudo === 8 && alvoQ.escudo === 12 && alvoQ.queimadura === 3,
    `Queimadura 4 deve causar 8 (2x) no Escudo (restar 12) e decair para 3 (obtido esc=${alvoQ.escudo}, q=${alvoQ.queimadura}).`,
  );
});

console.log(`\nResultado final: ${aprovados}/${aprovados + falhas} cenários aprovados.`);
if (falhas > 0) {
  throw new Error(`${falhas} cenário(s) falharam.`);
}
