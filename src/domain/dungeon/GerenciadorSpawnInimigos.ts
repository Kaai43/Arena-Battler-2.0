import { Personagem } from "../base/Personagem.js";
import { BatalhaInvalidaError } from "../errors/index.js";
import { Coordenada } from "./Coordenada.js";

export interface LimitesMapa {
  largura: number;
  altura: number;
  margemParede?: number;
}

export type FabricaInimigo = (indiceSpawn: number) => Personagem;

export interface SpawnInimigo {
  idSpawn: string;
  inimigo: Personagem;
  posicao: Coordenada;
}

export interface ConfiguracaoSpawnInimigos {
  limitesMapa: LimitesMapa;
  limiteMaximoInimigos: number;
  poolInimigos: FabricaInimigo[];
  distanciaMinimaDoJogador: number;
  geradorAleatorio?: () => number;
  validarPosicao?: (posicao: Coordenada) => boolean;
}

/**
 * Gerenciador de posicionamento e geração de inimigos dentro da sala da Dungeon.
 *
 * - **Responsabilidade:** Calcular posições válidas respeitando paredes e distância do jogador, sortear inimigos do pool e controlar o limite ativo.
 * - **Conceito de POO aplicado:** Encapsulamento (`_limitesMapa`, `_poolInimigos`, `_inimigosAtivos`) e Injeção de Dependência (`_geradorAleatorio`).
 * - **Comportamento exclusivo:** Garante que nenhum spawn ocorra colado ao jogador ou além dos limites da sala.
 */
export class GerenciadorSpawnInimigos {
  private readonly _limitesMapa: {
    largura: number;
    altura: number;
    margemParede: number;
  };
  private readonly _limiteMaximoInimigos: number;
  private readonly _poolInimigos: FabricaInimigo[];
  private readonly _inimigosAtivos: SpawnInimigo[] = [];
  private readonly _distanciaMinimaDoJogador: number;
  private readonly _geradorAleatorio: () => number;
  private readonly _validarPosicao?: (posicao: Coordenada) => boolean;
  private _contadorSpawn = 0;

  constructor(config: ConfiguracaoSpawnInimigos) {
    const margem = config.limitesMapa.margemParede ?? 0;
    if (
      !Number.isFinite(config.limitesMapa.largura) ||
      !Number.isFinite(config.limitesMapa.altura) ||
      !Number.isFinite(margem) ||
      margem < 0 ||
      config.limitesMapa.largura <= margem * 2 ||
      config.limitesMapa.altura <= margem * 2
    ) {
      throw new BatalhaInvalidaError("Os limites do mapa da Dungeon são inválidos.");
    }
    if (
      !Number.isFinite(config.limiteMaximoInimigos) ||
      config.limiteMaximoInimigos < 0
    ) {
      throw new BatalhaInvalidaError("O limite máximo de inimigos na Dungeon não pode ser negativo.");
    }
    if (!Array.isArray(config.poolInimigos) || config.poolInimigos.length === 0) {
      throw new BatalhaInvalidaError("O pool de inimigos da Dungeon deve conter ao menos um gerador.");
    }
    if (
      !Number.isFinite(config.distanciaMinimaDoJogador) ||
      config.distanciaMinimaDoJogador < 0
    ) {
      throw new BatalhaInvalidaError("A distância mínima do jogador não pode ser negativa.");
    }

    this._limitesMapa = {
      largura: config.limitesMapa.largura,
      altura: config.limitesMapa.altura,
      margemParede: margem,
    };
    this._limiteMaximoInimigos = Math.floor(config.limiteMaximoInimigos);
    this._poolInimigos = [...config.poolInimigos];
    this._distanciaMinimaDoJogador = config.distanciaMinimaDoJogador;
    this._geradorAleatorio = config.geradorAleatorio ?? Math.random;
    this._validarPosicao = config.validarPosicao;
  }

  get limiteMaximoInimigos(): number {
    return this._limiteMaximoInimigos;
  }

  get distanciaMinimaDoJogador(): number {
    return this._distanciaMinimaDoJogador;
  }

  get inimigosAtivos(): readonly SpawnInimigo[] {
    return [...this._inimigosAtivos];
  }

  private sortearNormalizado(): number {
    const bruto = this._geradorAleatorio();
    if (!Number.isFinite(bruto)) {
      return 0;
    }
    return Math.min(0.999999999, Math.max(0, bruto));
  }

  /**
   * Calcula uma coordenada válida dentro da sala respeitando a margem e a distância mínima do jogador.
   */
  gerarPosicaoValida(
    posicaoJogador: Coordenada,
    distanciaMaximaDoJogador: number = Number.POSITIVE_INFINITY
  ): Coordenada {
    if (
      Number.isNaN(distanciaMaximaDoJogador) ||
      distanciaMaximaDoJogador < this._distanciaMinimaDoJogador
    ) {
      throw new BatalhaInvalidaError("A distância máxima de spawn é inválida.");
    }

    const minX = this._limitesMapa.margemParede;
    const maxX = this._limitesMapa.largura - this._limitesMapa.margemParede;
    const minY = this._limitesMapa.margemParede;
    const maxY = this._limitesMapa.altura - this._limitesMapa.margemParede;
    const posicaoAceita = (candidata: Coordenada): boolean => {
      const distancia = candidata.calcularDistancia(posicaoJogador);
      return (
        candidata.x >= minX &&
        candidata.x <= maxX &&
        candidata.y >= minY &&
        candidata.y <= maxY &&
        distancia >= this._distanciaMinimaDoJogador &&
        distancia <= distanciaMaximaDoJogador &&
        (this._validarPosicao?.(candidata) ?? true)
      );
    };

    for (let tentativa = 0; tentativa < 96; tentativa += 1) {
      const angulo = this.sortearNormalizado() * Math.PI * 2;
      const distanciaMinima = this._distanciaMinimaDoJogador;
      const distanciaMaxima = Number.isFinite(distanciaMaximaDoJogador)
        ? distanciaMaximaDoJogador
        : Math.hypot(maxX - minX, maxY - minY);
      const distancia =
        distanciaMinima +
        this.sortearNormalizado() * Math.max(0, distanciaMaxima - distanciaMinima);
      const candidata = new Coordenada(
        posicaoJogador.x + Math.cos(angulo) * distancia,
        posicaoJogador.y + Math.sin(angulo) * distancia
      );
      if (posicaoAceita(candidata)) {
        return candidata;
      }
    }

    const distanciaFallback = Number.isFinite(distanciaMaximaDoJogador)
      ? (this._distanciaMinimaDoJogador + distanciaMaximaDoJogador) / 2
      : this._distanciaMinimaDoJogador;
    for (let indice = 0; indice < 16; indice += 1) {
      const angulo = (Math.PI * 2 * indice) / 16;
      const candidata = new Coordenada(
        posicaoJogador.x + Math.cos(angulo) * distanciaFallback,
        posicaoJogador.y + Math.sin(angulo) * distanciaFallback
      );
      if (posicaoAceita(candidata)) {
        return candidata;
      }
    }

    throw new BatalhaInvalidaError(
      "Não foi possível encontrar uma posição navegável para o spawn do inimigo."
    );
  }

  /**
   * Sorteia e instancia um inimigo válido a partir do pool configurado para a Dungeon.
   */
  sortearInimigoDoPool(): Personagem {
    const indice = Math.floor(this.sortearNormalizado() * this._poolInimigos.length);
    this._contadorSpawn += 1;
    return this._poolInimigos[indice](this._contadorSpawn);
  }

  /**
   * Tenta registrar um novo spawn caso ainda não tenha atingido o limite máximo ativo.
   */
  tentarSpawnar(
    posicaoJogador: Coordenada,
    distanciaMaximaDoJogador: number = Number.POSITIVE_INFINITY
  ): SpawnInimigo | null {
    if (this._inimigosAtivos.length >= this._limiteMaximoInimigos) {
      return null;
    }

    const posicao = this.gerarPosicaoValida(
      posicaoJogador,
      distanciaMaximaDoJogador
    );
    const inimigo = this.sortearInimigoDoPool();
    const spawn: SpawnInimigo = {
      idSpawn: `spawn-${this._contadorSpawn}`,
      inimigo,
      posicao,
    };

    this._inimigosAtivos.push(spawn);
    return spawn;
  }

  removerSpawn(idSpawn: string): SpawnInimigo | null {
    const indice = this._inimigosAtivos.findIndex((spawn) => spawn.idSpawn === idSpawn);
    if (indice < 0) {
      return null;
    }
    const [removido] = this._inimigosAtivos.splice(indice, 1);
    return removido;
  }

  /** Remove todos os inimigos ativos registrados na sala atual. */
  limparSpawns(): void {
    this._inimigosAtivos.length = 0;
  }
}
