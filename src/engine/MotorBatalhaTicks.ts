import { Item, Personagem } from '../models/index.js';

export interface EstadoItemTick {
  readonly instanciaId: string;
  readonly item: Item;
  readonly tempoRecarga: number;
  tempoRestante: number;
  disparouNesteTick: boolean;
}

export interface ResultadoTick {
  readonly tempoDecorrido: number;
  readonly encerrada: boolean;
  readonly vencedor: Personagem | null;
  readonly eventos: readonly string[];
  readonly itensJogador: readonly EstadoItemTick[];
  readonly itensInimigo: readonly EstadoItemTick[];
}

/**
 * Motor de batalha automática por Ticks (estilo The Bazaar).
 * A cada tick (`deltaSegundos`), o tempo restante de cada item reduz conforme
 * a Aceleração (Haste) do dono; ao zerar, o item dispara automaticamente e reinicia.
 */
export class MotorBatalhaTicks {
  private readonly _jogador: Personagem;
  private readonly _inimigo: Personagem;
  private readonly _itensJogador: EstadoItemTick[];
  private readonly _itensInimigo: EstadoItemTick[];
  private _tempoDecorrido: number;
  private _tempoAtaqueBasicoJogador: number;
  private _tempoAtaqueBasicoInimigo: number;
  private readonly _tempoLimiteSegundos: number;
  private _encerrada: boolean;

  constructor(
    jogador: Personagem,
    itensJogador: readonly { instanciaId: string; item: Item }[],
    inimigo: Personagem,
    itensInimigo: readonly { instanciaId: string; item: Item }[],
    tempoLimiteSegundos = 45,
  ) {
    this._jogador = jogador;
    this._inimigo = inimigo;
    this._tempoDecorrido = 0;
    this._tempoAtaqueBasicoJogador = 2.5;
    this._tempoAtaqueBasicoInimigo = 2.8;
    this._tempoLimiteSegundos = Math.max(10, tempoLimiteSegundos);
    this._encerrada = false;

    this._itensJogador = itensJogador
      .filter((entrada) => entrada.item.tipo === 'Ativo' || entrada.item.recargaSegundos !== null)
      .map((entrada) => {
        const recarga = Math.max(1.2, entrada.item.recargaSegundos ?? 4.0);
        return {
          instanciaId: entrada.instanciaId,
          item: entrada.item,
          tempoRecarga: recarga,
          tempoRestante: recarga,
          disparouNesteTick: false,
        };
      });

    this._itensInimigo = itensInimigo
      .filter((entrada) => entrada.item.tipo === 'Ativo' || entrada.item.recargaSegundos !== null)
      .map((entrada) => {
        const recarga = Math.max(1.4, entrada.item.recargaSegundos ?? 4.2);
        return {
          instanciaId: entrada.instanciaId,
          item: entrada.item,
          tempoRecarga: recarga,
          tempoRestante: recarga,
          disparouNesteTick: false,
        };
      });
  }

  public get jogador(): Personagem {
    return this._jogador;
  }

  public get inimigo(): Personagem {
    return this._inimigo;
  }

  public get encerrada(): boolean {
    return this._encerrada;
  }

  public get itensJogador(): readonly EstadoItemTick[] {
    return this._itensJogador;
  }

  public get itensInimigo(): readonly EstadoItemTick[] {
    return this._itensInimigo;
  }

  /**
   * Avança a batalha em `deltaSegundos` (ex.: 0.1s), atualizando as recargas
   * dos itens e disparando efeitos sempre que um item zera o temporizador.
   */
  public avancarTick(deltaSegundos = 0.1): ResultadoTick {
    const eventos: string[] = [];

    if (this._encerrada) {
      return this.montarResultado(eventos);
    }

    this._tempoDecorrido = Number((this._tempoDecorrido + deltaSegundos).toFixed(2));

    this.processarLado(
      this._jogador,
      this._inimigo,
      this._itensJogador,
      deltaSegundos,
      eventos,
      true,
    );

    if (this._inimigo.estaVivo()) {
      this.processarLado(
        this._inimigo,
        this._jogador,
        this._itensInimigo,
        deltaSegundos,
        eventos,
        false,
      );
    }

    if (
      !this._jogador.estaVivo() ||
      !this._inimigo.estaVivo() ||
      this._tempoDecorrido >= this._tempoLimiteSegundos
    ) {
      this._encerrada = true;
      const vencedor = this.verificarVencedor();
      eventos.push(
        vencedor
          ? `Fim da batalha! Vencedor: ${vencedor.nome}.`
          : 'Fim da batalha por limite de tempo (empate).',
      );
    }

    return this.montarResultado(eventos);
  }

  /** Retorna o vencedor se apenas um combatente estiver vivo (ou maior vida no fim do tempo). */
  public verificarVencedor(): Personagem | null {
    if (this._jogador.estaVivo() && !this._inimigo.estaVivo()) {
      return this._jogador;
    }
    if (!this._jogador.estaVivo() && this._inimigo.estaVivo()) {
      return this._inimigo;
    }
    if (this._encerrada) {
      if (this._jogador.vida > this._inimigo.vida) return this._jogador;
      if (this._inimigo.vida > this._jogador.vida) return this._inimigo;
    }
    return null;
  }

  private processarLado(
    origem: Personagem,
    alvo: Personagem,
    itens: EstadoItemTick[],
    deltaSegundos: number,
    eventos: string[],
    ehJogador: boolean,
  ): void {
    const fatorHaste = 1 + Math.max(0, origem.aceleracao) / 100;
    const avancoEfetivo = deltaSegundos * fatorHaste;

    // Caso o lado não possua itens ativos, executa ataque básico periódico
    if (itens.length === 0) {
      if (ehJogador) {
        this._tempoAtaqueBasicoJogador -= avancoEfetivo;
        if (this._tempoAtaqueBasicoJogador <= 0 && origem.estaVivo() && alvo.estaVivo()) {
          const dano = origem.atacar(alvo);
          eventos.push(`[${this._tempoDecorrido.toFixed(1)}s] ${origem.nome} atacou (${dano} dano).`);
          this._tempoAtaqueBasicoJogador = 2.5;
        }
      } else {
        this._tempoAtaqueBasicoInimigo -= avancoEfetivo;
        if (this._tempoAtaqueBasicoInimigo <= 0 && origem.estaVivo() && alvo.estaVivo()) {
          const dano = origem.atacar(alvo);
          eventos.push(`[${this._tempoDecorrido.toFixed(1)}s] ${origem.nome} atacou (${dano} dano).`);
          this._tempoAtaqueBasicoInimigo = 2.8;
        }
      }
      return;
    }

    for (const estado of itens) {
      estado.disparouNesteTick = false;
      if (!origem.estaVivo() || !alvo.estaVivo()) continue;

      estado.tempoRestante = Math.max(0, estado.tempoRestante - avancoEfetivo);
      if (estado.tempoRestante <= 0) {
        estado.disparouNesteTick = true;
        estado.tempoRestante = estado.tempoRecarga;
        const msg = this.dispararItem(estado.item, origem, alvo);
        eventos.push(`[${this._tempoDecorrido.toFixed(1)}s] ${msg}`);
      }
    }
  }

  /** Interpreta o efeito do item ao zerar a recarga (dano, escudo, cura ou veneno). */
  private dispararItem(item: Item, origem: Personagem, alvo: Personagem): string {
    const texto = `${item.tags.join(' ')} ${item.efeito}`.toLowerCase();

    if (texto.includes('cura') || texto.includes('restaura')) {
      const valorCura = Math.max(8, item.custoOuro * 3);
      const curado = origem.curar(valorCura);
      return `${origem.nome} ativou ${item.nome} (+${curado} Vida).`;
    }

    if (texto.includes('escudo') && !texto.includes('dano')) {
      const valorEscudo = Math.max(8, item.custoOuro * 3 + origem.defesa);
      origem.adicionarEscudo(valorEscudo);
      return `${origem.nome} ativou ${item.nome} (+${valorEscudo} Escudo).`;
    }

    const ignoraDefesa = texto.includes('veneno');
    const danoBruto = Math.max(
      6,
      Math.floor(origem.calcularDano() * 0.7 + item.custoOuro * 2),
    );
    const danoCausado = alvo.receberDano(danoBruto, ignoraDefesa);
    return `${origem.nome} disparou ${item.nome} em ${alvo.nome} (${danoCausado} dano).`;
  }

  private montarResultado(eventos: string[]): ResultadoTick {
    return {
      tempoDecorrido: this._tempoDecorrido,
      encerrada: this._encerrada,
      vencedor: this.verificarVencedor(),
      eventos,
      itensJogador: this._itensJogador,
      itensInimigo: this._itensInimigo,
    };
  }
}
