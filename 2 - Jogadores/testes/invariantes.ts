/**
 * Testes simples de invariantes (sem dependências de framework).
 *
 * Execute com: npm test
 */

import assert from 'node:assert/strict';

import { ProgressoDoJogador } from '../progressao/ProgressoDoJogador';
import { FabricaDePersonagens } from '../personagens/personagens';
import { Guerreiro } from '../personagens/Guerreiro';
import { Mago } from '../personagens/Mago';
import { Curandeiro } from '../personagens/Curandeiro';
import { Clerigo } from '../personagens/Clerigo';
import { Paladino } from '../personagens/Paladino';
import { Inimigo } from '../nucleo/Inimigo';
import { ContextoDeCombate, Equipe } from '../nucleo/ContextoDeCombate';
import { GeradorAleatorioFixo } from '../nucleo/GeradorAleatorio';
import {
  Atributo,
  ClasseDePersonagem,
  Distancia,
  Elemento,
  TipoDeDano,
} from '../nucleo/Tipos';
import { Veneno } from '../nucleo/EfeitoDeStatus';
import type { Ataque } from '../nucleo/Tipos';

const rng = (): GeradorAleatorioFixo =>
  new GeradorAleatorioFixo([0.1, 0.1, 0.1, 0.1, 0.1]);

const inimigoDeTeste = (): Inimigo =>
  new Inimigo({
    nome: 'Dummy',
    pontosDeVida: 1000,
    defesaFisica: 0,
    defesaMagica: 0,
    agilidade: 1,
    forca: 10,
  });

function ataqueFatal(origem: Inimigo): Ataque {
  return {
    origem,
    danoBruto: 1_000_000,
    tipo: TipoDeDano.FISICO,
    distancia: Distancia.CORPO_A_CORPO,
    chanceDeAcerto: 1,
    chanceDeCritico: 0,
    multiplicadorCritico: 1,
  };
}

function testarVidaENaoReviver(): void {
  const guerreiro = new Guerreiro('Mortal', 5);
  const inimigo = inimigoDeTeste();
  const contexto = ContextoDeCombate.criarSolo(guerreiro, [inimigo], rng());

  guerreiro.receberDano(ataqueFatal(inimigo), contexto);
  assert.equal(guerreiro.pontosDeVida, 0);
  assert.equal(guerreiro.estaVivo(), false);
  assert.equal(guerreiro.curar(9999), 0);
  assert.equal(guerreiro.pontosDeVida, 0);
}

function testarCuraNaoUltrapassaMaximo(): void {
  const guerreiro = new Guerreiro('Curado', 5);
  guerreiro.sofrerDanoDireto(20);
  const curado = guerreiro.curar(9999);
  assert.ok(curado > 0);
  assert.equal(guerreiro.pontosDeVida, guerreiro.pontosDeVidaMaximos);
  assert.equal(guerreiro.curar(10), 0);
}

function testarAtributosEPontos(): void {
  const guerreiro = new Guerreiro('Pontos', 1);
  assert.equal(guerreiro.pontosDisponiveis, 0);
  assert.throws(() => guerreiro.distribuirPontos(Atributo.FORCA, 1));
  assert.throws(() => guerreiro.distribuirPontos(Atributo.FE, 1));
  assert.throws(() => guerreiro.distribuirPontos(Atributo.FORCA, 0));

  const niveis = guerreiro.ganharXp(100);
  assert.equal(niveis, 1);
  assert.equal(guerreiro.pontosDisponiveis, 5);

  const forcaAntes = guerreiro.atributo(Atributo.FORCA);
  guerreiro.distribuirPontos(Atributo.FORCA, 5);
  assert.equal(guerreiro.atributo(Atributo.FORCA), forcaAntes + 5);
  assert.equal(guerreiro.pontosDisponiveis, 0);
  assert.throws(() => guerreiro.distribuirPontos(Atributo.AGILIDADE, 1));
}

function testarClerigoSemInteligencia(): void {
  const clerigo = new Clerigo('Fé', 1);
  assert.throws(() => clerigo.atributo(Atributo.INTELIGENCIA));
  assert.throws(() => clerigo.distribuirPontos(Atributo.INTELIGENCIA, 1));
  assert.equal(clerigo.atributo(Atributo.FE), 5);

  const feAntes = clerigo.atributo(Atributo.FE);
  clerigo.ganharXp(100);
  assert.equal(clerigo.atributo(Atributo.FE), feAntes + 1);
}

function testarNivelMaximo(): void {
  const guerreiro = new Guerreiro('Máximo', 50);
  const niveis = guerreiro.ganharXp(1_000_000_000);
  assert.equal(niveis, 0);
  assert.equal(guerreiro.nivel, 50);
}

function testarMana(): void {
  const mago = new Mago('Mana', 1);
  assert.ok(mago.manaMaxima > 0);
  assert.equal(mago.gastarMana(mago.manaMaxima), true);
  assert.equal(mago.mana, 0);
  assert.equal(mago.gastarMana(1), false);
  assert.throws(() => mago.gastarMana(-1));
  mago.recuperarMana(999999);
  assert.equal(mago.mana, mago.manaMaxima);
}

function testarFabricaBloqueios(): void {
  const progresso = new ProgressoDoJogador();
  assert.throws(() =>
    FabricaDePersonagens.criar(
      ClasseDePersonagem.CLERIGO,
      'Bloqueado',
      progresso,
    ),
  );

  progresso.registrarRunFinalizada(ClasseDePersonagem.GUERREIRO);
  assert.throws(() =>
    FabricaDePersonagens.criar(
      ClasseDePersonagem.CLERIGO,
      'Ainda Bloqueado',
      progresso,
    ),
  );

  progresso.registrarRunFinalizada(ClasseDePersonagem.CURANDEIRO);
  const clerigo = FabricaDePersonagens.criar(
    ClasseDePersonagem.CLERIGO,
    'Liberado',
    progresso,
  );
  assert.equal(clerigo.classe, ClasseDePersonagem.CLERIGO);
  assert.throws(() =>
    FabricaDePersonagens.criar(
      ClasseDePersonagem.PALADINO,
      'Paladino Bloqueado',
      progresso,
    ),
  );

  progresso.registrarRunFinalizada(ClasseDePersonagem.CLERIGO);
  const paladino = FabricaDePersonagens.criar(
    ClasseDePersonagem.PALADINO,
    'Paladino Liberado',
    progresso,
  );
  assert.equal(paladino.classe, ClasseDePersonagem.PALADINO);
}

function testarAfinidadeDoMago(): void {
  const mago = new Mago('Afinidade', 5);
  const alvo = new Inimigo({
    nome: 'Alvo',
    pontosDeVida: 1_000_000,
    defesaFisica: 0,
    defesaMagica: 0,
    agilidade: 0,
  });
  const contexto = ContextoDeCombate.criarSolo(mago, [alvo], rng());

  assert.equal(mago.magiasAvancadasDisponiveis().includes('Meteoro'), false);
  for (let i = 0; i < 15; i += 1) {
    mago.recuperarTotalmente();
    const resultado = mago.usarHabilidade('Bola de Fogo', contexto);
    assert.equal(resultado.sucesso, true);
  }
  assert.equal(mago.afinidadeDe(Elemento.FOGO), 15);
  assert.ok(mago.magiasAvancadasDisponiveis().includes('Meteoro'));
}

function testarProtecaoDivinaEmParty(): void {
  const paladino = new Paladino('Tanque', 8);
  const curandeiro = new Curandeiro('Alvo', 8);
  const equipe = new Equipe('Teste', [paladino, curandeiro]);
  const inimigo = new Inimigo({
    nome: 'Atacante',
    pontosDeVida: 1000,
    defesaFisica: 0,
    defesaMagica: 0,
    agilidade: 0,
    forca: 100,
  });
  const contexto = ContextoDeCombate.criarParty(
    equipe,
    [inimigo],
    rng(),
  );

  assert.equal(
    paladino.usarHabilidade('Proteção Divina', contexto).sucesso,
    true,
  );
  const vidaCurandeiro = curandeiro.pontosDeVida;
  const vidaPaladino = paladino.pontosDeVida;
  const resultado = inimigo.atacar(curandeiro, contexto);
  assert.ok(resultado !== null);
  assert.equal(curandeiro.pontosDeVida, vidaCurandeiro);
  assert.ok(paladino.pontosDeVida < vidaPaladino);
  assert.equal(resultado?.danoInterceptado, resultado?.danoBruto);
}

function testarEfeitos(): void {
  const guerreiro = new Guerreiro('Efeitos', 5);
  const inimigo = inimigoDeTeste();
  guerreiro.aplicarEfeito(new Veneno(2, 3, inimigo));
  assert.equal(guerreiro.removerEfeitosNegativos(), 1);
  assert.equal(guerreiro.removerEfeitosNegativos(), 0);
}

function main(): void {
  const testes: ReadonlyArray<readonly [string, () => void]> = [
    ['vida nunca negativa e morte não reverte', testarVidaENaoReviver],
    ['cura não ultrapassa o máximo', testarCuraNaoUltrapassaMaximo],
    ['pontos de status e atributos inválidos', testarAtributosEPontos],
    ['Clérigo sem Inteligência e Fé automática', testarClerigoSemInteligencia],
    ['nível máximo', testarNivelMaximo],
    ['invariantes de mana', testarMana],
    ['fábrica aplica desbloqueios', testarFabricaBloqueios],
    ['afinidade do Mago desbloqueia magia', testarAfinidadeDoMago],
    ['Paladino absorve dano em party', testarProtecaoDivinaEmParty],
    ['remoção de efeitos negativos', testarEfeitos],
  ];

  for (const [nome, teste] of testes) {
    teste();
    console.log(`OK: ${nome}`);
  }
  console.log(`\n${testes.length} testes passaram.`);
}

main();
