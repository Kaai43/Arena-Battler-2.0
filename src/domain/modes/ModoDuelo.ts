import { EstrategiaDecisao } from "../ai/EstrategiaDecisao.js";
import { Personagem } from "../base/Personagem.js";
import { BatalhaInvalidaError, JogadorDerrotadoError } from "../errors/index.js";
import {
  CatalogoAtaquesDungeon,
  TipoAtaqueDungeon,
} from "../dungeon/AtaquesDungeon.js";
import { ModoBatalha } from "./ModoBatalha.js";

export type TipoAcaoJogador = TipoAtaqueDungeon | "HABILIDADE_ESPECIAL";

export type VencedorBatalha = "JOGADOR" | "INIMIGOS" | null;

export interface ResultadoTurnoBatalha {
  turno: number;
  ator: Personagem;
  alvo: Personagem;
  acao: string;
  valor: number;
  critico: boolean;
  descricao: string;
  finalizado: boolean;
  vencedor: VencedorBatalha;
}

/**
 * Motor de combate em turnos para confrontos entre jogador e um ou mais inimigos.
 *
 * - **Responsabilidade:** Controlar turnos, validação de alvos, disparo de exceções e detecção de vitória/derrota sem tocar no DOM.
 * - **Conceito de POO aplicado:** Herança (`extends ModoBatalha`), Composição (`EstrategiaDecisao`) e Polimorfismo (`Personagem`).
 * - **Comportamento exclusivo:** Suporta múltiplos inimigos simultâneos e delega as decisões da IA para `EstrategiaDecisao`.
 */
export class ModoDuelo extends ModoBatalha {
  private readonly _jogador: Personagem;
  private readonly _inimigos: Personagem[];
  private readonly _estrategiaInimigo: EstrategiaDecisao;
  private _vencedor: VencedorBatalha = null;

  constructor(
    jogador: Personagem,
    inimigos: Personagem | Personagem[],
    estrategiaInimigo: EstrategiaDecisao = new EstrategiaDecisao()
  ) {
    super(
      "Modo Duelo",
      "Combate tático em turnos suportando confronto 1v1 ou contra múltiplos inimigos."
    );

    const listaInimigos = Array.isArray(inimigos) ? [...inimigos] : [inimigos];
    if (listaInimigos.length === 0) {
      throw new BatalhaInvalidaError("A batalha exige pelo menos um inimigo.");
    }
    if (!jogador.estaVivo()) {
      throw new JogadorDerrotadoError(
        `${jogador.nome} já foi derrotado e não pode entrar em batalha.`
      );
    }

    const vistos = new Set<Personagem>([jogador]);
    for (const inimigo of listaInimigos) {
      if (vistos.has(inimigo)) {
        throw new BatalhaInvalidaError(
          "Todos os combatentes da batalha devem ser instâncias distintas."
        );
      }
      if (!inimigo.estaVivo()) {
        throw new JogadorDerrotadoError(
          `${inimigo.nome} já foi derrotado e não pode iniciar o combate.`
        );
      }
      vistos.add(inimigo);
    }

    this._jogador = jogador;
    this._inimigos = listaInimigos;
    this._estrategiaInimigo = estrategiaInimigo;
  }

  get jogador(): Personagem {
    return this._jogador;
  }

  get inimigos(): readonly Personagem[] {
    return [...this._inimigos];
  }

  get vencedor(): VencedorBatalha {
    return this._vencedor;
  }

  private validarAlvoPertenceBatalha(alvo: Personagem): void {
    const pertence = alvo === this._jogador || this._inimigos.includes(alvo);
    if (!pertence) {
      throw new BatalhaInvalidaError(
        `${alvo.nome} não pertence a esta batalha.`
      );
    }
  }

  private atualizarEstadoFinalizacao(): void {
    if (!this._jogador.estaVivo()) {
      this._finalizado = true;
      this._vencedor = "INIMIGOS";
      return;
    }

    if (this._inimigos.every((inimigo) => !inimigo.estaVivo())) {
      this._finalizado = true;
      this._vencedor = "JOGADOR";
    }
  }

  /**
   * Executa a ação escolhida pelo jogador sobre o alvo indicado, propagando exceções de domínio em caso de erro.
   */
  executarAcaoJogador(
    acao: TipoAcaoJogador,
    alvo: Personagem
  ): ResultadoTurnoBatalha {
    this.validarModoEmAndamento();
    this.validarAlvoPertenceBatalha(alvo);

    let valor: number;
    let nomeAcao: string;
    if (acao === "ATAQUE_BASICO") {
      valor = this._jogador.atacar(alvo);
      nomeAcao = "Ataque Básico";
    } else if (acao === "HABILIDADE_ESPECIAL") {
      valor = this._jogador.usarHabilidadeEspecial(alvo);
      nomeAcao = this._jogador.nomeHabilidadeEspecial;
    } else {
      const ataque = CatalogoAtaquesDungeon.obter(acao);
      valor = this._jogador.executarAtaqueTatico(alvo, ataque);
      nomeAcao = ataque.nome;
    }

    const detalhes = this._jogador.ultimoResultadoAcao;
    this._turnoAtual += 1;
    this.atualizarEstadoFinalizacao();

    return {
      turno: this._turnoAtual,
      ator: this._jogador,
      alvo,
      acao: nomeAcao,
      valor,
      critico: detalhes?.critico ?? false,
      descricao:
        detalhes?.descricao ??
        `${this._jogador.nome} usou ${nomeAcao} em ${alvo.nome} (efeito: ${valor}).`,
      finalizado: this._finalizado,
      vencedor: this._vencedor,
    };
  }

  /**
   * Executa o turno de todos os inimigos ainda vivos utilizando `EstrategiaDecisao`.
   */
  executarTurnoInimigos(): ResultadoTurnoBatalha[] {
    this.validarModoEmAndamento();
    if (!this._jogador.estaVivo()) {
      throw new JogadorDerrotadoError(
        `${this._jogador.nome} já foi derrotado e não pode receber turnos inimigos.`
      );
    }

    const resultados: ResultadoTurnoBatalha[] = [];

    for (const inimigo of this._inimigos) {
      if (!inimigo.estaVivo() || !this._jogador.estaVivo()) {
        continue;
      }

      const decisao = this._estrategiaInimigo.escolherAcao(inimigo, this._jogador);
      const alvoAcao =
        decisao.acao === "ACAO_DEFENSIVA_CURA" ? inimigo : this._jogador;

      const valor =
        decisao.acao === "ATAQUE_BASICO"
          ? inimigo.atacar(alvoAcao)
          : inimigo.usarHabilidadeEspecial(alvoAcao);

      const detalhes = inimigo.ultimoResultadoAcao;
      this._turnoAtual += 1;
      this.atualizarEstadoFinalizacao();

      const nomeAcao =
        decisao.acao === "ATAQUE_BASICO"
          ? "Ataque Básico"
          : inimigo.nomeHabilidadeEspecial;

      resultados.push({
        turno: this._turnoAtual,
        ator: inimigo,
        alvo: alvoAcao,
        acao: nomeAcao,
        valor,
        critico: detalhes?.critico ?? false,
        descricao:
          detalhes?.descricao ??
          `${inimigo.nome} usou ${nomeAcao} em ${alvoAcao.nome} (efeito: ${valor}).`,
        finalizado: this._finalizado,
        vencedor: this._vencedor,
      });
    }

    return resultados;
  }

  /**
   * Executa um turno automático padrão do primeiro inimigo vivo para compatibilidade com `ModoBatalha`.
   */
  override executarTurno(): string {
    const primeiroVivo = this._inimigos.find((inimigo) => inimigo.estaVivo());
    if (!primeiroVivo) {
      this._finalizado = true;
      this._vencedor = "JOGADOR";
      throw new BatalhaInvalidaError("Não há inimigos vivos para continuar o duelo.");
    }

    const resultado = this.executarAcaoJogador("ATAQUE_BASICO", primeiroVivo);
    return resultado.descricao;
  }
}
