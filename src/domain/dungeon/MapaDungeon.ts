import { BatalhaInvalidaError } from "../errors/index.js";
import { Coordenada } from "./Coordenada.js";
import {
  COLUNAS_GRADE_MAPA,
  GRADE_MAPA_DIFICIL,
  GRADE_MAPA_NORMAL,
  LINHAS_GRADE_MAPA,
} from "./DadosColisaoMapas.js";

export type DificuldadeDungeon = "NORMAL" | "DIFICIL";

export interface AreaMapa {
  x: number;
  y: number;
  largura: number;
  altura: number;
}

interface ConfiguracaoMapa {
  dificuldade: DificuldadeDungeon;
  nome: string;
  caminhoImagem: string;
  largura: number;
  altura: number;
  inicio: Coordenada;
  centroAreaFinal: Coordenada;
  raioAreaFinal: number;
  gradeCaminhavel: readonly string[];
}

const CONFIGURACOES: Record<DificuldadeDungeon, ConfiguracaoMapa> = {
  NORMAL: {
    dificuldade: "NORMAL",
    nome: "Dungeon das Ruínas",
    caminhoImagem: "./dungeon%20-%20mapa%20menor.jpeg",
    largura: 2000,
    altura: 1125,
    inicio: new Coordenada(595, 1052),
    centroAreaFinal: new Coordenada(1200, 205),
    raioAreaFinal: 112,
    gradeCaminhavel: GRADE_MAPA_NORMAL,
  },
  DIFICIL: {
    dificuldade: "DIFICIL",
    nome: "Dungeon do Crepúsculo",
    caminhoImagem: "./dungeon%20-%20mapa%20maior.jpeg",
    largura: 2000,
    altura: 1125,
    inicio: new Coordenada(975, 1046),
    centroAreaFinal: new Coordenada(1000, 142),
    raioAreaFinal: 105,
    gradeCaminhavel: GRADE_MAPA_DIFICIL,
  },
};

/**
 * Mapa imutável com grade exata de piso navegável e gatilho da sala do chefe.
 *
 * - **Responsabilidade:** Bloquear paredes/vazio externo e identificar a chegada à sala do chefe.
 * - **Conceito de POO aplicado:** Encapsulamento (`_gradeCaminhavel`, `_inicio`, `_centroAreaFinal`).
 * - **Comportamento exclusivo:** Valida todos os cantos e bordas do jogador sobre a máscara real da imagem do mapa.
 */
export class MapaDungeon {
  private readonly _dificuldade: DificuldadeDungeon;
  private readonly _nome: string;
  private readonly _caminhoImagem: string;
  private readonly _largura: number;
  private readonly _altura: number;
  private readonly _inicio: Coordenada;
  private readonly _centroAreaFinal: Coordenada;
  private readonly _raioAreaFinal: number;
  private readonly _gradeCaminhavel: readonly string[];

  constructor(dificuldade: DificuldadeDungeon) {
    const configuracao = CONFIGURACOES[dificuldade];
    if (!configuracao) {
      throw new BatalhaInvalidaError("Dificuldade de Dungeon desconhecida.");
    }

    this._dificuldade = configuracao.dificuldade;
    this._nome = configuracao.nome;
    this._caminhoImagem = configuracao.caminhoImagem;
    this._largura = configuracao.largura;
    this._altura = configuracao.altura;
    this._inicio = configuracao.inicio;
    this._centroAreaFinal = configuracao.centroAreaFinal;
    this._raioAreaFinal = configuracao.raioAreaFinal;
    this._gradeCaminhavel = configuracao.gradeCaminhavel;
  }

  get dificuldade(): DificuldadeDungeon {
    return this._dificuldade;
  }

  get nome(): string {
    return this._nome;
  }

  get caminhoImagem(): string {
    return this._caminhoImagem;
  }

  get largura(): number {
    return this._largura;
  }

  get altura(): number {
    return this._altura;
  }

  get inicio(): Coordenada {
    return this._inicio;
  }

  get centroAreaFinal(): Coordenada {
    return this._centroAreaFinal;
  }

  get areasCaminhaveis(): readonly AreaMapa[] {
    const larguraCelula = this._largura / COLUNAS_GRADE_MAPA;
    const alturaCelula = this._altura / LINHAS_GRADE_MAPA;
    const areas: AreaMapa[] = [];

    for (let linha = 0; linha < LINHAS_GRADE_MAPA; linha += 1) {
      const linhaGrade = this._gradeCaminhavel[linha] ?? "";
      let inicioColuna = -1;
      for (let coluna = 0; coluna <= COLUNAS_GRADE_MAPA; coluna += 1) {
        const caminhavel = coluna < COLUNAS_GRADE_MAPA && linhaGrade[coluna] === "1";
        if (caminhavel && inicioColuna === -1) {
          inicioColuna = coluna;
        } else if (!caminhavel && inicioColuna !== -1) {
          areas.push({
            x: inicioColuna * larguraCelula,
            y: linha * alturaCelula,
            largura: (coluna - inicioColuna) * larguraCelula,
            altura: alturaCelula,
          });
          inicioColuna = -1;
        }
      }
    }

    return areas;
  }

  private pontoCaminhavel(ponto: Coordenada): boolean {
    if (
      ponto.x < 0 ||
      ponto.y < 0 ||
      ponto.x >= this._largura ||
      ponto.y >= this._altura
    ) {
      return false;
    }

    const coluna = Math.min(
      COLUNAS_GRADE_MAPA - 1,
      Math.max(0, Math.floor((ponto.x / this._largura) * COLUNAS_GRADE_MAPA))
    );
    const linha = Math.min(
      LINHAS_GRADE_MAPA - 1,
      Math.max(0, Math.floor((ponto.y / this._altura) * LINHAS_GRADE_MAPA))
    );

    const linhaGrade = this._gradeCaminhavel[linha];
    return Boolean(linhaGrade && linhaGrade[coluna] === "1");
  }

  /**
   * Valida a área interna do jogador contra as paredes reais e áreas pretas bloqueadas da imagem.
   */
  podeOcupar(posicao: Coordenada, tamanhoJogador: number): boolean {
    if (!Number.isFinite(tamanhoJogador) || tamanhoJogador <= 0) {
      return false;
    }

    const margem = Math.min(5, tamanhoJogador * 0.22);
    const x0 = posicao.x + margem;
    const y0 = posicao.y + margem;
    const x1 = posicao.x + tamanhoJogador - margem;
    const y1 = posicao.y + tamanhoJogador - margem;
    const xm = posicao.x + tamanhoJogador / 2;
    const ym = posicao.y + tamanhoJogador / 2;

    const pontos = [
      new Coordenada(x0, y0),
      new Coordenada(x1, y0),
      new Coordenada(x0, y1),
      new Coordenada(x1, y1),
      new Coordenada(xm, y0),
      new Coordenada(xm, y1),
      new Coordenada(x0, ym),
      new Coordenada(x1, ym),
      new Coordenada(xm, ym),
    ];

    return pontos.every((ponto) => this.pontoCaminhavel(ponto));
  }

  /**
   * Calcula o progresso espacial (0 a 1) do jogador desde o início até a sala final do chefe.
   */
  calcularProgressoMapa(posicao: Coordenada): number {
    const distanciaTotal = Math.max(
      1,
      this._inicio.calcularDistancia(this._centroAreaFinal)
    );
    const distanciaRestante = posicao.calcularDistancia(this._centroAreaFinal);
    const progresso = 1 - distanciaRestante / distanciaTotal;
    return Math.min(1, Math.max(0, progresso));
  }

  /**
   * Verifica se o centro do jogador alcançou a sala final do Anjo Boss.
   */
  estaNaAreaFinal(posicaoCentro: Coordenada): boolean {
    return posicaoCentro.calcularDistancia(this._centroAreaFinal) <= this._raioAreaFinal;
  }

  /**
   * Calcula a menor rota caminhável da posição atual até a sala do chefe usando busca em largura.
   */
  calcularCaminhoAteChefe(origem: Coordenada, tamanhoJogador: number): Coordenada[] {
    if (!Number.isFinite(tamanhoJogador) || tamanhoJogador <= 0) {
      throw new BatalhaInvalidaError("O tamanho do jogador para cálculo de rota é inválido.");
    }
    if (!this.podeOcupar(origem, tamanhoJogador)) {
      return [];
    }

    const passo = 10;
    const chave = (x: number, y: number): string =>
      `${Math.round(x / passo)},${Math.round(y / passo)}`;
    const chaveOrigem = chave(origem.x, origem.y);

    const fila: Array<{ x: number; y: number }> = [{ x: origem.x, y: origem.y }];
    const visitados = new Set<string>([chaveOrigem]);
    const pais = new Map<string, { x: number; y: number; px: number; py: number }>();
    let destino: { x: number; y: number } | null = null;
    let cabeca = 0;

    while (cabeca < fila.length) {
      const atual = fila[cabeca];
      cabeca += 1;

      const centro = new Coordenada(
        atual.x + tamanhoJogador / 2,
        atual.y + tamanhoJogador / 2
      );
      if (this.estaNaAreaFinal(centro)) {
        destino = atual;
        break;
      }

      for (const [dx, dy] of [
        [passo, 0],
        [-passo, 0],
        [0, passo],
        [0, -passo],
      ]) {
        const nx = atual.x + dx;
        const ny = atual.y + dy;
        const k = chave(nx, ny);
        if (visitados.has(k)) {
          continue;
        }
        if (!this.podeOcupar(new Coordenada(nx, ny), tamanhoJogador)) {
          continue;
        }
        visitados.add(k);
        pais.set(k, { x: nx, y: ny, px: atual.x, py: atual.y });
        fila.push({ x: nx, y: ny });
      }
    }

    if (!destino) {
      return [];
    }

    const caminho: Coordenada[] = [];
    let cursor = destino;
    while (chave(cursor.x, cursor.y) !== chaveOrigem) {
      caminho.push(new Coordenada(cursor.x, cursor.y));
      const info = pais.get(chave(cursor.x, cursor.y));
      if (!info) {
        break;
      }
      cursor = { x: info.px, y: info.py };
    }
    caminho.reverse();
    return caminho;
  }
}
