import { EstrategiaDecisao } from "../ai/EstrategiaDecisao.js";
import { Personagem } from "../base/Personagem.js";
import {
  CatalogoAtaquesDungeon,
  TipoAtaqueDungeon,
} from "../dungeon/AtaquesDungeon.js";
import { BatalhaInvalidaError, JogadorDerrotadoError } from "../errors/index.js";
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
  manaRegenerada: number;
  descricao: string;
  finalizado: boolean;
  vencedor: VencedorBatalha;
}

/**
 * Motor de combate em turnos para confrontos entre jogador (+ aliados opcionais) e um ou mais inimigos.
 *
 * - **Responsabilidade:** Controlar turnos, aliados automáticos, regeneração de mana por rodada e detecção de vitória/derrota sem tocar no DOM.
 * - **Conceito de POO aplicado:** Herança (`extends ModoBatalha`), Composição (`EstrategiaDecisao`) e Polimorfismo (`Personagem`).
 * - **Comportamento exclusivo:** Regenera mana após cada ação (25% da mana gasta ou +6 se gastou 0) e executa aliados automaticamente.
 */
// HERANÇA + COMPOSIÇÃO + POLIMORFISMO (Requisitos 2.1 e 2.5):
// ModoDuelo estende ModoBatalha e opera sobre qualquer subclasse de Personagem (Guerreiro, Mago, Arqueiro, Paladino, Clérigo, AnjoBoss).
export class ModoDuelo extends ModoBatalha {
  private readonly _jogador: Personagem;
  private readonly _aliados: Personagem[];
  private readonly _inimigos: Personagem[];
  private readonly _estrategiaInimigo: EstrategiaDecisao;
  private _vencedor: VencedorBatalha = null;

  constructor(
    jogador: Personagem,
    inimigos: Personagem | Personagem[],
    estrategiaInimigo: EstrategiaDecisao = new EstrategiaDecisao(),
    aliados: Personagem[] = []
  ) {
    super(
      "Modo Duelo",
      "Combate tático em turnos suportando aliados automáticos e múltiplos inimigos."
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
    for (const aliado of aliados) {
      if (vistos.has(aliado)) {
        throw new BatalhaInvalidaError(
          "Todos os combatentes da batalha devem ser instâncias distintas."
        );
      }
      if (!aliado.estaVivo()) {
        throw new JogadorDerrotadoError(
          `${aliado.nome} já foi derrotado e não pode entrar como aliado.`
        );
      }
      vistos.add(aliado);
    }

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
    this._aliados = [...aliados];
    this._inimigos = listaInimigos;
    this._estrategiaInimigo = estrategiaInimigo;
  }

  get jogador(): Personagem {
    return this._jogador;
  }

  get aliados(): readonly Personagem[] {
    return [...this._aliados];
  }

  get inimigos(): readonly Personagem[] {
    return [...this._inimigos];
  }

  get vencedor(): VencedorBatalha {
    return this._vencedor;
  }

  private validarAlvoPertenceBatalha(alvo: Personagem): void {
    const pertence =
      alvo === this._jogador ||
      this._aliados.includes(alvo) ||
      this._inimigos.includes(alvo);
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

  private formatarDescricaoComMana(
    descricaoBase: string,
    manaRegenerada: number
  ): string {
    return manaRegenerada > 0
      ? `${descricaoBase} (+${manaRegenerada} mana)`
      : descricaoBase;
  }

  /**
   * Executa a ação escolhida pelo jogador e aplica regeneração de mana da rodada.
   */
  executarAcaoJogador(
    acao: TipoAcaoJogador,
    alvo: Personagem
  ): ResultadoTurnoBatalha {
    this.validarModoEmAndamento();
    this.validarAlvoPertenceBatalha(alvo);

    const energiaAntes = this._jogador.energia;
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

    const manaGasta = Math.max(0, energiaAntes - this._jogador.energia);
    const manaRegenerada = this._jogador.regenerarManaPorRodada(manaGasta);

    const detalhes = this._jogador.ultimoResultadoAcao;
    this._turnoAtual += 1;
    this.atualizarEstadoFinalizacao();

    const descricaoBase =
      detalhes?.descricao ??
      `${this._jogador.nome} usou ${nomeAcao} em ${alvo.nome} (efeito: ${valor}).`;

    return {
      turno: this._turnoAtual,
      ator: this._jogador,
      alvo,
      acao: nomeAcao,
      valor,
      critico: detalhes?.critico ?? false,
      manaRegenerada,
      descricao: this.formatarDescricaoComMana(descricaoBase, manaRegenerada),
      finalizado: this._finalizado,
      vencedor: this._vencedor,
    };
  }

  /**
   * Escolhe e executa automaticamente a melhor jogada tática do herói (usado pelo Modo Automático na Dungeon).
   */
  executarAcaoAutomaticaJogador(nivelHeroi: number = 1): ResultadoTurnoBatalha {
    this.validarModoEmAndamento();
    const inimigosVivos = this._inimigos.filter((inimigo) => inimigo.estaVivo());
    if (inimigosVivos.length === 0) {
      this.atualizarEstadoFinalizacao();
      throw new BatalhaInvalidaError("Não há inimigos vivos para o turno automático.");
    }

    // Foca o inimigo vivo com menor vida para abater ameaças mais rápido.
    const alvo = inimigosVivos.reduce((menor, atual) =>
      atual.vida < menor.vida ? atual : menor
    );

    const danoBasicoEstimado = Math.max(
      1,
      this._jogador.ataque - Math.floor(alvo.defesa * 0.5)
    );

    // 1. Se o ataque básico já finaliza o inimigo, economiza mana e recupera +6.
    if (alvo.vida <= danoBasicoEstimado) {
      return this.executarAcaoJogador("ATAQUE_BASICO", alvo);
    }

    // 2. Prioriza cura/escudo quando a vida está abaixo de 50% e há mana.
    if (
      this._jogador.tipoHabilidadeEspecial === "DEFENSIVA_CURA" &&
      this._jogador.vida / this._jogador.vidaMaxima < 0.5 &&
      this._jogador.energia >= this._jogador.custoHabilidadeEspecial
    ) {
      return this.executarAcaoJogador("HABILIDADE_ESPECIAL", this._jogador);
    }

    const ataquesDisponiveis = CatalogoAtaquesDungeon.listarDesbloqueados(
      nivelHeroi
    ).filter((ataque) => this._jogador.energia >= ataque.custo);

    const estimarDano = (multiplicador: number, penetracao: number): number => {
      const bruto = Math.round(this._jogador.ataque * multiplicador);
      const mitigacao = Math.floor(alvo.defesa * 0.5 * (1 - penetracao));
      return Math.max(1, bruto - mitigacao);
    };

    // 3. Se existe um golpe lendário (Nv. 99) desbloqueado e disponível, usa imediatamente.
    const golpeLendario = ataquesDisponiveis.find(
      (ataque) => ataque.id === "GOLPE_LENDARIO"
    );
    if (golpeLendario) {
      return this.executarAcaoJogador("GOLPE_LENDARIO", alvo);
    }

    // 4. Avalia todas as opções ofensivas disponíveis por dano real estimado contra a defesa do alvo.
    let melhorAcao: TipoAcaoJogador = "ATAQUE_BASICO";
    let melhorDano = danoBasicoEstimado;

    for (const ataque of ataquesDisponiveis) {
      const dano = estimarDano(ataque.multiplicador, ataque.penetracaoDefesa);
      if (dano > melhorDano) {
        melhorDano = dano;
        melhorAcao = ataque.id;
      }
    }

    if (
      this._jogador.tipoHabilidadeEspecial === "OFENSIVA" &&
      this._jogador.energia >= this._jogador.custoHabilidadeEspecial
    ) {
      const danoEspecialEstimado = estimarDano(1.55, 0.5);
      if (danoEspecialEstimado > melhorDano) {
        melhorDano = danoEspecialEstimado;
        melhorAcao = "HABILIDADE_ESPECIAL";
      }
    }

    // 5. Se mana estiver baixa (< 25%) e o melhor golpe não for letal, usa básico para regenerar +6 mana.
    if (
      melhorAcao !== "ATAQUE_BASICO" &&
      this._jogador.energia < this._jogador.energiaMaxima * 0.25 &&
      melhorDano < alvo.vida
    ) {
      return this.executarAcaoJogador("ATAQUE_BASICO", alvo);
    }

    return this.executarAcaoJogador(melhorAcao, alvo);
  }

  private executarTurnoComIa(
    ator: Personagem,
    alvoOfensivo: Personagem,
    alvoSuporte: Personagem,
    rotuloExtra: string = ""
  ): ResultadoTurnoBatalha {
    const energiaAntes = ator.energia;
    const decisao = this._estrategiaInimigo.escolherAcao(ator, alvoOfensivo);
    const alvoAcao =
      decisao.acao === "ACAO_DEFENSIVA_CURA" ? alvoSuporte : alvoOfensivo;

    const valor =
      decisao.acao === "ATAQUE_BASICO"
        ? ator.atacar(alvoAcao)
        : ator.usarHabilidadeEspecial(alvoAcao);

    const manaGasta = Math.max(0, energiaAntes - ator.energia);
    const manaRegenerada = ator.regenerarManaPorRodada(manaGasta);

    const detalhes = ator.ultimoResultadoAcao;
    this._turnoAtual += 1;
    this.atualizarEstadoFinalizacao();

    const nomeAcao =
      decisao.acao === "ATAQUE_BASICO"
        ? "Ataque Básico"
        : ator.nomeHabilidadeEspecial;
    const descricaoBase =
      detalhes?.descricao ??
      `${ator.nome}${rotuloExtra} usou ${nomeAcao} em ${alvoAcao.nome} (efeito: ${valor}).`;

    return {
      turno: this._turnoAtual,
      ator,
      alvo: alvoAcao,
      acao: nomeAcao,
      valor,
      critico: detalhes?.critico ?? false,
      manaRegenerada,
      descricao: this.formatarDescricaoComMana(descricaoBase, manaRegenerada),
      finalizado: this._finalizado,
      vencedor: this._vencedor,
    };
  }

  /**
   * Executa automaticamente o turno de todos os aliados recrutados que estejam vivos.
   */
  executarTurnoAliados(): ResultadoTurnoBatalha[] {
    this.validarModoEmAndamento();
    const resultados: ResultadoTurnoBatalha[] = [];

    for (const aliado of this._aliados) {
      if (!aliado.estaVivo() || this._finalizado) {
        continue;
      }
      const alvoInimigo = this._inimigos.find((inimigo) => inimigo.estaVivo());
      if (!alvoInimigo) {
        break;
      }

      const alvoSuporte =
        this._jogador.vida < this._jogador.vidaMaxima * 0.6
          ? this._jogador
          : aliado;
      resultados.push(
        this.executarTurnoComIa(aliado, alvoInimigo, alvoSuporte, " (Aliado)")
      );
    }

    return resultados;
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

      resultados.push(
        this.executarTurnoComIa(inimigo, this._jogador, inimigo)
      );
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
