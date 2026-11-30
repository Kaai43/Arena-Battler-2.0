/**
 * Demonstração do sistema de personagens.
 *
 * Cobre os cenários da especificação:
 *  1. MODO SOLO: cada classe usa suas habilidades em si mesma/contra inimigos.
 *  2. MODO PARTY: cura, bênção e proteção divina com redirecionamento de dano.
 *  3. Progressão: XP, níveis, distribuição de pontos e eficiência.
 *  4. Desbloqueio: Clérigo, Bárbaro e Paladino.
 *  5. Mago: afinidade e desbloqueio de magias avançadas/híbridas.
 *
 * A aleatoriedade usa GeradorAleatorioFixo para saídas repetíveis.
 */

import {
  Arqueiro,
  Barbaro,
  ClasseDePersonagem,
  Clerigo,
  Curandeiro,
  FabricaDePersonagens,
  Guerreiro,
  Mago,
  Paladino,
} from './personagens/personagens';
import { ProgressoDoJogador } from './progressao/ProgressoDoJogador';
import { ContextoDeCombate, Equipe } from './nucleo/ContextoDeCombate';
import { Inimigo } from './nucleo/Inimigo';
import { GeradorAleatorioFixo } from './nucleo/GeradorAleatorio';
import { Sangramento, Veneno, Molhado } from './nucleo/EfeitoDeStatus';
import {
  Atributo,
  TagDeCombate,
  TipoDeEfeito,
  TODAS_AS_CLASSES,
} from './nucleo/Tipos';
import type { Combatente, ResultadoDeDano } from './nucleo/Tipos';
import type { Personagem } from './nucleo/Personagem';

// ---------------------------------------------------------------------------
// Utilidades de saída
// ---------------------------------------------------------------------------

function titulo(texto: string): void {
  console.log(`\n${'='.repeat(78)}`);
  console.log(texto);
  console.log('='.repeat(78));
}

function subtitulo(texto: string): void {
  console.log(`\n--- ${texto} ---`);
}

function numero(valor: number): string {
  return valor.toFixed(0);
}

function resumoDeDano(rotulo: string, resultado: ResultadoDeDano): void {
  console.log(
    `${rotulo}: bruto ${numero(resultado.danoBruto)}, mitigado ${numero(
      resultado.danoMitigado,
    )}, interceptado ${numero(resultado.danoInterceptado)}, final ${numero(
      resultado.danoFinal,
    )}${resultado.critico ? ' [CRÍTICO]' : ''}${
      resultado.esquivou ? ' [ESQUIVOU]' : ''
    }${resultado.morreu ? ' [MORREU]' : ''}`,
  );
}

function novoRng(): GeradorAleatorioFixo {
  // Todos os valores baixos: acertos e críticos acontecem de forma repetível.
  return new GeradorAleatorioFixo([0.1, 0.1, 0.1, 0.1, 0.1, 0.1, 0.1, 0.1]);
}

function criarInimigo(
  nome: string,
  pontosDeVida = 600,
  tags: readonly TagDeCombate[] = [],
  forca = 30,
): Inimigo {
  return new Inimigo({
    nome,
    pontosDeVida,
    defesaFisica: 4,
    defesaMagica: 4,
    agilidade: 2,
    forca,
    tags,
  });
}

/** Progresso com todas as classes liberadas, usado nos cenários 1 e 2. */
function progressoCompleto(): ProgressoDoJogador {
  const progresso = new ProgressoDoJogador();
  progresso.registrarRunFinalizada(ClasseDePersonagem.GUERREIRO);
  progresso.registrarRunFinalizada(ClasseDePersonagem.CURANDEIRO);
  progresso.registrarRunFinalizada(ClasseDePersonagem.CLERIGO);
  return progresso;
}

// ---------------------------------------------------------------------------
// 1. MODO SOLO
// ---------------------------------------------------------------------------

function cenarioGuerreiroSolo(): void {
  subtitulo('Guerreiro em SOLO');
  const guerreiro = new Guerreiro('Aragorn', 5);
  const orc = criarInimigo('Orc', 600);
  const contexto = ContextoDeCombate.criarSolo(guerreiro, [orc], novoRng());

  console.log(
    `${guerreiro.nome}: PV ${numero(guerreiro.pontosDeVida)}, ataque ${numero(
      guerreiro.ataqueFisico,
    )}, defesa ${numero(guerreiro.defesaFisica)}.`,
  );

  console.log(guerreiro.usarHabilidade('Golpe Preciso', contexto).mensagem);
  resumoDeDano(
    'Ataque básico com Golpe Preciso',
    guerreiro.atacarBasico(orc, contexto),
  );
  console.log(
    `Golpe Preciso ainda ativo? ${guerreiro.temEfeito(
      TipoDeEfeito.GOLPE_PRECISO,
    )}`,
  );

  console.log(
    guerreiro.usarHabilidade('Postura Defensiva', contexto).mensagem,
  );
  const vidaAntes = guerreiro.pontosDeVida;
  const vidaOrcAntes = orc.pontosDeVida;
  const ataqueDoOrc = orc.atacar(guerreiro, contexto);
  if (ataqueDoOrc !== null) {
    resumoDeDano('Orc ataca o Guerreiro em postura', ataqueDoOrc);
  }
  console.log(
    `Contra-ataque da Postura: Orc perdeu ${numero(
      vidaOrcAntes - orc.pontosDeVida,
    )} PV; Guerreiro perdeu ${numero(vidaAntes - guerreiro.pontosDeVida)} PV.`,
  );
}

function cenarioMagoSolo(): void {
  subtitulo('Mago em SOLO');
  const mago = new Mago('Merlin', 5);
  const goblin = criarInimigo('Goblin', 1000);
  const demonio = criarInimigo('Demônio', 1000, [TagDeCombate.DEMONIO]);
  const contexto = ContextoDeCombate.criarSolo(
    mago,
    [goblin, demonio],
    novoRng(),
  );

  console.log(mago.usarHabilidade('Bola de Fogo', contexto).mensagem);
  console.log(
    `Queimadura no Goblin? ${goblin.temEfeito(TipoDeEfeito.QUEIMADURA)}`,
  );

  console.log(
    mago.usarHabilidade('Lança de Gelo', contexto, [goblin]).mensagem,
  );
  console.log(
    `Lentidão no Goblin? ${goblin.temEfeito(TipoDeEfeito.LENTIDAO)}`,
  );

  // Exemplo didático da interação gelo -> molhado -> raio.
  goblin.aplicarEfeito(new Molhado(2, mago));
  console.log(mago.usarHabilidade('Descarga Elétrica', contexto).mensagem);
  console.log(
    `Molhado consumido? ${!goblin.temTag(TagDeCombate.MOLHADO)}`,
  );
  console.log(
    `Afinidade: ${mago.resumoDeAfinidade}. Magias avançadas: ${
      mago.magiasAvancadasDisponiveis().join(', ') || 'nenhuma'
    }.`,
  );
}

function cenarioArqueiroSolo(): void {
  subtitulo('Arqueiro em SOLO');
  const arqueiro = new Arqueiro('Legolas', 5);
  const inimigos = [
    criarInimigo('Goblin A', 800),
    criarInimigo('Goblin B', 800),
    criarInimigo('Goblin C', 800),
  ];
  const contexto = ContextoDeCombate.criarSolo(
    arqueiro,
    inimigos,
    novoRng(),
  );
  arqueiro.definirDistanciaMantida(true);

  console.log(
    `Distância mantida antes do tiro? ${arqueiro.estaMantendoDistancia}`,
  );
  console.log(arqueiro.usarHabilidade('Tiro Crítico', contexto).mensagem);
  resumoDeDano(
    'Ataque básico à distância',
    arqueiro.atacarBasico(inimigos[0] as Combatente, contexto),
  );
}

function cenarioCurandeiroSolo(): void {
  subtitulo('Curandeiro em SOLO (curas em si mesmo)');
  const curandeiro = new Curandeiro('Elrond', 5);
  const inimigo = criarInimigo('Lobo', 600);
  const contexto = ContextoDeCombate.criarSolo(
    curandeiro,
    [inimigo],
    novoRng(),
  );

  curandeiro.sofrerDanoDireto(40);
  console.log(
    `Antes da Cura Simples: ${numero(curandeiro.pontosDeVida)}/${numero(
      curandeiro.pontosDeVidaMaximos,
    )} PV.`,
  );
  console.log(curandeiro.usarHabilidade('Cura Simples', contexto).mensagem);
  console.log(
    `Depois da Cura Simples: ${numero(curandeiro.pontosDeVida)}/${numero(
      curandeiro.pontosDeVidaMaximos,
    )} PV.`,
  );

  curandeiro.aplicarEfeito(new Sangramento(5, 3, inimigo));
  curandeiro.aplicarEfeito(new Veneno(4, 3, inimigo));
  console.log(
    `Penalidades antes: Sangramento=${curandeiro.temEfeito(
      TipoDeEfeito.SANGRAMENTO,
    )}, Veneno=${curandeiro.temEfeito(TipoDeEfeito.VENENO)}.`,
  );
  console.log(
    curandeiro.usarHabilidade('Cura Restauradora', contexto).mensagem,
  );
  console.log(
    `Penalidades depois: Sangramento=${curandeiro.temEfeito(
      TipoDeEfeito.SANGRAMENTO,
    )}, Veneno=${curandeiro.temEfeito(TipoDeEfeito.VENENO)}, Regeneração=${curandeiro.temEfeito(
      TipoDeEfeito.REGENERACAO,
    )}.`,
  );
}

function cenarioClerigoSolo(): void {
  subtitulo('Clérigo em SOLO (Bênção em si mesmo)');
  const clerigo = new Clerigo('Tirion', 5);
  const esqueleto = criarInimigo('Esqueleto', 1000, [
    TagDeCombate.MORTO_VIVO,
  ]);
  const demonio = criarInimigo('Demônio', 1000, [TagDeCombate.DEMONIO]);
  const contexto = ContextoDeCombate.criarSolo(
    clerigo,
    [esqueleto, demonio],
    novoRng(),
  );

  console.log(
    clerigo.usarHabilidade('Benção Divina', contexto).mensagem,
  );
  const bencao = clerigo.obterEfeito(TipoDeEfeito.BENCAO);
  console.log(
    `Bênção ativa em si: duração ${bencao?.duracao ?? 0} turnos; aliados no contexto: ${contexto.aliados.length}.`,
  );
  console.log(clerigo.usarHabilidade('Mão de Deus', contexto).mensagem);

  const feAntes = clerigo.atributo(Atributo.FE);
  const niveis = clerigo.ganharXp(2500);
  console.log(
    `Fé antes ${feAntes}, depois ${clerigo.atributo(
      Atributo.FE,
    )} (subiu ${niveis} nível(is); a Fé cresce automaticamente).`,
  );
}

function cenarioBarbaroSolo(): void {
  subtitulo('Bárbaro em SOLO');
  const barbaro = new Barbaro('Conan', 5);
  const inimigo = criarInimigo('Troll', 1200);
  const contexto = ContextoDeCombate.criarSolo(barbaro, [inimigo], novoRng());

  console.log(barbaro.usarHabilidade('Berserk', contexto).mensagem);
  const vidaAntes = barbaro.pontosDeVida;
  resumoDeDano(
    'Ataque em Berserk',
    barbaro.atacarBasico(inimigo, contexto),
  );
  const vidaAposAtaque = barbaro.pontosDeVida;
  barbaro.finalizarTurno(contexto);
  console.log(
    `Custo de vida do Berserk: ${numero(
      vidaAposAtaque - barbaro.pontosDeVida,
    )} PV (PV antes do turno: ${numero(vidaAntes)}).`,
  );
  console.log(
    `Berserk ainda ativo? ${barbaro.temEfeito(TipoDeEfeito.BERSERK)}.`,
  );
}

function cenarioPaladinoSolo(): void {
  subtitulo('Paladino em SOLO (barreira pessoal)');
  const paladino = new Paladino('Uther', 5);
  const inimigo = criarInimigo('Chefe', 1200, [TagDeCombate.CHEFE], 90);
  const contexto = ContextoDeCombate.criarSolo(
    paladino,
    [inimigo],
    novoRng(),
  );

  console.log(
    paladino.usarHabilidade('Proteção Divina', contexto).mensagem,
  );
  const vidaAntes = paladino.pontosDeVida;
  const ataque = inimigo.atacar(paladino, contexto);
  if (ataque !== null) {
    resumoDeDano('Ataque do Chefe contra a barreira', ataque);
  }
  console.log(
    `PV do Paladino: ${numero(vidaAntes)} -> ${numero(
      paladino.pontosDeVida,
    )}.`,
  );
}

function cenarioSoloCompleto(): void {
  titulo('1) MODO SOLO: cada classe exercitando suas habilidades');
  cenarioGuerreiroSolo();
  cenarioMagoSolo();
  cenarioArqueiroSolo();
  cenarioCurandeiroSolo();
  cenarioClerigoSolo();
  cenarioBarbaroSolo();
  cenarioPaladinoSolo();
}

// ---------------------------------------------------------------------------
// 2. MODO PARTY
// ---------------------------------------------------------------------------

function cenarioParty(): void {
  titulo('2) MODO PARTY: cura, bênção e Proteção Divina');

  const guerreiro = new Guerreiro('Borin', 8);
  const curandeiro = new Curandeiro('Elrond', 8);
  const clerigo = new Clerigo('Tirion', 8);
  const paladino = new Paladino('Uther', 8);
  const equipe = new Equipe('Luz de Valinor', [
    guerreiro,
    curandeiro,
    clerigo,
    paladino,
  ]);

  const orc = criarInimigo('Orc Chefe', 2400, [], 120);
  const demonio = criarInimigo('Demônio', 2000, [TagDeCombate.DEMONIO], 60);
  const contexto = ContextoDeCombate.criarParty(
    equipe,
    [orc, demonio],
    novoRng(),
  );

  const listarMembros = (): string =>
    equipe.membros
      .map(
        (membro) =>
          `${membro.nome} ${numero(membro.pontosDeVida)}/${numero(
            membro.pontosDeVidaMaximos,
          )}`,
      )
      .join(' | ');
  console.log(`Equipe: ${listarMembros()}`);

  // Cura em aliado.
  guerreiro.sofrerDanoDireto(60);
  console.log(
    `\n${guerreiro.nome} ferido: ${numero(guerreiro.pontosDeVida)} PV.`,
  );
  console.log(
    curandeiro.usarHabilidade('Cura Simples', contexto, [guerreiro]).mensagem,
  );

  // Cura restauradora + remoção de penalidades.
  guerreiro.sofrerDanoDireto(35);
  guerreiro.aplicarEfeito(new Sangramento(4, 3, orc));
  guerreiro.aplicarEfeito(new Veneno(3, 3, orc));
  console.log(
    curandeiro.usarHabilidade('Cura Restauradora', contexto, [guerreiro])
      .mensagem,
  );

  // Bênção em todos os aliados.
  console.log(clerigo.usarHabilidade('Benção Divina', contexto).mensagem);
  console.log(
    `Bênção em todos? ${equipe.membros
      .map(
        (membro) =>
          `${membro.nome}=${membro.temEfeito(TipoDeEfeito.BENCAO)}`,
      )
      .join(', ')}.`,
  );

  // Proteção Divina: o Paladino absorve o dano dirigido ao Curandeiro.
  console.log(
    paladino.usarHabilidade('Proteção Divina', contexto).mensagem,
  );
  const vidaCurandeiroAntes = curandeiro.pontosDeVida;
  const vidaPaladinoAntes = paladino.pontosDeVida;
  const ataqueNoCurandeiro = orc.atacar(curandeiro, contexto);
  if (ataqueNoCurandeiro !== null) {
    resumoDeDano('Orc ataca o Curandeiro protegido', ataqueNoCurandeiro);
  }
  console.log(
    `Curandeiro: ${numero(vidaCurandeiroAntes)} -> ${numero(
      curandeiro.pontosDeVida,
    )} PV; Paladino: ${numero(vidaPaladinoAntes)} -> ${numero(
      paladino.pontosDeVida,
    )} PV (dano redirecionado).`,
  );
  const protecao = paladino.obterEfeito(TipoDeEfeito.PROTECAO_DIVINA);
  console.log(
    `Proteção Divina ativa? ${
      protecao !== undefined
    }; duração restante: ${protecao?.duracao ?? 0}.`,
  );
  console.log(`Equipe após a batalha: ${listarMembros()}`);
}

// ---------------------------------------------------------------------------
// 3. PROGRESSÃO
// ---------------------------------------------------------------------------

function cenarioProgressao(): void {
  titulo('3) PROGRESSÃO: XP, níveis, pontos e eficiência');

  const guerreiro = new Guerreiro('Novato', 1);
  const golpe = guerreiro.obterHabilidade('Golpe Preciso');
  if (golpe === undefined) throw new Error('Golpe Preciso não encontrado.');

  console.log(
    `Nível ${guerreiro.nivel}: ataque ${numero(
      guerreiro.ataqueFisico,
    )}, PV ${numero(guerreiro.pontosDeVidaMaximos)}, XP para o próximo nível ${guerreiro.xpParaProximoNivel}, eficiência ${guerreiro.eficienciaDasHabilidades.toFixed(
      2,
    )}, cooldown do Golpe ${golpe.cooldownAtual(guerreiro.nivel)}.`,
  );

  const niveis = guerreiro.ganharXp(1200);
  console.log(
    `Ganhou 1200 XP: subiu ${niveis} nível(is), agora nível ${
      guerreiro.nivel
    }, pontos disponíveis ${guerreiro.pontosDisponiveis}.`,
  );

  guerreiro.distribuirPontos(Atributo.FORCA, 3);
  console.log(
    `Distribuiu 3 pontos em FORÇA: FOR=${guerreiro.atributo(
      Atributo.FORCA,
    )}, ataque=${numero(guerreiro.ataqueFisico)}, pontos restantes=${
      guerreiro.pontosDisponiveis
    }.`,
  );

  const niveis2 = guerreiro.ganharXp(20000);
  console.log(
    `Ganhou mais 20000 XP: +${niveis2} nível(is), agora nível ${
      guerreiro.nivel
    }, eficiência ${guerreiro.eficienciaDasHabilidades.toFixed(
      2,
    )}, cooldown do Golpe ${golpe.cooldownAtual(
      guerreiro.nivel,
    )} (reduzido nos marcos de nível).`,
  );

  try {
    guerreiro.distribuirPontos(Atributo.FORCA, 9999);
  } catch (erro) {
    console.log(
      `Distribuição inválida rejeitada: ${
        erro instanceof Error ? erro.message : String(erro)
      }`,
    );
  }
}

// ---------------------------------------------------------------------------
// 4. DESBLOQUEIO
// ---------------------------------------------------------------------------

function tentarCriar(
  classe: ClasseDePersonagem,
  nome: string,
  progresso: ProgressoDoJogador,
): Personagem | null {
  try {
    const personagem = FabricaDePersonagens.criar(classe, nome, progresso);
    console.log(`Criação de ${nome} (${classe}) OK.`);
    return personagem;
  } catch (erro) {
    console.log(
      `Criação bloqueada: ${erro instanceof Error ? erro.message : String(erro)}`,
    );
    return null;
  }
}

function cenarioDesbloqueio(): void {
  titulo('4) DESBLOQUEIO de Clérigo, Bárbaro e Paladino');
  const progresso = new ProgressoDoJogador();

  console.log(
    `Disponíveis inicialmente: ${progresso
      .classesDisponiveis()
      .join(', ')}.`,
  );

  tentarCriar(ClasseDePersonagem.CLERIGO, 'Clérigo Bloqueado', progresso);
  progresso.registrarRunFinalizada(ClasseDePersonagem.GUERREIRO);
  console.log(
    `Após 1 run de Guerreiro, disponíveis: ${progresso
      .classesDisponiveis()
      .join(', ')}.`,
  );
  tentarCriar(
    ClasseDePersonagem.CLERIGO,
    'Clérigo Ainda Bloqueado',
    progresso,
  );

  progresso.registrarRunFinalizada(ClasseDePersonagem.CURANDEIRO);
  console.log(
    `Após 1 run de Curandeiro, disponíveis: ${progresso
      .classesDisponiveis()
      .join(', ')}.`,
  );
  const clerigo = tentarCriar(
    ClasseDePersonagem.CLERIGO,
    'Clérigo Liberado',
    progresso,
  );
  const barbaro = tentarCriar(
    ClasseDePersonagem.BARBARO,
    'Bárbaro Liberado',
    progresso,
  );

  if (clerigo !== null) {
    progresso.registrarRunFinalizada(ClasseDePersonagem.CLERIGO);
  }
  const paladino = tentarCriar(
    ClasseDePersonagem.PALADINO,
    'Paladino Liberado',
    progresso,
  );

  if (barbaro !== null && paladino !== null) {
    console.log(
      `Todos os desbloqueios funcionaram. Resumo de runs: ${JSON.stringify(
        progresso.resumoDeRuns,
      )}.`,
    );
  }
}

// ---------------------------------------------------------------------------
// 5. MAGO: AFINIDADE E MAGIAS AVANÇADAS
// ---------------------------------------------------------------------------

function cenarioMagoAfinidade(): void {
  titulo('5) MAGO: afinidade, magias avançadas e híbridas');

  subtitulo('Foco em FOGO até desbloquear Meteoro');
  const magoFogo = new Mago('Piro', 20);
  const alvoFogo = criarInimigo('Alvo de Treino', 1_000_000);
  const contextoFogo = ContextoDeCombate.criarSolo(
    magoFogo,
    [alvoFogo],
    novoRng(),
  );

  for (let i = 1; i <= 15; i += 1) {
    magoFogo.recuperarTotalmente();
    const resultado = magoFogo.usarHabilidade('Bola de Fogo', contextoFogo);
    if (!resultado.sucesso) {
      console.log(`Falha na conjuração ${i}: ${resultado.mensagem}`);
      break;
    }
    if (i % 5 === 0) {
      console.log(`Após ${i} conjurações: ${magoFogo.resumoDeAfinidade}.`);
    }
  }
  console.log(
    `Magias avançadas desbloqueadas: ${
      magoFogo.magiasAvancadasDisponiveis().join(', ') || 'nenhuma'
    }.`,
  );
  magoFogo.recuperarTotalmente();
  console.log(magoFogo.usarHabilidade('Meteoro', contextoFogo).mensagem);

  subtitulo('Foco em TODOS os elementos até desbloquear Ressonância');
  const magoHibrido = new Mago('Híbrido', 20);
  const alvoHibrido = criarInimigo('Alvo Híbrido', 2_000_000);
  const contextoHibrido = ContextoDeCombate.criarSolo(
    magoHibrido,
    [alvoHibrido],
    novoRng(),
  );

  for (let i = 1; i <= 8; i += 1) {
    magoHibrido.recuperarTotalmente();
    magoHibrido.usarHabilidade('Bola de Fogo', contextoHibrido);
    magoHibrido.recuperarTotalmente();
    magoHibrido.usarHabilidade('Lança de Gelo', contextoHibrido, [alvoHibrido]);
    magoHibrido.recuperarTotalmente();
    magoHibrido.usarHabilidade('Descarga Elétrica', contextoHibrido);
  }
  console.log(`Afinidade final: ${magoHibrido.resumoDeAfinidade}.`);
  console.log(
    `Magias desbloqueadas: ${
      magoHibrido.magiasAvancadasDisponiveis().join(', ') || 'nenhuma'
    }.`,
  );
  magoHibrido.recuperarTotalmente();
  console.log(
    magoHibrido.usarHabilidade('Ressonância Elemental', contextoHibrido)
      .mensagem,
  );

  console.log(
    '\nObservação: Cataclismo Arcano exige 15 de afinidade em cada elemento e nível 12.',
  );
}

// ---------------------------------------------------------------------------
// Execução
// ---------------------------------------------------------------------------

function main(): void {
  console.log('SISTEMA DE PERSONAGENS PARA RPG DE TURNOS - DEMONSTRAÇÃO');
  console.log(
    'Aleatoriedade determinística (GeradorAleatorioFixo); resultados repetíveis.',
  );

  cenarioSoloCompleto();
  cenarioParty();
  cenarioProgressao();
  cenarioDesbloqueio();
  cenarioMagoAfinidade();

  titulo('FIM DA DEMONSTRAÇÃO');
  console.log(
    `Classes no registro: ${TODAS_AS_CLASSES.length}. Progresso completo permite todas: ${progressoCompleto()
      .classesDisponiveis()
      .join(', ')}.`,
  );
}

main();
