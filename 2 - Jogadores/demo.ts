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
  Alquimista,
  Arqueiro,
  Barbaro,
  ClasseDePersonagem,
  FabricaDePersonagens,
  Invocador,
  Paladino,
  Vampiro,
} from './personagens/personagens';
import { ProgressoDoJogador } from './progressao/ProgressoDoJogador';
import { Equipe } from './nucleo/Equipe';
import type { Personagem } from './nucleo/Personagem';
import type { EfeitoDeStatus } from './nucleo/EfeitoDeStatus';
import { Veneno } from './nucleo/EfeitoDeStatus';
import {
  calcularChanceDeAcerto,
  calcularChanceDeCritico,
  calcularReducaoPercentual,
  CONFIG,
} from './nucleo/Config';
import {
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

/** Progresso inicial: todas as seis classes já vêm liberadas. */
function progressoCompleto(): ProgressoDoJogador {
  return new ProgressoDoJogador();
}

// ---------------------------------------------------------------------------
// 1. Modo SOLO
// ---------------------------------------------------------------------------

interface CenarioDeClasse {
  readonly titulo: string;
  readonly personagem: Personagem;
  readonly habilidade: string;
}

function cenarioSoloDaClasse(cenario: CenarioDeClasse): void {
  subtitulo(cenario.titulo);
  const guerreiroFake = criarAlvo('Oponente', 600);
  const contexto = ContextoSimulado.solo(cenario.personagem, [guerreiroFake]);
  const personagem = cenario.personagem;

  console.log(
    `${personagem.nome}: PV ${numero(personagem.pontosDeVida)}, ataque ${numero(
      personagem.ataqueFisico,
    )}, defesa ${numero(personagem.defesaFisica)}, ouro ${
      personagem.ouro
    }, munição ${personagem.municao}.`,
  );

  const habilidade = personagem.usarHabilidade(
    cenario.habilidade,
    contexto,
    [guerreiroFake],
  );
  console.log(habilidade.mensagem);
  resumoDeDano(
    `Ataque básico de ${personagem.nome}`,
    personagem.atacarBasico(guerreiroFake, contexto),
  );
  personagem.finalizarTurno(contexto);
}

function cenarioSoloCompleto(): void {
  cenarioSoloDaClasse({
    titulo: 'Bárbaro em SOLO (dano cresce com a vida perdida)',
    personagem: new Barbaro('Ragnar', 5),
    habilidade: 'Berserk',
  });
  cenarioSoloDaClasse({
    titulo: 'Paladino em SOLO (ouro vira escudo)',
    personagem: new Paladino('Lancelot', 5),
    habilidade: 'Proteção Divina',
  });
  cenarioSoloDaClasse({
    titulo: 'Arqueiro em SOLO (críticos à distância)',
    personagem: new Arqueiro('Legolas', 5),
    habilidade: 'Tiro Crítico',
  });
  cenarioSoloDaClasse({
    titulo: 'Alquimista em SOLO (reagentes e dano contínuo)',
    personagem: new Alquimista('Paracelso', 5),
    habilidade: 'Frasco Ácido',
  });
  cenarioSoloDaClasse({
    titulo: 'Invocador em SOLO (criatura com vida própria)',
    personagem: new Invocador('Morgana', 5),
    habilidade: 'Invocar Espírito Elemental',
  });
  cenarioSoloDaClasse({
    titulo: 'Vampiro em SOLO (dreno de vida)',
    personagem: new Vampiro('Drakul', 5),
    habilidade: 'Mordida Vampírica',
  });
}

// ---------------------------------------------------------------------------
// 2. Modo PARTY
// ---------------------------------------------------------------------------

function cenarioParty(): void {
  subtitulo('PARTY: Paladino protege o Invocador e as criaturas lutam');

  const paladino = new Paladino('Lancelot', 5);
  const invocador = new Invocador('Morgana', 5);
  const equipe = new Equipe('Heróis');
  equipe.adicionar(paladino);
  equipe.adicionar(invocador);

  const chefe = criarAlvo('Chefe', 900);
  const contexto = ContextoSimulado.party(equipe, [chefe]);

  const invocacao = invocador.usarHabilidade(
    'Invocar Espírito Elemental',
    contexto,
  );
  console.log(invocacao.mensagem);

  const protecao = paladino.usarHabilidade('Proteção Divina', contexto);
  console.log(protecao.mensagem);

  const vidaDasCriaturas = invocador.criaturasAtivas;
  invocador.finalizarTurno(contexto);
  verificar(
    vidaDasCriaturas === 1 && invocador.criaturasAtivas === 1,
    'a criatura deveria permanecer ativa',
  );
  console.log(
    `Chefe após o ciclo das criaturas: ${numero(chefe.pontosDeVida)} PV.`,
  );
}

// ---------------------------------------------------------------------------
// 3. Progressão e fábrica
// ---------------------------------------------------------------------------

function cenarioProgressao(): void {
  subtitulo('PROGRESSO: todas as seis classes disponíveis desde o início');
  const progresso = progressoCompleto();
  const disponiveis = progresso.classesDisponiveis();
  console.log(`Classes disponíveis: ${disponiveis.join(', ')}.`);
  verificar(
    disponiveis.length === TODAS_AS_CLASSES.length,
    'todas as classes deveriam começar desbloqueadas',
  );

  const criado = FabricaDePersonagens.criar(
    ClasseDePersonagem.VAMPIRO,
    'Drakul',
    progresso,
    5,
  );
  console.log(`Fábrica criou ${criado.nome} (${criado.classe}).`);
}

// ---------------------------------------------------------------------------
// 4. Exceções personalizadas
// ---------------------------------------------------------------------------

function cenarioExcecoes(): void {
  subtitulo('EXCEÇÕES: ouro, munição e personagem derrotado');

  const paladino = new Paladino('Sem Ouro', 3);
  try {
    paladino.converterOuroEmEscudo(paladino.ouro + 50);
  } catch (erro) {
    console.log(`Ouro: ${(erro as Error).message}`);
  }

  const alquimista = new Alquimista('Sem Reagentes', 3);
  alquimista.municao = 0;
  const alvo = criarAlvo('Alvo', 600);
  const contexto = ContextoSimulado.solo(alquimista, [alvo]);
  try {
    alquimista.usarHabilidade('Frasco Ácido', contexto, [alvo]);
  } catch (erro) {
    console.log(`Munição: ${(erro as Error).message}`);
  }

  const vampiro = new Vampiro('Caído', 3);
  vampiro.sofrerDanoDireto(vampiro.pontosDeVida);
  const contextoVampiro = ContextoSimulado.solo(vampiro, [alvo]);
  try {
    vampiro.atacarBasico(alvo, contextoVampiro);
  } catch (erro) {
    console.log(`Derrotado: ${(erro as Error).message}`);
  }
}

// ---------------------------------------------------------------------------
// 5. Efeito de status
// ---------------------------------------------------------------------------

function cenarioEfeitos(): void {
  subtitulo('EFEITOS: Veneno e dano por turno');
  const alvo = criarAlvo('Envenenado', 600);
  const contexto = ContextoSimulado.solo(new Alquimista('Teste', 3), [alvo]);
  const veneno = new Veneno(4, 3);
  alvo.aplicarEfeito(veneno);
  const antes = alvo.pontosDeVida;
  alvo.finalizarTurno(contexto);
  console.log(
    `Veneno: ${numero(antes - alvo.pontosDeVida)} de dano neste turno (${numero(
      veneno.danoPorTurno,
    )}/turno).`,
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
  cenarioExcecoes();
  cenarioEfeitos();

  titulo('FIM DA DEMONSTRAÇÃO');
  console.log(
    `Classes no registro: ${TODAS_AS_CLASSES.length}. Todas disponíveis: ${progressoCompleto()
      .classesDisponiveis()
      .join(', ')}.`,
  );
  console.log('Simulação concluída sem falhas de verificação.');
}

main();
