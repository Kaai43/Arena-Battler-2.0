import { BatalhaInvalidaError, JogadorDerrotadoError } from '../errors/index.js';
import { Personagem, SnapshotPersonagem } from '../models/index.js';
import { ModoBatalha } from './ModoBatalha.js';
import { SistemaOuro } from './SistemaOuro.js';

const CHAVE_FANTASMAS_STORAGE = 'arena_batalha_fantasmas_v1';

/**
 * Esqueleto do Modo Arena de Fantasmas (PvP Assíncrono).
 */
export class ModoArenaFantasmas extends ModoBatalha {
  private readonly _jogador: Personagem;
  private readonly _fantasmaOponente: Personagem;
  private readonly _sistemaOuro: SistemaOuro;
  private _emAndamento: boolean;

  constructor(
    jogador: Personagem,
    fantasmaOponente: Personagem,
    sistemaOuro = new SistemaOuro(12),
    limiteTurnos = 30,
  ) {
    super(
      'Arena de Fantasmas',
      'Enfrente builds Fantasma salvas localmente ou importadas e ganhe Ouro ao vencer.',
      limiteTurnos,
    );
    this._jogador = jogador;
    this._fantasmaOponente = fantasmaOponente;
    this._sistemaOuro = sistemaOuro;
    this._emAndamento = false;
  }

  public get jogador(): Personagem {
    return this._jogador;
  }

  public get fantasmaOponente(): Personagem {
    return this._fantasmaOponente;
  }

  public override iniciarBatalha(): void {
    if (!this._jogador.estaVivo() || !this._fantasmaOponente.estaVivo()) {
      throw new JogadorDerrotadoError(
        'Jogador e Fantasma precisam estar vivos para iniciar a Arena de Fantasmas.',
      );
    }

    this.reiniciarEstado();
    this._emAndamento = true;
    this.registrarLog(
      `Arena de Fantasmas iniciada: ${this._jogador.nome} vs Fantasma ${this._fantasmaOponente.nome}.`,
    );
  }

  public override executarTurno(): void {
    if (!this._emAndamento) {
      throw new BatalhaInvalidaError('A Arena de Fantasmas ainda não foi iniciada.');
    }
    if (this.turnoAtual >= this.limiteTurnos || this.verificarVencedor() !== null) {
      this.finalizarConfronto();
      return;
    }

    this.avancarTurno();

    const [primeiro, segundo] =
      this._jogador.aceleracao >= this._fantasmaOponente.aceleracao
        ? [this._jogador, this._fantasmaOponente]
        : [this._fantasmaOponente, this._jogador];

    const dano1 = primeiro.atacar(segundo);
    this.registrarLog(`${primeiro.nome} causou ${dano1} de dano em ${segundo.nome}.`);

    if (segundo.estaVivo()) {
      const dano2 = segundo.atacar(primeiro);
      this.registrarLog(`${segundo.nome} causou ${dano2} de dano em ${primeiro.nome}.`);
    }

    if (this.verificarVencedor() !== null || this.turnoAtual >= this.limiteTurnos) {
      this.finalizarConfronto();
    }
  }

  public override verificarVencedor(): Personagem | null {
    if (this._jogador.estaVivo() && !this._fantasmaOponente.estaVivo()) {
      return this._jogador;
    }
    if (!this._jogador.estaVivo() && this._fantasmaOponente.estaVivo()) {
      return this._fantasmaOponente;
    }
    return null;
  }

  private finalizarConfronto(): void {
    const vencedor = this.verificarVencedor();
    if (vencedor?.id === this._jogador.id) {
      const ouroGanho = this._sistemaOuro.concederRecompensaVitoria(this._jogador);
      ModoArenaFantasmas.salvarFantasmaLocal(this._jogador.toSnapshot());
      this.registrarLog(
        `Vitória na Arena de Fantasmas! +${ouroGanho} de Ouro e build salva como Fantasma.`,
      );
    } else if (vencedor) {
      this.registrarLog(`Derrota para o Fantasma ${this._fantasmaOponente.nome}.`);
    } else {
      this.registrarLog('Confronto encerrado por limite de turnos.');
    }
    this._emAndamento = false;
  }

  /** Salva o snapshot de uma build vencedora na lista local de Fantasmas (`localStorage`). */
  public static salvarFantasmaLocal(snapshot: SnapshotPersonagem): void {
    if (typeof localStorage === 'undefined') {
      return;
    }
    const listaAtual = ModoArenaFantasmas.listarFantasmasLocais();
    listaAtual.push(snapshot);
    localStorage.setItem(CHAVE_FANTASMAS_STORAGE, JSON.stringify(listaAtual));
  }

  /** Recupera a lista de Fantasmas salvos localmente no navegador. */
  public static listarFantasmasLocais(): SnapshotPersonagem[] {
    if (typeof localStorage === 'undefined') {
      return [];
    }
    const bruto = localStorage.getItem(CHAVE_FANTASMAS_STORAGE);
    if (!bruto) {
      return [];
    }
    try {
      const dados = JSON.parse(bruto) as SnapshotPersonagem[];
      return Array.isArray(dados) ? dados : [];
    } catch {
      return [];
    }
  }

  /** Codifica um snapshot de personagem em string Base64 para compartilhamento. */
  public static exportarCodigoFantasma(snapshot: SnapshotPersonagem): string {
    const json = JSON.stringify(snapshot);
    return typeof btoa !== 'undefined' ? btoa(unescape(encodeURIComponent(json))) : json;
  }

  /** Decodifica uma string Base64 de Fantasma de volta para `SnapshotPersonagem`. */
  public static importarCodigoFantasma(codigo: string): SnapshotPersonagem {
    const json =
      typeof atob !== 'undefined' ? decodeURIComponent(escape(atob(codigo.trim()))) : codigo.trim();
    return JSON.parse(json) as SnapshotPersonagem;
  }
}
