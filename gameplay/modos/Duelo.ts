/**
 * Regras do modo Duelo local (1 contra 1, por turnos).
 *
 * O duelo não conhece DOM: recebe os dois jogadores e uma função de sorteio,
 * expõe o estado por getters e devolve eventos prontos para o log.
 */

import type { ContextoDeHabilidade } from '../../personagens/nucleo/Tipos';
import {
  ModoDeJogo,
  TipoDeAlvo,
} from '../../personagens/nucleo/Tipos';
import { JogadorDeDuelo } from '../JogadorDeDuelo';
import { BatalhaInvalidaError } from '../excecoes/BatalhaInvalidaError';

/** Ação escolhida pelo jogador da vez. */
export type AcaoDeDuelo =
  | { readonly tipo: 'ATAQUE_BASICO' }
  | { readonly tipo: 'HABILIDADE'; readonly nome: string }
  | { readonly tipo: 'PASSAR' };

/** Linha do log de combate. */
export interface EventoDeDuelo {
  readonly turno: number;
  readonly autor: string;
  readonly mensagem: string;
}

/** Resultado final do duelo. */
export interface ResultadoDoDuelo {
  readonly vencedor: JogadorDeDuelo;
  readonly turnos: number;
}

/** Duelo local entre dois jogadores. */
export class Duelo {
  private ordem: readonly [JogadorDeDuelo, JogadorDeDuelo];
  private indiceDaVez = 0;
  private turnoAtual = 1;
  private turnoIniciado = false;
  private encerradoInterno = false;
  private resultadoInterno: ResultadoDoDuelo | null = null;
  private readonly logInterno: EventoDeDuelo[] = [];

  /**
   * @param jogador1 Primeiro jogador criado.
   * @param jogador2 Segundo jogador criado.
   * @param sorteio Função em [0, 1) usada para desempate de iniciativa.
   */
  public constructor(
    private readonly jogador1: JogadorDeDuelo,
    private readonly jogador2: JogadorDeDuelo,
    private readonly sorteio: () => number,
  ) {
    this.ordem = this.definirOrdem();
    this.prepararPersonagens();
  }

  /** Jogador que age agora. */
  public get jogadorDaVez(): JogadorDeDuelo {
    return this.ordem[this.indiceDaVez];
  }

  /** O outro jogador. */
  public get oponente(): JogadorDeDuelo {
    return this.ordem[this.indiceDaVez === 0 ? 1 : 0];
  }

  /** Número do turno/ação atual. */
  public get turno(): number {
    return this.turnoAtual;
  }

  /** Verdadeiro depois que alguém venceu. */
  public get encerrado(): boolean {
    return this.encerradoInterno;
  }

  /** Resultado final, ou null enquanto o duelo continua. */
  public get resultado(): ResultadoDoDuelo | null {
    return this.resultadoInterno;
  }

  /** Cópia imutável do log. */
  public get log(): readonly EventoDeDuelo[] {
    return Object.freeze([...this.logInterno]);
  }

  /**
   * Executa uma ação do jogador da vez.
   * Devolve apenas os eventos gerados por esta chamada.
   */
  public executar(acao: AcaoDeDuelo): readonly EventoDeDuelo[] {
    if (this.encerradoInterno) {
      throw new BatalhaInvalidaError('O duelo já foi encerrado.');
    }

    const inicio = this.logInterno.length;
    const atacante = this.jogadorDaVez;
    const oponente = this.oponente;
    const personagem = atacante.personagem;
    const alvo = oponente.personagem;

    if (!personagem.estaVivo()) {
      this.encerrar(oponente);
      return this.eventosDesde(inicio);
    }

    const contexto = this.criarContexto();
    if (!this.turnoIniciado) {
      personagem.iniciarTurno(contexto);
      this.turnoIniciado = true;
      if (!personagem.estaVivo()) {
        this.encerrar(oponente);
        return this.eventosDesde(inicio);
      }
    }

    if (!personagem.podeAgir) {
      this.registrar(
        atacante,
        `${personagem.nome} está impedido e perde o turno.`,
      );
      this.concluirTurno(contexto);
      return this.eventosDesde(inicio);
    }

    switch (acao.tipo) {
      case 'ATAQUE_BASICO': {
        const resultado = personagem.atacarBasico(alvo, contexto);
        this.registrar(
          atacante,
          this.descreverAtaque(personagem.nome, alvo.nome, resultado),
        );
        this.concluirTurno(contexto);
        break;
      }
      case 'HABILIDADE': {
        this.executarHabilidade(atacante, oponente, contexto, acao.nome);
        break;
      }
      case 'PASSAR': {
        this.registrar(atacante, `${personagem.nome} passa a vez.`);
        this.concluirTurno(contexto);
        break;
      }
    }

    return this.eventosDesde(inicio);
  }

  /** Revanche: restaura os personagens e reinicia o log/ordem. */
  public reiniciar(): void {
    this.logInterno.length = 0;
    this.turnoAtual = 1;
    this.turnoIniciado = false;
    this.encerradoInterno = false;
    this.resultadoInterno = null;
    this.indiceDaVez = 0;
    this.ordem = this.definirOrdem();
    this.prepararPersonagens();
  }

  /** Resolve a habilidade equipada e só consome o turno em caso de sucesso. */
  private executarHabilidade(
    atacante: JogadorDeDuelo,
    oponente: JogadorDeDuelo,
    contexto: ContextoDeHabilidade,
    nome: string,
  ): void {
    const habilidade = atacante.habilidadesEquipadas.find(
      (candidata) => candidata.nome === nome,
    );
    if (habilidade === undefined) {
      throw new BatalhaInvalidaError(
        `A habilidade "${nome}" não está equipada por ${atacante.personagem.nome}.`,
      );
    }

    const alvos =
      habilidade.tipoDeAlvo === TipoDeAlvo.INIMIGO ||
      habilidade.tipoDeAlvo === TipoDeAlvo.INIMIGOS_EM_AREA
        ? [oponente.personagem]
        : [atacante.personagem];

    const resultado = atacante.personagem.usarHabilidade(
      habilidade.nome,
      contexto,
      alvos,
    );
    if (!resultado.sucesso) {
      // Falha de mana/recarga não consome o turno: o jogador escolhe de novo.
      this.registrar(
        atacante,
        `${atacante.personagem.nome} não usa ${habilidade.nome}: ${resultado.mensagem}`,
      );
      return;
    }

    this.registrar(atacante, resultado.mensagem);
    this.concluirTurno(contexto);
  }

  /** Finaliza o turno, verifica a morte e passa a vez. */
  private concluirTurno(contexto: ContextoDeHabilidade): void {
    const atacante = this.jogadorDaVez;
    const oponente = this.oponente;
    atacante.personagem.finalizarTurno(contexto);

    const atacanteVivo = atacante.personagem.estaVivo();
    const oponenteVivo = oponente.personagem.estaVivo();

    if (!oponenteVivo || !atacanteVivo) {
      const vencedor = atacanteVivo ? atacante : oponente;
      this.encerrar(vencedor);
      return;
    }

    this.turnoAtual += 1;
    this.indiceDaVez = this.indiceDaVez === 0 ? 1 : 0;
    this.turnoIniciado = false;
  }

  /** Define o vencedor e registra o encerramento. */
  private encerrar(vencedor: JogadorDeDuelo): void {
    if (this.encerradoInterno) return;
    this.encerradoInterno = true;
    this.resultadoInterno = {
      vencedor,
      turnos: this.turnoAtual,
    };
    this.logInterno.push({
      turno: this.turnoAtual,
      autor: 'Arena',
      mensagem: `${vencedor.personagem.nome} venceu o duelo em ${this.turnoAtual} turno(s).`,
    });
  }

  /** Ordena por iniciativa; empate usa o sorteio injetado. */
  private definirOrdem(): readonly [JogadorDeDuelo, JogadorDeDuelo] {
    const iniciativa1 = this.jogador1.personagem.iniciativa;
    const iniciativa2 = this.jogador2.personagem.iniciativa;
    if (iniciativa1 === iniciativa2) {
      return this.sorteio() < 0.5
        ? [this.jogador1, this.jogador2]
        : [this.jogador2, this.jogador1];
    }
    return iniciativa1 > iniciativa2
      ? [this.jogador1, this.jogador2]
      : [this.jogador2, this.jogador1];
  }

  /** Vida, mana, efeitos e recargas cheios para o início/revanche. */
  private prepararPersonagens(): void {
    this.jogador1.personagem.recuperarTotalmente();
    this.jogador2.personagem.recuperarTotalmente();
  }

  /** Contexto do duelo: o atacante é o único aliado; o oponente é o inimigo. */
  private criarContexto(): ContextoDeHabilidade {
    return {
      modo: ModoDeJogo.DUELO,
      aliados: [this.jogadorDaVez.personagem],
      inimigos: [this.oponente.personagem],
      proximoAleatorio: this.sorteio,
    };
  }

  /** Texto de log de um ataque básico. */
  private descreverAtaque(
    nomeDoAtacante: string,
    nomeDoAlvo: string,
    resultado: {
      readonly danoFinal: number;
      readonly critico: boolean;
      readonly esquivou: boolean;
    },
  ): string {
    if (resultado.esquivou) {
      return `${nomeDoAtacante} ataca ${nomeDoAlvo}, mas ${nomeDoAlvo} esquiva.`;
    }
    const critico = resultado.critico ? ' (crítico)' : '';
    return `${nomeDoAtacante} ataca ${nomeDoAlvo}: ${Math.round(
      resultado.danoFinal,
    )} de dano${critico}.`;
  }

  /** Adiciona um evento ao log e o devolve para o chamador. */
  private registrar(jogador: JogadorDeDuelo, mensagem: string): void {
    this.logInterno.push({
      turno: this.turnoAtual,
      autor: jogador.personagem.nome,
      mensagem,
    });
  }

  /** Fatia os eventos criados desde o início da chamada. */
  private eventosDesde(inicio: number): readonly EventoDeDuelo[] {
    return Object.freeze(this.logInterno.slice(inicio));
  }
}
