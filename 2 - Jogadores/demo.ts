/**
 * Simulação de uso do módulo de personagens.
 *
 * Este arquivo NÃO faz parte da API do módulo: ele apenas monta um cenário
 * mínimo (alvos de teste, contexto e aleatoriedade determinística) para
 * exercitar personagens e habilidades. Inimigos, contexto de combate e gerador
 * aleatório de verdade pertencem ao módulo de combate do jogo.
 *
 * Execução (sem criar arquivos de configuração):
 *   tsc --strict --target ES2022 --module commonjs --outDir /tmp/rpg-personagens demo.ts
 *   node /tmp/rpg-personagens/demo.js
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
import { Equipe } from './nucleo/Equipe';
import type { Personagem } from './nucleo/Personagem';
import type { EfeitoDeStatus } from './nucleo/EfeitoDeStatus';
import { Molhado, Sangramento, Veneno } from './nucleo/EfeitoDeStatus';
import {
  calcularChanceDeAcerto,
  calcularChanceDeCritico,
  calcularReducaoPercentual,
  CONFIG,
} from './nucleo/Config';
import {
  Atributo,
  Distancia,
  ModoDeJogo,
  TagDeCombate,
  TipoDeDano,
  TipoDeEfeito,
  TODAS_AS_CLASSES,
} from './nucleo/Tipos';
import type {
  Ataque,
  Combatente,
  ContextoDeHabilidade,
  ResultadoDeDano,
} from './nucleo/Tipos';

// ---------------------------------------------------------------------------
// Simulação local (fora da API do módulo)
// ---------------------------------------------------------------------------

/** Alvo simples usado apenas para a demonstração. */
class AlvoSimulado implements Combatente {
  public readonly nome: string;
  private vida: number;
  private readonly vidaMaxima: number;
  private readonly defesaFisicaInterna: number;
  private readonly defesaMagicaInterna: number;
  private readonly agilidade: number;
  private readonly forca: number;
  private readonly tagsInternas: Set<TagDeCombate>;
  private readonly efeitos: EfeitoDeStatus[] = [];
  private turnosEmpurrado = 0;

  public constructor(opcoes: {
    readonly nome: string;
    readonly pontosDeVida?: number;
    readonly defesaFisica?: number;
    readonly defesaMagica?: number;
    readonly agilidade?: number;
    readonly forca?: number;
    readonly tags?: readonly TagDeCombate[];
  }) {
    this.nome = opcoes.nome;
    this.vidaMaxima = Math.max(1, opcoes.pontosDeVida ?? 600);
    this.vida = this.vidaMaxima;
    this.defesaFisicaInterna = opcoes.defesaFisica ?? 4;
    this.defesaMagicaInterna = opcoes.defesaMagica ?? 4;
    this.agilidade = opcoes.agilidade ?? 2;
    this.forca = opcoes.forca ?? 30;
    this.tagsInternas = new Set(opcoes.tags ?? []);
  }

  public get pontosDeVida(): number {
    return this.vida;
  }

  public get pontosDeVidaMaximos(): number {
    return this.vidaMaxima;
  }

  public get defesaFisica(): number {
    return this.defesaFisicaInterna;
  }

  public get defesaMagica(): number {
    return this.defesaMagicaInterna;
  }

  public get esquiva(): number {
    return this.agilidade * CONFIG.esquivaPorAgilidade;
  }

  public get tags(): ReadonlySet<TagDeCombate> {
    return new Set(this.tagsInternas);
  }

  public estaVivo(): boolean {
    return this.vida > 0;
  }

  public temTag(tag: TagDeCombate): boolean {
    return this.tagsInternas.has(tag);
  }

  public receberDano(
    ataque: Ataque,
    contexto: ContextoDeHabilidade,
  ): ResultadoDeDano {
    if (!this.estaVivo()) return this.resultadoVazio();

    const flags = ataque.flags ?? {};

    if (
      !flags.ignorarAcerto &&
      contexto.proximoAleatorio() > ataque.chanceDeAcerto
    ) {
      return {
        danoBruto: ataque.danoBruto,
        danoMitigado: ataque.danoBruto,
        danoInterceptado: 0,
        danoFinal: 0,
        esquivou: true,
        critico: false,
        morreu: false,
      };
    }

    let bruto = Math.max(0, ataque.danoBruto);
    const critico =
      !flags.semCritico &&
      contexto.proximoAleatorio() < ataque.chanceDeCritico;
    if (critico) bruto *= ataque.multiplicadorCritico;

    const defesa = flags.ignorarDefesa
      ? 0
      : ataque.tipo === TipoDeDano.FISICO
        ? this.defesaFisicaInterna
        : this.defesaMagicaInterna;
    const final = Math.max(
      1,
      Math.floor(bruto * (1 - calcularReducaoPercentual(defesa))),
    );
    const aplicado = Math.min(this.vida, final);
    this.vida -= aplicado;

    return {
      danoBruto: bruto,
      danoMitigado: Math.max(0, bruto - aplicado),
      danoInterceptado: 0,
      danoFinal: aplicado,
      esquivou: false,
      critico,
      morreu: !this.estaVivo(),
    };
  }

  public sofrerDanoDireto(quantidade: number): number {
    if (!this.estaVivo() || !Number.isFinite(quantidade) || quantidade <= 0) {
      return 0;
    }
    const dano = Math.min(this.vida, Math.max(0, Math.floor(quantidade)));
    this.vida -= dano;
    return dano;
  }

  public aplicarEfeito(efeito: EfeitoDeStatus): boolean {
    if (!this.estaVivo()) return false;
    const existente = this.efeitos.find((ativo) => ativo.tipo === efeito.tipo);
    if (existente !== undefined) {
      existente.renovarDuracao(existente.duracao + efeito.duracao);
    } else {
      this.efeitos.push(efeito);
    }
    this.sincronizarTag(efeito.tipo, true);
    return true;
  }

  public removerEfeito(tipo: TipoDeEfeito): boolean {
    const antes = this.efeitos.length;
    for (let i = this.efeitos.length - 1; i >= 0; i -= 1) {
      if (this.efeitos[i]?.tipo === tipo) {
        this.efeitos.splice(i, 1);
      }
    }
    this.sincronizarTag(tipo, false);
    return this.efeitos.length < antes;
  }

  public temEfeito(tipo: TipoDeEfeito): boolean {
    return this.efeitos.some((efeito) => efeito.tipo === tipo);
  }

  public empurrar(): void {
    this.turnosEmpurrado = 1;
  }

  public atacar(
    alvo: Combatente,
    contexto: ContextoDeHabilidade,
  ): ResultadoDeDano | null {
    if (!this.estaVivo() || !alvo.estaVivo()) return null;
    if (this.temEfeito(TipoDeEfeito.ATORDOADO)) return null;

    const ataque: Ataque = {
      origem: this,
      danoBruto: this.forca,
      tipo: TipoDeDano.FISICO,
      distancia:
        this.turnosEmpurrado > 0
          ? Distancia.DISTANCIA
          : Distancia.CORPO_A_CORPO,
      chanceDeAcerto: calcularChanceDeAcerto(this.agilidade, alvo.esquiva),
      chanceDeCritico: calcularChanceDeCritico(this.agilidade),
      multiplicadorCritico: CONFIG.multiplicadorCriticoBase,
    };
    return alvo.receberDano(ataque, contexto);
  }

  public finalizarTurno(contexto: ContextoDeHabilidade): void {
    for (const efeito of [...this.efeitos]) {
      if (this.estaVivo()) {
        efeito.aoTodoTurno(this, contexto);
      }
      efeito.reduzirDuracao();
      if (!efeito.ativo) {
        this.removerEfeito(efeito.tipo);
      }
    }
    this.turnosEmpurrado = Math.max(0, this.turnosEmpurrado - 1);
  }

  private sincronizarTag(tipo: TipoDeEfeito, aplicar: boolean): void {
    if (tipo === TipoDeEfeito.MOLHADO) {
      if (aplicar) this.tagsInternas.add(TagDeCombate.MOLHADO);
      else if (!this.temEfeito(TipoDeEfeito.MOLHADO)) {
        this.tagsInternas.delete(TagDeCombate.MOLHADO);
      }
    }
    if (tipo === TipoDeEfeito.ATORDOADO) {
      if (aplicar) this.tagsInternas.add(TagDeCombate.ATORDOADO);
      else if (!this.temEfeito(TipoDeEfeito.ATORDOADO)) {
        this.tagsInternas.delete(TagDeCombate.ATORDOADO);
      }
    }
  }

  private resultadoVazio(): ResultadoDeDano {
    return {
      danoBruto: 0,
      danoMitigado: 0,
      danoInterceptado: 0,
      danoFinal: 0,
      esquivou: false,
      critico: false,
      morreu: false,
    };
  }
}

/** Contexto mínimo para a simulação; o módulo real fornece outro. */
class ContextoSimulado implements ContextoDeHabilidade {
  private indice = 0;

  public constructor(
    public readonly modo: ModoDeJogo,
    public readonly aliados: readonly Personagem[],
    public readonly inimigos: readonly Combatente[],
    private readonly valores: readonly number[] = [
      0.1, 0.15, 0.2, 0.25, 0.3, 0.35,
    ],
  ) {}

  public proximoAleatorio(): number {
    const valor = this.valores[this.indice % this.valores.length] ?? 0.1;
    this.indice += 1;
    return valor;
  }

  public static solo(
    usuario: Personagem,
    inimigos: readonly Combatente[],
  ): ContextoSimulado {
    return new ContextoSimulado(ModoDeJogo.SOLO, [usuario], inimigos);
  }

  public static party(
    equipe: Equipe,
    inimigos: readonly Combatente[],
  ): ContextoSimulado {
    return new ContextoSimulado(ModoDeJogo.PARTY, equipe.membros, inimigos);
  }
}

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
    )}, final ${numero(resultado.danoFinal)}${
      resultado.critico ? ' [CRÍTICO]' : ''
    }${resultado.esquivou ? ' [ESQUIVOU]' : ''}${
      resultado.morreu ? ' [MORREU]' : ''
    }`,
  );
}

function verificar(condicao: boolean, mensagem: string): void {
  if (!condicao) {
    throw new Error(`Falha na simulação: ${mensagem}`);
  }
}

function criarAlvo(
  nome: string,
  pontosDeVida = 600,
  tags: readonly TagDeCombate[] = [],
  forca = 30,
): AlvoSimulado {
  return new AlvoSimulado({ nome, pontosDeVida, tags, forca });
}

/** Progresso com Clérigo, Bárbaro e Paladino liberados. */
function progressoCompleto(): ProgressoDoJogador {
  const progresso = new ProgressoDoJogador();
  progresso.registrarRunFinalizada(ClasseDePersonagem.GUERREIRO);
  progresso.registrarRunFinalizada(ClasseDePersonagem.CURANDEIRO);
  progresso.registrarRunFinalizada(ClasseDePersonagem.CLERIGO);
  return progresso;
}

function conjurarVariasVezes(
  mago: Mago,
  nomeDaHabilidade: string,
  contexto: ContextoDeHabilidade,
  vezes: number,
  alvos?: readonly Combatente[],
): void {
  for (let i = 0; i < vezes; i += 1) {
    mago.recuperarTotalmente();
    const resultado = mago.usarHabilidade(nomeDaHabilidade, contexto, alvos);
    if (!resultado.sucesso) {
      throw new Error(
        `Falha ao conjurar ${nomeDaHabilidade} (${i + 1}/${vezes}): ${resultado.mensagem}`,
      );
    }
  }
}

// ---------------------------------------------------------------------------
// 1. MODO SOLO
// ---------------------------------------------------------------------------

function cenarioGuerreiroSolo(): void {
  subtitulo('Guerreiro em SOLO');
  const guerreiro = new Guerreiro('Aragorn', 5);
  const orc = criarAlvo('Orc', 600);
  const contexto = ContextoSimulado.solo(guerreiro, [orc]);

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

  console.log(guerreiro.usarHabilidade('Postura Defensiva', contexto).mensagem);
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
  const goblin = criarAlvo('Goblin', 1000);
  const demonio = criarAlvo('Demônio', 1000, [TagDeCombate.DEMONIO]);
  const contexto = ContextoSimulado.solo(mago, [goblin, demonio]);

  console.log(mago.usarHabilidade('Bola de Fogo', contexto).mensagem);
  console.log(
    `Queimadura no Goblin? ${goblin.temEfeito(TipoDeEfeito.QUEIMADURA)}`,
  );

  console.log(mago.usarHabilidade('Lança de Gelo', contexto, [goblin]).mensagem);
  console.log(
    `Lentidão no Goblin? ${goblin.temEfeito(TipoDeEfeito.LENTIDAO)}`,
  );

  goblin.aplicarEfeito(new Molhado(2, mago));
  console.log(mago.usarHabilidade('Descarga Elétrica', contexto).mensagem);
  console.log(`Molhado consumido? ${!goblin.temTag(TagDeCombate.MOLHADO)}`);
  console.log(`Afinidade: ${mago.resumoDeAfinidade}.`);
  console.log(
    `Magias avançadas: ${
      mago.magiasAvancadasDisponiveis().join(', ') || 'nenhuma'
    }.`,
  );
}

function cenarioArqueiroSolo(): void {
  subtitulo('Arqueiro em SOLO');
  const arqueiro = new Arqueiro('Legolas', 5);
  const inimigos = [
    criarAlvo('Goblin A', 800),
    criarAlvo('Goblin B', 800),
    criarAlvo('Goblin C', 800),
  ];
  const contexto = ContextoSimulado.solo(arqueiro, inimigos);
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
  const inimigo = criarAlvo('Lobo', 600);
  const contexto = ContextoSimulado.solo(curandeiro, [inimigo]);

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
  console.log(curandeiro.usarHabilidade('Cura Restauradora', contexto).mensagem);
  console.log(
    `Penalidades depois: Sangramento=${curandeiro.temEfeito(
      TipoDeEfeito.SANGRAMENTO,
    )}, Veneno=${curandeiro.temEfeito(TipoDeEfeito.VENENO)}, Regeneração=${curandeiro.temEfeito(
      TipoDeEfeito.REGENERACAO,
    )}.`,
  );
  verificar(
    curandeiro.pontosDeVida <= curandeiro.pontosDeVidaMaximos,
    'a cura não pode ultrapassar o máximo',
  );
}

function cenarioClerigoSolo(): void {
  subtitulo('Clérigo em SOLO e balanceamento de Mão de Deus');
  const clerigo = new Clerigo('Tirion', 20);
  const esqueleto = criarAlvo('Esqueleto', 50_000, [
    TagDeCombate.MORTO_VIVO,
  ]);
  const golem = criarAlvo('Golem Resistente', 50_000);

  const contextoVulneravel = ContextoSimulado.solo(clerigo, [esqueleto]);
  const contextoResistente = ContextoSimulado.solo(clerigo, [golem]);

  console.log(
    `Nível ${clerigo.nivel} | FORÇA ${clerigo.atributo(
      Atributo.FORCA,
    )} | ataque mágico ${numero(clerigo.ataqueMagico)} | Fé ${clerigo.atributo(
      Atributo.FE,
    )}.`,
  );

  clerigo.recuperarTotalmente();
  const contraVulneravel = clerigo.usarHabilidade(
    'Mão de Deus',
    contextoVulneravel,
  );
  clerigo.recuperarTotalmente();
  const contraResistente = clerigo.usarHabilidade(
    'Mão de Deus',
    contextoResistente,
  );

  console.log(`Vulnerável (morto-vivo): ${contraVulneravel.mensagem}`);
  console.log(`Resistente (sem tag sagrada): ${contraResistente.mensagem}`);
  console.log(
    `Dano final: vulnerável ${numero(
      contraVulneravel.danoCausado,
    )} x resistente ${numero(contraResistente.danoCausado)}.`,
  );
  verificar(
    contraResistente.danoCausado < contraVulneravel.danoCausado,
    'o dano contra resistentes deve ser menor que o dano contra vulneráveis',
  );
  verificar(
    contraResistente.danoCausado <=
      clerigo.atributo(Atributo.FORCA) *
        CONFIG.clerigo.maoDeDeus.multiplicadorDeForcaContraResistente,
    'o dano contra resistentes deve ser calculado a partir da FORÇA',
  );

  const contexto = ContextoSimulado.solo(clerigo, [esqueleto]);
  console.log(clerigo.usarHabilidade('Benção Divina', contexto).mensagem);
  console.log(
    `Bênção ativa em si? ${clerigo.temEfeito(TipoDeEfeito.BENCAO)}.`,
  );
}

function cenarioBarbaroSolo(): void {
  subtitulo('Bárbaro em SOLO');
  const barbaro = new Barbaro('Conan', 5);
  const inimigo = criarAlvo('Troll', 1200);
  const contexto = ContextoSimulado.solo(barbaro, [inimigo]);

  console.log(barbaro.usarHabilidade('Berserk', contexto).mensagem);
  const vidaAntes = barbaro.pontosDeVida;
  resumoDeDano('Ataque em Berserk', barbaro.atacarBasico(inimigo, contexto));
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
  const inimigo = criarAlvo('Chefe', 1200, [TagDeCombate.CHEFE], 90);
  const contexto = ContextoSimulado.solo(paladino, [inimigo]);

  console.log(paladino.usarHabilidade('Proteção Divina', contexto).mensagem);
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

  const orc = criarAlvo('Orc Chefe', 2400, [], 120);
  const demonio = criarAlvo('Demônio', 2000, [TagDeCombate.DEMONIO], 60);
  const contexto = ContextoSimulado.party(equipe, [orc, demonio]);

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

  guerreiro.sofrerDanoDireto(60);
  console.log(`\n${guerreiro.nome} ferido: ${numero(guerreiro.pontosDeVida)} PV.`);
  console.log(
    curandeiro.usarHabilidade('Cura Simples', contexto, [guerreiro]).mensagem,
  );

  guerreiro.sofrerDanoDireto(35);
  guerreiro.aplicarEfeito(new Sangramento(4, 3, orc));
  guerreiro.aplicarEfeito(new Veneno(3, 3, orc));
  console.log(
    curandeiro.usarHabilidade('Cura Restauradora', contexto, [guerreiro])
      .mensagem,
  );

  console.log(clerigo.usarHabilidade('Benção Divina', contexto).mensagem);
  console.log(
    `Bênção em todos? ${equipe.membros
      .map(
        (membro) =>
          `${membro.nome}=${membro.temEfeito(TipoDeEfeito.BENCAO)}`,
      )
      .join(', ')}.`,
  );

  console.log(paladino.usarHabilidade('Proteção Divina', contexto).mensagem);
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
  verificar(
    curandeiro.pontosDeVida === vidaCurandeiroAntes,
    'o Curandeiro protegido não deveria perder PV',
  );
  verificar(
    paladino.pontosDeVida < vidaPaladinoAntes,
    'o Paladino deveria pagar o custo da proteção',
  );

  const protecao = paladino.obterEfeito(TipoDeEfeito.PROTECAO_DIVINA);
  console.log(
    `Proteção Divina ativa? ${protecao !== undefined}; duração restante: ${
      protecao?.duracao ?? 0
    }.`,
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
    )}, PV ${numero(guerreiro.pontosDeVidaMaximos)}, XP para o próximo nível ${
      guerreiro.xpParaProximoNivel
    }, eficiência ${guerreiro.eficienciaDasHabilidades.toFixed(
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
  verificar(
    guerreiro.pontosDisponiveis >= 0,
    'os pontos disponíveis nunca podem ficar negativos',
  );
  verificar(
    guerreiro.nivel >= 1 && guerreiro.nivel <= CONFIG.nivelMaximo,
    'o nível deve permanecer dentro dos limites',
  );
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
    `Disponíveis inicialmente: ${progresso.classesDisponiveis().join(', ')}.`,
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

  verificar(
    clerigo !== null && barbaro !== null && paladino !== null,
    'todos os desbloqueios deveriam funcionar',
  );
  console.log(
    `Resumo de runs: ${JSON.stringify(progresso.resumoDeRuns)}.`,
  );
}

// ---------------------------------------------------------------------------
// 5. MAGO: AFINIDADE POR NÍVEL + USO DOS ELEMENTOS
// ---------------------------------------------------------------------------

function cenarioMagoAfinidade(): void {
  titulo('5) MAGO: nível + elementos mais usados (desbloqueio lento)');

  subtitulo('Nível 5 ainda não libera magia avançada, mesmo com 18 usos');
  const magoJovem = new Mago('Jovem', 5);
  const alvoJovem = criarAlvo('Alvo de Treino', 1_000_000);
  const contextoJovem = ContextoSimulado.solo(magoJovem, [alvoJovem]);
  conjurarVariasVezes(
    magoJovem,
    'Bola de Fogo',
    contextoJovem,
    18,
  );
  console.log(`Afinidade: ${magoJovem.resumoDeAfinidade}.`);
  console.log(
    `Magias avançadas: ${
      magoJovem.magiasAvancadasDisponiveis().join(', ') || 'nenhuma'
    }.`,
  );
  verificar(
    magoJovem.magiasAvancadasDisponiveis().length === 0,
    'o nível 5 não deveria liberar magias avançadas',
  );

  subtitulo('Nível 10 + 18 usos de Fogo (100% do total) libera Meteoro');
  const magoFogo = new Mago('Piro', 10);
  const alvoFogo = criarAlvo('Alvo de Fogo', 1_000_000);
  const contextoFogo = ContextoSimulado.solo(magoFogo, [alvoFogo]);
  conjurarVariasVezes(magoFogo, 'Bola de Fogo', contextoFogo, 18);
  console.log(`Afinidade: ${magoFogo.resumoDeAfinidade}.`);
  console.log(
    `Magias avançadas: ${
      magoFogo.magiasAvancadasDisponiveis().join(', ') || 'nenhuma'
    }.`,
  );
  verificar(
    magoFogo.magiasAvancadasDisponiveis().includes('Meteoro'),
    'Meteoro deveria estar disponível',
  );
  magoFogo.recuperarTotalmente();
  console.log(magoFogo.usarHabilidade('Meteoro', contextoFogo).mensagem);

  subtitulo('Uso distribuído (14/13/13) libera Ressonância, mas não as focadas');
  const magoHibrido = new Mago('Híbrido', 20);
  const alvoHibrido = criarAlvo('Alvo Híbrido', 2_000_000);
  const contextoHibrido = ContextoSimulado.solo(magoHibrido, [alvoHibrido]);
  conjurarVariasVezes(magoHibrido, 'Bola de Fogo', contextoHibrido, 14);
  conjurarVariasVezes(
    magoHibrido,
    'Lança de Gelo',
    contextoHibrido,
    13,
    [alvoHibrido],
  );
  conjurarVariasVezes(magoHibrido, 'Descarga Elétrica', contextoHibrido, 13);
  console.log(`Afinidade: ${magoHibrido.resumoDeAfinidade}.`);
  console.log(
    `Magias desbloqueadas: ${
      magoHibrido.magiasAvancadasDisponiveis().join(', ') || 'nenhuma'
    }.`,
  );
  verificar(
    magoHibrido.magiasAvancadasDisponiveis().includes('Ressonância Elemental'),
    'Ressonância deveria estar disponível',
  );
  verificar(
    !magoHibrido.magiasAvancadasDisponiveis().includes('Meteoro'),
    'Meteoro não deveria estar disponível sem foco de 40% em Fogo',
  );
  magoHibrido.recuperarTotalmente();
  console.log(
    magoHibrido.usarHabilidade('Ressonância Elemental', contextoHibrido)
      .mensagem,
  );

  subtitulo('Nível 30 + 20 usos de cada elemento + 75 totais libera Cataclismo');
  const magoCataclismo = new Mago('Arcano', 30);
  const alvoCataclismo = criarAlvo('Alvo Arcano', 5_000_000);
  const contextoCataclismo = ContextoSimulado.solo(magoCataclismo, [
    alvoCataclismo,
  ]);
  conjurarVariasVezes(magoCataclismo, 'Bola de Fogo', contextoCataclismo, 25);
  conjurarVariasVezes(
    magoCataclismo,
    'Lança de Gelo',
    contextoCataclismo,
    25,
    [alvoCataclismo],
  );
  conjurarVariasVezes(
    magoCataclismo,
    'Descarga Elétrica',
    contextoCataclismo,
    25,
  );
  console.log(`Afinidade: ${magoCataclismo.resumoDeAfinidade}.`);
  console.log(
    `Magias desbloqueadas: ${
      magoCataclismo.magiasAvancadasDisponiveis().join(', ') || 'nenhuma'
    }.`,
  );
  verificar(
    magoCataclismo
      .magiasAvancadasDisponiveis()
      .includes('Cataclismo Arcano'),
    'Cataclismo deveria estar disponível',
  );
  magoCataclismo.recuperarTotalmente();
  console.log(
    magoCataclismo.usarHabilidade('Cataclismo Arcano', contextoCataclismo)
      .mensagem,
  );

  console.log(
    '\nObservação: as magias avançadas exigem nível, volume de uso do elemento e foco (>= 40% do total).',
  );
}

// ---------------------------------------------------------------------------
// Execução
// ---------------------------------------------------------------------------

function main(): void {
  console.log('SISTEMA DE PERSONAGENS PARA RPG DE TURNOS - DEMONSTRAÇÃO');
  console.log(
    'Simulação local determinística; o módulo não contém motor de combate.',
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
  console.log('Simulação concluída sem falhas de verificação.');
}

main();
