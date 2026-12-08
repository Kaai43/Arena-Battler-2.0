import { BatalhaInvalidaError } from "../errors/index.js";
import { Coordenada } from "./Coordenada.js";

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
  areasCaminhaveis: AreaMapa[];
}

const AREAS_MAPA_NORMAL: AreaMapa[] = [
  { x: 548, y: 1035, largura: 142, altura: 90 },
  { x: 414, y: 805, largura: 402, altura: 268 },
  { x: 548, y: 875, largura: 665, altura: 122 },
  { x: 1180, y: 794, largura: 340, altura: 272 },
  { x: 1490, y: 872, largura: 190, altura: 120 },
  { x: 1570, y: 603, largura: 116, altura: 390 },
  { x: 1110, y: 604, largura: 575, altura: 132 },
  { x: 780, y: 510, largura: 370, altura: 272 },
  { x: 580, y: 604, largura: 230, altura: 132 },
  { x: 580, y: 520, largura: 112, altura: 210 },
  { x: 312, y: 220, largura: 376, altura: 366 },
  { x: 480, y: 145, largura: 278, altura: 275 },
  { x: 724, y: 220, largura: 228, altura: 270 },
  { x: 850, y: 330, largura: 405, altura: 158 },
  { x: 980, y: 42, largura: 438, altura: 326 },
];

const AREAS_MAPA_DIFICIL: AreaMapa[] = [
  { x: 948, y: 1035, largura: 110, altura: 90 },
  { x: 848, y: 874, largura: 302, altura: 208 },
  { x: 950, y: 590, largura: 150, altura: 350 },
  { x: 780, y: 590, largura: 540, altura: 260 },
  { x: 1075, y: 690, largura: 250, altura: 176 },
  { x: 1300, y: 790, largura: 340, altura: 200 },
  { x: 1570, y: 440, largura: 115, altura: 490 },
  { x: 1650, y: 650, largura: 230, altura: 410 },
  { x: 1300, y: 430, largura: 390, altura: 190 },
  { x: 1190, y: 260, largura: 330, altura: 360 },
  { x: 1480, y: 280, largura: 210, altura: 310 },
  { x: 1030, y: 230, largura: 220, altura: 140 },
  { x: 850, y: 225, largura: 300, altura: 420 },
  { x: 850, y: 28, largura: 300, altura: 245 },
  { x: 742, y: 280, largura: 150, altura: 180 },
  { x: 690, y: 170, largura: 130, altura: 380 },
  { x: 430, y: 128, largura: 340, altura: 160 },
  { x: 430, y: 350, largura: 390, altura: 200 },
  { x: 210, y: 338, largura: 280, altura: 320 },
  { x: 250, y: 490, largura: 320, altura: 370 },
  { x: 382, y: 560, largura: 170, altura: 390 },
  { x: 82, y: 694, largura: 250, altura: 140 },
  { x: 180, y: 800, largura: 200, altura: 260 },
  { x: 360, y: 714, largura: 390, altura: 330 },
  { x: 540, y: 710, largura: 215, altura: 190 },
  { x: 650, y: 880, largura: 260, altura: 160 },
  { x: 1120, y: 875, largura: 470, altura: 190 },
];

const CONFIGURACOES: Record<DificuldadeDungeon, ConfiguracaoMapa> = {
  NORMAL: {
    dificuldade: "NORMAL",
    nome: "Dungeon das Ruínas",
    caminhoImagem: "./dungeon%20-%20mapa%20menor.jpeg",
    largura: 2000,
    altura: 1125,
    inicio: new Coordenada(602, 1060),
    centroAreaFinal: new Coordenada(1200, 205),
    raioAreaFinal: 112,
    areasCaminhaveis: AREAS_MAPA_NORMAL,
  },
  DIFICIL: {
    dificuldade: "DIFICIL",
    nome: "Dungeon do Crepúsculo",
    caminhoImagem: "./dungeon%20-%20mapa%20maior.jpeg",
    largura: 2000,
    altura: 1125,
    inicio: new Coordenada(984, 1060),
    centroAreaFinal: new Coordenada(1000, 142),
    raioAreaFinal: 105,
    areasCaminhaveis: AREAS_MAPA_DIFICIL,
  },
};

/**
 * Mapa imutável com áreas navegáveis e gatilho da sala do chefe.
 * Não conhece Canvas ou DOM; a interface apenas consome suas coordenadas.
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
  private readonly _areasCaminhaveis: AreaMapa[];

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
    this._areasCaminhaveis = configuracao.areasCaminhaveis.map((area) => ({ ...area }));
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
    return this._areasCaminhaveis.map((area) => ({ ...area }));
  }

  private contemPonto(area: AreaMapa, ponto: Coordenada): boolean {
    return (
      ponto.x >= area.x &&
      ponto.x <= area.x + area.largura &&
      ponto.y >= area.y &&
      ponto.y <= area.y + area.altura
    );
  }

  /** Valida os quatro cantos do quadrado para impedir travessia das paredes. */
  podeOcupar(posicao: Coordenada, tamanhoJogador: number): boolean {
    if (!Number.isFinite(tamanhoJogador) || tamanhoJogador <= 0) {
      return false;
    }

    const cantos = [
      posicao,
      new Coordenada(posicao.x + tamanhoJogador, posicao.y),
      new Coordenada(posicao.x, posicao.y + tamanhoJogador),
      new Coordenada(posicao.x + tamanhoJogador, posicao.y + tamanhoJogador),
    ];

    return cantos.every((canto) =>
      this._areasCaminhaveis.some((area) => this.contemPonto(area, canto))
    );
  }

  estaNaAreaFinal(posicaoCentro: Coordenada): boolean {
    return posicaoCentro.calcularDistancia(this._centroAreaFinal) <= this._raioAreaFinal;
  }
}
