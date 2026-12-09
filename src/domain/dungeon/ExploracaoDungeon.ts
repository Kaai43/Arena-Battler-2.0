import { Personagem } from "../base/Personagem.js";
import { ControladorMovimentoDungeon } from "./ControladorMovimentoDungeon.js";
import { Coordenada } from "./Coordenada.js";
import { FabricaInimigosDungeon } from "./FabricaInimigosDungeon.js";
import {
  GerenciadorSpawnInimigos,
  SpawnInimigo,
} from "./GerenciadorSpawnInimigos.js";
import { DificuldadeDungeon, MapaDungeon } from "./MapaDungeon.js";
import { NevoaDungeon } from "./NevoaDungeon.js";
import { ProgressaoJogador } from "./ProgressaoJogador.js";

export interface ResultadoPassoDungeon {
  distanciaPercorrida: number;
  novoSpawn: SpawnInimigo | null;
  encontroSurpresa: Personagem | null;
  bossAcionado: boolean;
}

/**
 * Orquestra exploração, revelação do mapa, encontros aleatórios surpresa e chefe final sem tocar no DOM.
 *
 * - **Responsabilidade:** Gerenciar movimentação na Dungeon, névoa, encontros aleatórios ao caminhar e entrada na sala do chefe.
 * - **Conceito de POO aplicado:** Encapsulamento e Composição (`MapaDungeon`, `ControladorMovimentoDungeon`, `NevoaDungeon`, `GerenciadorSpawnInimigos`).
 * - **Comportamento exclusivo:** Dispara encontros aleatórios ocultos ao caminhar pelos corredores (estilo Chrono Trigger) sem revelar inimigos no mapa.
 */
export class ExploracaoDungeon {
  static readonly TAMANHO_JOGADOR = 24;
  private static readonly _distanciaMinimaEntreEncontros = 155;
  private static readonly _passoChecagemEncontro = 46;

  private readonly _mapa: MapaDungeon;
  private readonly _movimento: ControladorMovimentoDungeon;
  private readonly _nevoa: NevoaDungeon;
  private readonly _spawns: GerenciadorSpawnInimigos;
  private readonly _progressao: ProgressaoJogador;
  private readonly _geradorAleatorio: () => number;
  private _distanciaAcumulada = 0;
  private _distanciaDesdeUltimoEncontro = 0;
  private _bossAcionado = false;
  private _bossDerrotado = false;
  private _rotaAteChefe: Coordenada[] = [];
  private _indiceRotaAteChefe = 0;

  constructor(
    dificuldade: DificuldadeDungeon,
    progressao: ProgressaoJogador,
    geradorAleatorio: () => number = Math.random
  ) {
    this._mapa = new MapaDungeon(dificuldade);
    this._progressao = progressao;
    this._geradorAleatorio = geradorAleatorio;
    this._movimento = new ControladorMovimentoDungeon(
      this._mapa.largura,
      ExploracaoDungeon.TAMANHO_JOGADOR,
      dificuldade === "DIFICIL" ? 275 : 250,
      {
        altura: this._mapa.altura,
        posicaoInicial: this._mapa.inicio,
        validarPosicao: (posicao, tamanho) => this._mapa.podeOcupar(posicao, tamanho),
      }
    );
    this._nevoa = new NevoaDungeon(this._mapa.largura, this._mapa.altura, 45);
    this._spawns = new GerenciadorSpawnInimigos({
      limitesMapa: {
        largura: this._mapa.largura,
        altura: this._mapa.altura,
        margemParede: ExploracaoDungeon.TAMANHO_JOGADOR,
      },
      limiteMaximoInimigos: dificuldade === "DIFICIL" ? 5 : 4,
      distanciaMinimaDoJogador: 105,
      poolInimigos: FabricaInimigosDungeon.criarPool(
        () => this._progressao.nivel,
        dificuldade
      ),
      geradorAleatorio,
      validarPosicao: (posicao) =>
        this._mapa.podeOcupar(posicao, ExploracaoDungeon.TAMANHO_JOGADOR),
    });
    this._nevoa.revelarAoRedor(this.obterCentroJogador(), 165);
  }

  get mapa(): MapaDungeon {
    return this._mapa;
  }

  get movimento(): ControladorMovimentoDungeon {
    return this._movimento;
  }

  get nevoa(): NevoaDungeon {
    return this._nevoa;
  }

  get inimigosAtivos(): readonly SpawnInimigo[] {
    return this._spawns.inimigosAtivos;
  }

  get bossDerrotado(): boolean {
    return this._bossDerrotado;
  }

  obterCentroJogador(): Coordenada {
    const metade = ExploracaoDungeon.TAMANHO_JOGADOR / 2;
    return new Coordenada(
      this._movimento.posicao.x + metade,
      this._movimento.posicao.y + metade
    );
  }

  /**
   * Calcula o nível dos inimigos da área atual: inicia em Nv. 1 na entrada e escala até Nv. 50 (Normal) ou Nv. 99 (Difícil).
   */
  obterNivelAreaAtual(): number {
    const progresso = this._mapa.calcularProgressoMapa(this.obterCentroJogador());
    const nivelMaximoMapa = this._mapa.dificuldade === "DIFICIL" ? 99 : 50;
    return Math.max(
      1,
      Math.min(nivelMaximoMapa, 1 + Math.round(progresso * (nivelMaximoMapa - 1)))
    );
  }

  private sortearNormalizado(): number {
    const valor = this._geradorAleatorio();
    return Number.isFinite(valor) ? Math.min(0.999999999, Math.max(0, valor)) : 0;
  }

  invalidarRotaAutomatica(): void {
    this._rotaAteChefe = [];
    this._indiceRotaAteChefe = 0;
  }

  /**
   * Calcula a direção automática passo a passo seguindo o caminho válido até a sala do chefe.
   */
  obterDirecaoAutomaticaAteChefe(): { eixoX: number; eixoY: number } {
    if (this._bossAcionado || this._bossDerrotado) {
      return { eixoX: 0, eixoY: 0 };
    }

    const pos = this._movimento.posicao;
    const precisaRecalcular =
      this._rotaAteChefe.length === 0 ||
      this._indiceRotaAteChefe >= this._rotaAteChefe.length ||
      pos.calcularDistancia(this._rotaAteChefe[this._indiceRotaAteChefe]) > 32;

    if (precisaRecalcular) {
      this._rotaAteChefe = this._mapa.calcularCaminhoAteChefe(
        pos,
        ExploracaoDungeon.TAMANHO_JOGADOR
      );
      this._indiceRotaAteChefe = 0;
    }

    while (this._indiceRotaAteChefe < this._rotaAteChefe.length) {
      const atual = this._rotaAteChefe[this._indiceRotaAteChefe];
      const distAtual = pos.calcularDistancia(atual);
      const proximo = this._rotaAteChefe[this._indiceRotaAteChefe + 1];
      if (
        distAtual <= 8 ||
        (proximo !== undefined &&
          distAtual <= 16 &&
          pos.calcularDistancia(proximo) <= distAtual)
      ) {
        this._indiceRotaAteChefe += 1;
      } else {
        break;
      }
    }

    const alvo =
      this._rotaAteChefe[this._indiceRotaAteChefe] ??
      new Coordenada(
        this._mapa.centroAreaFinal.x - ExploracaoDungeon.TAMANHO_JOGADOR / 2,
        this._mapa.centroAreaFinal.y - ExploracaoDungeon.TAMANHO_JOGADOR / 2
      );

    const dx = alvo.x - pos.x;
    const dy = alvo.y - pos.y;
    let eixoX = Math.abs(dx) > 0.5 ? Math.sign(dx) : 0;
    let eixoY = Math.abs(dy) > 0.5 ? Math.sign(dy) : 0;

    const podeMoverEm = (cx: number, cy: number, dist: number): boolean => {
      if (cx === 0 && cy === 0) {
        return false;
      }
      const fator = cx !== 0 && cy !== 0 ? 1 / Math.SQRT2 : 1;
      const candidata = new Coordenada(
        pos.x + cx * fator * dist,
        pos.y + cy * fator * dist
      );
      return this._mapa.podeOcupar(candidata, ExploracaoDungeon.TAMANHO_JOGADOR);
    };

    if (eixoX !== 0 && Math.abs(dx) <= 2 && eixoY !== 0 && podeMoverEm(0, eixoY, 4)) {
      eixoX = 0;
    } else if (eixoY !== 0 && Math.abs(dy) <= 2 && eixoX !== 0 && podeMoverEm(eixoX, 0, 4)) {
      eixoY = 0;
    }

    if (
      !podeMoverEm(eixoX, eixoY, 2) &&
      !podeMoverEm(eixoX, 0, 2) &&
      !podeMoverEm(0, eixoY, 2)
    ) {
      this._rotaAteChefe = this._mapa.calcularCaminhoAteChefe(
        pos,
        ExploracaoDungeon.TAMANHO_JOGADOR
      );
      this._indiceRotaAteChefe = 0;
      const novoAlvo = this._rotaAteChefe[0];
      if (novoAlvo) {
        const ndx = novoAlvo.x - pos.x;
        const ndy = novoAlvo.y - pos.y;
        eixoX = Math.abs(ndx) > 0.5 ? Math.sign(ndx) : 0;
        eixoY = Math.abs(ndy) > 0.5 ? Math.sign(ndy) : 0;
      }
    }

    return { eixoX, eixoY };
  }

  /**
   * Move o jogador pelas áreas válidas do mapa e verifica encontro aleatório surpresa ou chegada ao chefe.
   */
  mover(eixoX: number, eixoY: number, deltaSegundos: number): ResultadoPassoDungeon {
    const posicaoAnterior = this._movimento.posicao;
    const posicaoAtual = this._movimento.mover(eixoX, eixoY, deltaSegundos);
    const distanciaPercorrida = posicaoAnterior.calcularDistancia(posicaoAtual);
    const centro = this.obterCentroJogador();
    this._nevoa.revelarAoRedor(centro, 165);

    if (
      !this._bossAcionado &&
      !this._bossDerrotado &&
      this._mapa.estaNaAreaFinal(centro)
    ) {
      this._bossAcionado = true;
      return {
        distanciaPercorrida,
        novoSpawn: null,
        encontroSurpresa: null,
        bossAcionado: true,
      };
    }

    let encontroSurpresa: Personagem | null = null;
    if (distanciaPercorrida > 0 && !this._bossAcionado && !this._bossDerrotado) {
      this._distanciaAcumulada += distanciaPercorrida;
      this._distanciaDesdeUltimoEncontro += distanciaPercorrida;

      if (
        this._distanciaDesdeUltimoEncontro >=
          ExploracaoDungeon._distanciaMinimaEntreEncontros &&
        this._distanciaAcumulada >= ExploracaoDungeon._passoChecagemEncontro
      ) {
        this._distanciaAcumulada = 0;
        const chance = this._mapa.dificuldade === "DIFICIL" ? 0.56 : 0.44;
        if (this.sortearNormalizado() < chance) {
          this._distanciaDesdeUltimoEncontro = 0;
          encontroSurpresa = FabricaInimigosDungeon.criarInimigoPorNivel(
            this.obterNivelAreaAtual(),
            this._mapa.dificuldade,
            () => this.sortearNormalizado()
          );
        }
      }
    }

    return {
      distanciaPercorrida,
      novoSpawn: null,
      encontroSurpresa,
      bossAcionado: false,
    };
  }

  encontrarInimigoProximo(distanciaMaxima: number = 42): SpawnInimigo | null {
    const centro = this.obterCentroJogador();
    return (
      this._spawns.inimigosAtivos.find((spawn) => {
        const centroSpawn = new Coordenada(
          spawn.posicao.x + ExploracaoDungeon.TAMANHO_JOGADOR / 2,
          spawn.posicao.y + ExploracaoDungeon.TAMANHO_JOGADOR / 2
        );
        return centro.calcularDistancia(centroSpawn) <= distanciaMaxima;
      }) ?? null
    );
  }

  removerInimigo(idSpawn: string): SpawnInimigo | null {
    return this._spawns.removerSpawn(idSpawn);
  }

  marcarBossDerrotado(): void {
    this._bossDerrotado = true;
    this._spawns.limparSpawns();
  }
}
