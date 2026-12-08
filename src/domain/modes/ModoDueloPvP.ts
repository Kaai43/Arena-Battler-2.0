import { Personagem } from "../base/Personagem.js";
import { CatalogoAtaquesDungeon } from "../dungeon/AtaquesDungeon.js";
import { BatalhaInvalidaError, JogadorDerrotadoError } from "../errors/index.js";
import { ModoBatalha } from "./ModoBatalha.js";
import { TipoAcaoJogador } from "./ModoDuelo.js";

export type LadoDueloPvP = "ESQUERDA" | "DIREITA";

export interface ResultadoTurnoPvP {
  turno: number;
  ladoAtor: LadoDueloPvP;
  proximoLado: LadoDueloPvP;
  ator: Personagem;
  alvo: Personagem;
  acao: string;
  valor: number;
  critico: boolean;
  manaRegenerada: number;
  descricao: string;
  finalizado: boolean;
  vencedor: LadoDueloPvP | null;
}

/**
 * Motor de combate local 1v1 (Jogador vs Jogador no mesmo computador), sem bot.
 *
 * - **Responsabilidade:** Alternar turnos entre o jogador da Esquerda e o jogador da Direita, aplicar regeneração de mana e encerrar ao derrotar um combatente.
 * - **Conceito de POO aplicado:** Herança (`extends ModoBatalha`), Encapsulamento (`_jogadorEsquerda`, `_jogadorDireita`, `_ladoTurno`) e Polimorfismo (`Personagem`).
 * - **Comportamento exclusivo:** Permite que duas pessoas cadastrem seus personagens e controlem diretamente cada turno com regeneração de mana automática.
 */
// HERANÇA + MODO DUELO 1v1 LOCAL (Requisitos 2.1, 2.2 e 2.5):
// Permite que dois jogadores humanos cadastrem seus personagens e alternem turnos sem bot, mantendo a lógica 100% desacoplada do DOM.
export class ModoDueloPvP extends ModoBatalha {
  private readonly _jogadorEsquerda: Personagem;
  private readonly _jogadorDireita: Personagem;
  private _ladoTurno: LadoDueloPvP = "ESQUERDA";
  private _vencedor: LadoDueloPvP | null = null;

  constructor(jogadorEsquerda: Personagem, jogadorDireita: Personagem) {
    super(
      "Modo Duelo 1v1 Local",
      "Confronto direto entre dois jogadores humanos no mesmo computador, alternando turnos."
    );

    if (jogadorEsquerda === jogadorDireita) {
      throw new BatalhaInvalidaError(
        "Os dois jogadores do Duelo 1v1 devem ser instâncias distintas."
      );
    }
    if (!jogadorEsquerda.estaVivo()) {
      throw new JogadorDerrotadoError(
        `${jogadorEsquerda.nome} já foi derrotado e não pode iniciar o Duelo 1v1.`
      );
    }
    if (!jogadorDireita.estaVivo()) {
      throw new JogadorDerrotadoError(
        `${jogadorDireita.nome} já foi derrotado e não pode iniciar o Duelo 1v1.`
      );
    }

    this._jogadorEsquerda = jogadorEsquerda;
    this._jogadorDireita = jogadorDireita;
  }

  get jogadorEsquerda(): Personagem {
    return this._jogadorEsquerda;
  }

  get jogadorDireita(): Personagem {
    return this._jogadorDireita;
  }

  get ladoTurno(): LadoDueloPvP {
    return this._ladoTurno;
  }

  get vencedor(): LadoDueloPvP | null {
    return this._vencedor;
  }

  get jogadorAtivo(): Personagem {
    return this._ladoTurno === "ESQUERDA"
      ? this._jogadorEsquerda
      : this._jogadorDireita;
  }

  get oponenteAtivo(): Personagem {
    return this._ladoTurno === "ESQUERDA"
      ? this._jogadorDireita
      : this._jogadorEsquerda;
  }

  /**
   * Executa a ação do jogador do turno atual, aplica regeneração de mana e passa a vez para o outro lado.
   */
  executarAcaoTurno(
    acao: TipoAcaoJogador,
    alvo: Personagem
  ): ResultadoTurnoPvP {
    this.validarModoEmAndamento();
    if (alvo !== this._jogadorEsquerda && alvo !== this._jogadorDireita) {
      throw new BatalhaInvalidaError(
        `${alvo.nome} não pertence a este Duelo 1v1.`
      );
    }

    const ladoAtor = this._ladoTurno;
    const ator = this.jogadorAtivo;
    const energiaAntes = ator.energia;
    let valor: number;
    let nomeAcao: string;

    if (acao === "ATAQUE_BASICO") {
      valor = ator.atacar(alvo);
      nomeAcao = "Ataque Básico";
    } else if (acao === "HABILIDADE_ESPECIAL") {
      valor = ator.usarHabilidadeEspecial(alvo);
      nomeAcao = ator.nomeHabilidadeEspecial;
    } else {
      const ataque = CatalogoAtaquesDungeon.obter(acao);
      valor = ator.executarAtaqueTatico(alvo, ataque);
      nomeAcao = ataque.nome;
    }

    const manaGasta = Math.max(0, energiaAntes - ator.energia);
    const manaRegenerada = ator.regenerarManaPorRodada(manaGasta);

    const detalhes = ator.ultimoResultadoAcao;
    this._turnoAtual += 1;

    if (!this._jogadorDireita.estaVivo()) {
      this._finalizado = true;
      this._vencedor = "ESQUERDA";
    } else if (!this._jogadorEsquerda.estaVivo()) {
      this._finalizado = true;
      this._vencedor = "DIREITA";
    } else {
      this._ladoTurno = ladoAtor === "ESQUERDA" ? "DIREITA" : "ESQUERDA";
    }

    const descricaoBase =
      detalhes?.descricao ??
      `${ator.nome} usou ${nomeAcao} em ${alvo.nome} (efeito: ${valor}).`;
    const descricao =
      manaRegenerada > 0
        ? `${descricaoBase} (+${manaRegenerada} mana)`
        : descricaoBase;

    return {
      turno: this._turnoAtual,
      ladoAtor,
      proximoLado: this._ladoTurno,
      ator,
      alvo,
      acao: nomeAcao,
      valor,
      critico: detalhes?.critico ?? false,
      manaRegenerada,
      descricao,
      finalizado: this._finalizado,
      vencedor: this._vencedor,
    };
  }

  override executarTurno(): string {
    const resultado = this.executarAcaoTurno("ATAQUE_BASICO", this.oponenteAtivo);
    return resultado.descricao;
  }
}
