/**
 * Invocador — subclasse de Mago focada em conjurar familiares arcanos
 * que ampliam o poder de suas magias espirituais e sustentam mana.
 */

import { Habilidade } from '../nucleo/Habilidade';
import type { Personagem } from '../nucleo/Personagem';
import type {
  Combatente,
  ContextoDeHabilidade,
  ResultadoDeHabilidade,
} from '../nucleo/Tipos';
import {
  Atributo,
  ClasseDePersonagem,
  Distancia,
  TipoDeAlvo,
  TipoDeDano,
} from '../nucleo/Tipos';
import { CONFIG, STATUS_BASE } from '../nucleo/Config';
import { Mago } from './Mago';

/** Invoca um familiar que ataca o alvo e conta para o Enxame Espiritual. */
class InvocarFamiliar extends Habilidade {
  /** Lê custo e cooldown da configuração da classe. */
  public constructor() {
    const cfg = CONFIG.invocador.invocarFamiliar;
    super({
      nome: 'Invocar Familiar',
      descricao:
        'Conjura um familiar arcano que ataca o alvo e fortalece futuras invocações.',
      tipoDeAlvo: TipoDeAlvo.INIMIGO,
      custoDeManaBase: cfg.custoDeMana,
      cooldownBase: cfg.cooldown,
    });
  }

  /** Causa dano mágico à distância e registra a invocação no Invocador. */
  protected executar(
    usuario: Personagem,
    contexto: ContextoDeHabilidade,
    alvos: readonly Combatente[],
  ): ResultadoDeHabilidade {
    const alvo = alvos[0];
    if (!alvo || !alvo.estaVivo()) {
      return this.falha('Nenhum alvo válido para o familiar.');
    }

    const cfg = CONFIG.invocador.invocarFamiliar;
    const eficiencia = this.eficiencia(usuario.nivel);
    const dano =
      (usuario.ataqueMagico * cfg.multiplicadorDeAtaque + cfg.danoBase) *
      eficiencia;

    const resultado = this.causarDano(
      usuario,
      alvo,
      contexto,
      dano,
      TipoDeDano.MAGICO,
      { distancia: Distancia.DISTANCIA },
    );

    if (usuario instanceof Invocador) {
      usuario.registrarInvocacao();
    }

    return this.sucesso(
      `${usuario.nome} invocou um familiar contra ${alvo.nome} (${resultado.danoFinal} de dano).`,
      {
        danoCausado: resultado.danoFinal,
        alvosAfetados: [alvo.nome],
      },
    );
  }
}

/** Libera os familiares em área; o dano cresce com a quantidade ativa. */
class EnxameEspiritual extends Habilidade {
  /** Lê custo e cooldown da configuração da classe. */
  public constructor() {
    const cfg = CONFIG.invocador.enxameEspiritual;
    super({
      nome: 'Enxame Espiritual',
      descricao:
        'Libera todos os familiares invocados em área; dano escala com invocações ativas.',
      tipoDeAlvo: TipoDeAlvo.INIMIGOS_EM_AREA,
      custoDeManaBase: cfg.custoDeMana,
      cooldownBase: cfg.cooldown,
    });
  }

  /**
   * Aplica o multiplicador de invocações a cada alvo vivo.
   * Invocações ativas são um recurso acumulado: quanto mais familiares, maior
   * o dano do enxame.
   */
  protected executar(
    usuario: Personagem,
    contexto: ContextoDeHabilidade,
    alvos: readonly Combatente[],
  ): ResultadoDeHabilidade {
    const cfg = CONFIG.invocador.enxameEspiritual;
    const eficiencia = this.eficiencia(usuario.nivel);
    const invocacoes =
      usuario instanceof Invocador ? usuario.invocacoesAtivas : 0;
    const multiplicadorInvocacoes =
      1 + invocacoes * CONFIG.invocador.bonusDeDanoPorInvocacao;

    let danoTotal = 0;
    const alvosAfetados: string[] = [];

    for (const alvo of alvos) {
      if (!alvo.estaVivo()) continue;
      const dano =
        (usuario.ataqueMagico * cfg.multiplicadorDeAtaque + cfg.danoBase) *
        eficiencia *
        multiplicadorInvocacoes;
      const resultado = this.causarDano(
        usuario,
        alvo,
        contexto,
        dano,
        TipoDeDano.MAGICO,
        { distancia: Distancia.DISTANCIA },
      );
      danoTotal += resultado.danoFinal;
      alvosAfetados.push(alvo.nome);
    }

    if (alvosAfetados.length === 0) {
      return this.falha('Nenhum alvo vivo atingido.');
    }

    return this.sucesso(
      `${usuario.nome} lançou Enxame Espiritual (${invocacoes} invocação(ões), ${danoTotal} de dano total).`,
      {
        danoCausado: danoTotal,
        alvosAfetados,
      },
    );
  }
}

/** Invocador: Mago com familiares acumuláveis e magias próprias. */
export class Invocador extends Mago {
  /** Quantidade de familiares ativos, limitada pela configuração. */
  private _invocacoesAtivas = 0;

  public constructor(nome: string, nivelInicial = 1) {
    super(nome, nivelInicial);
  }

  public override get classe(): ClasseDePersonagem {
    return ClasseDePersonagem.INVOCADOR;
  }

  /** Quantidade atual de familiares ativos. */
  public get invocacoesAtivas(): number {
    return this._invocacoesAtivas;
  }

  /** Soma uma invocação, respeitando o limite configurado. */
  public registrarInvocacao(): void {
    this._invocacoesAtivas = Math.min(
      CONFIG.invocador.limiteDeInvocacoes,
      this._invocacoesAtivas + 1,
    );
  }

  protected override definirAtributosBase(): Readonly<Record<Atributo, number>> {
    return STATUS_BASE[ClasseDePersonagem.INVOCADOR];
  }

  protected override criarHabilidades(): Habilidade[] {
    return [
      ...super.criarHabilidades(),
      new InvocarFamiliar(),
      new EnxameEspiritual(),
    ];
  }

  /** Não herda as magias elementais novas do Mago. */
  protected override incluirMagiasElementais(): boolean {
    return false;
  }

  protected override recuperacaoDeManaPorTurno(): number {
    return CONFIG.invocador.regeneracaoDeManaPorTurno;
  }
}
