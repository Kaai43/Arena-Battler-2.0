import {
  EstrategiaDecisao,
  TipoAcaoAutomatica,
} from "../ai/EstrategiaDecisao.js";
import { Personagem } from "../base/Personagem.js";
import { BatalhaInvalidaError, JogadorDerrotadoError } from "../errors/index.js";
import { ModoBatalha } from "./ModoBatalha.js";

export interface RegistroTurnoAutomatico {
  turno: number;
  atacanteNome: string;
  atacanteClasse: string;
  alvoNome: string;
  acaoSorteada: TipoAcaoAutomatica;
  pesoEscolhido: number;
  pesoTotal: number;
  motivo: string;
  valorEfeito: number;
  vidaRestanteAlvo: number;
  batalhaFinalizada: boolean;
}

/**
 * Esqueleto funcional do modo de batalha automático guiado por sorteio ponderado.
 *
 * - **Responsabilidade:** Orquestrar turnos automáticos alternados entre dois combatentes usando `EstrategiaDecisao`.
 * - **Conceito de POO aplicado:** Herança (`extends ModoBatalha`), Composição (`EstrategiaDecisao`) e Polimorfismo (`executarTurno`).
 * - **Comportamento exclusivo:** Registra detalhadamente cada jogada sorteada (peso, motivo e impacto) sem acoplamento com a UI.
 */
export class ModoAutomatico extends ModoBatalha {
  private readonly _combatenteA: Personagem;
  private readonly _combatenteB: Personagem;
  private readonly _estrategia: EstrategiaDecisao;
  private _indiceVez = 0;
  private readonly _historico: RegistroTurnoAutomatico[] = [];

  constructor(
    combatenteA: Personagem,
    combatenteB: Personagem,
    estrategia: EstrategiaDecisao = new EstrategiaDecisao()
  ) {
    super(
      "Modo Automático",
      "Simulação em turnos em que cada combatente decide taticamente por sorteio ponderado."
    );

    if (combatenteA === combatenteB) {
      throw new BatalhaInvalidaError(
        "O Modo Automático exige dois combatentes distintos."
      );
    }
    if (!combatenteA.estaVivo() || !combatenteB.estaVivo()) {
      throw new JogadorDerrotadoError(
        "Ambos os combatentes devem estar vivos para iniciar o Modo Automático."
      );
    }

    this._combatenteA = combatenteA;
    this._combatenteB = combatenteB;
    this._estrategia = estrategia;
  }

  get combatenteA(): Personagem {
    return this._combatenteA;
  }

  get combatenteB(): Personagem {
    return this._combatenteB;
  }

  get historico(): readonly RegistroTurnoAutomatico[] {
    return [...this._historico];
  }

  get vencedor(): Personagem | null {
    if (!this._finalizado) {
      return null;
    }
    if (this._combatenteA.estaVivo() && !this._combatenteB.estaVivo()) {
      return this._combatenteA;
    }
    if (this._combatenteB.estaVivo() && !this._combatenteA.estaVivo()) {
      return this._combatenteB;
    }
    return null;
  }

  /**
   * Executa um turno automático, sorteando a ação via `EstrategiaDecisao` e retornando o registro estruturado.
   */
  executarTurnoAutomatico(): RegistroTurnoAutomatico {
    this.validarModoEmAndamento();

    const atacante =
      this._indiceVez % 2 === 0 ? this._combatenteA : this._combatenteB;
    const oponente =
      atacante === this._combatenteA ? this._combatenteB : this._combatenteA;

    if (!atacante.estaVivo() || !oponente.estaVivo()) {
      throw new JogadorDerrotadoError(
        "Não é possível executar turno automático com combatente derrotado."
      );
    }

    const decisao = this._estrategia.escolherAcao(atacante, oponente);
    const alvoAcao =
      decisao.acao === "ACAO_DEFENSIVA_CURA" ? atacante : oponente;

    const valorEfeito =
      decisao.acao === "ATAQUE_BASICO"
        ? atacante.atacar(alvoAcao)
        : atacante.usarHabilidadeEspecial(alvoAcao);

    this._turnoAtual += 1;
    this._indiceVez += 1;
    if (!this._combatenteA.estaVivo() || !this._combatenteB.estaVivo()) {
      this._finalizado = true;
    }

    const registro: RegistroTurnoAutomatico = {
      turno: this._turnoAtual,
      atacanteNome: atacante.nome,
      atacanteClasse: atacante.classe,
      alvoNome: alvoAcao.nome,
      acaoSorteada: decisao.acao,
      pesoEscolhido: decisao.pesoEscolhido,
      pesoTotal: decisao.pesoTotal,
      motivo: decisao.motivo,
      valorEfeito,
      vidaRestanteAlvo: alvoAcao.vida,
      batalhaFinalizada: this._finalizado,
    };

    this._historico.push(registro);
    return registro;
  }

  /**
   * Delega para `executarTurnoAutomatico()` e devolve um resumo textual do turno ocorrido.
   */
  override executarTurno(): string {
    const registro = this.executarTurnoAutomatico();
    return `Turno ${registro.turno}: ${registro.atacanteNome} (${registro.atacanteClasse}) usou ${registro.acaoSorteada} em ${registro.alvoNome} (efeito: ${registro.valorEfeito}).`;
  }
}
