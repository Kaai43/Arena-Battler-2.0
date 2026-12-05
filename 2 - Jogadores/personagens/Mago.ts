/**
 * Mago: dano elemental em área e gestão de mana.
 *
 * Cada feitiço é uma classe de Habilidade própria. A afinidade é medida pelo
 * uso real de cada elemento ao longo da progressão; o nível do personagem e a
 * distribuição desses usos determinam o desbloqueio das magias avançadas e
 * híbridas. Os limites ficam em CONFIG.mago.afinidade.
 */

import type { ContextoDeHabilidade } from '../nucleo/Tipos';
import type { EfeitoDeStatus } from '../nucleo/EfeitoDeStatus';
import type { ResultadoDeHabilidade } from '../nucleo/Tipos';
import { Habilidade } from '../nucleo/Habilidade';
import { Personagem } from '../nucleo/Personagem';
import { criarMagiasElementais } from './MagoHabilidades';
import { CONFIG, STATUS_BASE } from '../nucleo/Config';
import {
  Atributo,
  ClasseDePersonagem,
  Elemento,
  TagDeCombate,
  TipoDeAlvo,
  TipoDeDano,
  TipoDeEfeito,
} from '../nucleo/Tipos';
import {
  Atordoado,
  Lentidao,
  Molhado,
  Queimadura,
} from '../nucleo/EfeitoDeStatus';
import type { Combatente } from '../nucleo/Tipos';

const NOME_METEORO = 'Meteoro';
const NOME_NEVASCA = 'Nevasca';
const NOME_TEMPESTADE = 'Tempestade de Raios';
const NOME_RESSONANCIA = 'Ressonância Elemental';
const NOME_CATACLISMO = 'Cataclismo Arcano';

const ELEMENTOS: readonly Elemento[] = Object.freeze([
  Elemento.FOGO,
  Elemento.GELO,
  Elemento.RAIO,
]);

const NOMES_DOS_ELEMENTOS: Readonly<Record<Elemento, string>> = Object.freeze({
  [Elemento.FOGO]: 'Fogo',
  [Elemento.GELO]: 'Gelo',
  [Elemento.RAIO]: 'Raio',
});

/** Opções compartilhadas pelos feitiços. */
interface OpcoesFeitico {
  readonly nome: string;
  readonly descricao: string;
  readonly elemento: Elemento;
  readonly tipoDeAlvo: TipoDeAlvo;
  readonly custoDeMana: number;
  readonly cooldown: number;
  readonly multiplicadorDeAtaque: number;
  readonly danoBase: number;
  readonly queimadura?: { readonly potencia: number; readonly duracao: number };
  readonly lentidao?: {
    readonly reducaoDeAgilidade: number;
    readonly duracao: number;
  };
  readonly aplicaMolhado?: boolean;
  readonly chanceDeAtordoarLento?: number;
  readonly bonusContraVulneravel?: number;
  readonly consomeMolhado?: boolean;
  readonly avancado?: boolean;
}

/** Base de todos os feitiços de dano: concentra o fluxo comum das magias. */
class FeiticoDeDano extends Habilidade {
  protected readonly elemento: Elemento;
  private readonly multiplicadorDeAtaque: number;
  private readonly danoBase: number;
  private readonly queimadura?: OpcoesFeitico['queimadura'];
  private readonly lentidao?: OpcoesFeitico['lentidao'];
  private readonly aplicaMolhado: boolean;
  private readonly chanceDeAtordoarLento: number;
  private readonly bonusContraVulneravel: number;
  private readonly consomeMolhado: boolean;
  private readonly avancado: boolean;

  /**
   * Copia as opções do feitiço para os campos internos.
   * Valores opcionais recebem padrões seguros para evitar `undefined` no uso.
   */
  public constructor(opcoes: OpcoesFeitico) {
    super({
      nome: opcoes.nome,
      descricao: opcoes.descricao,
      tipoDeAlvo: opcoes.tipoDeAlvo,
      custoDeManaBase: opcoes.custoDeMana,
      cooldownBase: opcoes.cooldown,
    });
    this.elemento = opcoes.elemento;
    this.multiplicadorDeAtaque = opcoes.multiplicadorDeAtaque;
    this.danoBase = opcoes.danoBase;
    this.queimadura = opcoes.queimadura;
    this.lentidao = opcoes.lentidao;
    this.aplicaMolhado = opcoes.aplicaMolhado ?? false;
    this.chanceDeAtordoarLento = opcoes.chanceDeAtordoarLento ?? 0;
    this.bonusContraVulneravel = opcoes.bonusContraVulneravel ?? 0;
    this.consomeMolhado = opcoes.consomeMolhado ?? false;
    this.avancado = opcoes.avancado ?? false;
  }

  /** Magias avançadas só ficam disponíveis quando o Mago as desbloqueia. */
  public override desbloqueada(usuario: Personagem): boolean {
    if (!this.avancado) return super.desbloqueada(usuario);
    return (
      usuario instanceof Mago &&
      usuario.magiasAvancadasDisponiveis().includes(this.nome)
    );
  }

  /** Toda conjuração bem-sucedida conta para a afinidade do elemento. */
  protected override aoUsarComSucesso(usuario: Personagem): void {
    if (usuario instanceof Mago) {
      usuario.registrarUsoDeElemento(this.elemento);
    }
  }

  /**
   * Executa o feitiço em cada alvo: calcula dano, aplica efeitos e monta um
   * texto único com o total. A ordem dos efeitos segue a declaração do feitiço.
   */
  protected executar(
    usuario: Personagem,
    contexto: ContextoDeHabilidade,
    alvos: readonly Combatente[],
  ): ResultadoDeHabilidade {
    const eficiencia = this.eficiencia(usuario.nivel);
    let danoTotal = 0;
    const efeitosAplicados: EfeitoDeStatus[] = [];
    const alvosAfetados: string[] = [];
    const detalhes: string[] = [];

    for (const alvo of alvos) {
      if (!alvo.estaVivo()) continue;

      const vulneravel = this.ehVulneravel(alvo);
      let dano =
        (usuario.ataqueMagico * this.multiplicadorDeAtaque +
          this.danoBase) *
        eficiencia;

      if (vulneravel && this.bonusContraVulneravel > 0) {
        dano *= 1 + this.bonusContraVulneravel * eficiencia;
      }

      const resultado = this.causarDano(
        usuario,
        alvo,
        contexto,
        dano,
        this.tipoDeDano(),
        { chanceDeCritico: usuario.chanceDeCriticoBase },
      );
      danoTotal += resultado.danoFinal;
      alvosAfetados.push(alvo.nome);

      if (vulneravel && this.bonusContraVulneravel > 0) {
        detalhes.push(`${alvo.nome} sofreu dano elemental extra`);
      }

      if (alvo.estaVivo()) {
        const aplicados = this.aplicarEfeitosEspecificos(
          usuario,
          alvo,
          contexto,
          eficiencia,
        );
        efeitosAplicados.push(...aplicados);
      }

      // Descarga/Tempestade consomem a marca Molhado após o dano extra.
      if (this.consomeMolhado && alvo.temTag(TagDeCombate.MOLHADO)) {
        alvo.removerEfeito(TipoDeEfeito.MOLHADO);
        detalhes.push(`Molhado consumido em ${alvo.nome}`);
      }
    }

    if (alvosAfetados.length === 0) {
      return this.falha(`Nenhum alvo válido para ${this.nome}.`);
    }

    const sufixo =
      detalhes.length > 0 ? ` Efeitos: ${detalhes.join('; ')}.` : '';
    return this.sucesso(
      `${usuario.nome} conjura ${this.nome} causando ${Math.round(
        danoTotal,
      )} de dano em ${alvosAfetados.join(', ')}.${sufixo}`,
      {
        danoCausado: danoTotal,
        efeitos: efeitosAplicados,
        alvosAfetados,
      },
    );
  }

  /**
   * Aplica os efeitos extras do feitiço (queimadura, lentidão, molhado e
   * atordoamento). O atordoamento só é sorteado se o alvo já estava lento ou
   * atordoado, o que torna o controle de grupo uma recompensa por combinar
   * elementos.
   */
  private aplicarEfeitosEspecificos(
    usuario: Personagem,
    alvo: Combatente,
    contexto: ContextoDeHabilidade,
    eficiencia: number,
  ): EfeitoDeStatus[] {
    const aplicados: EfeitoDeStatus[] = [];

    if (this.queimadura !== undefined) {
      const efeito = new Queimadura(
        Math.round(this.queimadura.potencia * eficiencia),
        this.queimadura.duracao,
        usuario,
      );
      if (alvo.aplicarEfeito(efeito)) aplicados.push(efeito);
    }

    const alvoEstavaLento =
      alvo.temTag(TagDeCombate.ATORDOADO) ||
      alvo.temEfeito?.(TipoDeEfeito.LENTIDAO) === true;

    if (this.lentidao !== undefined) {
      const efeito = new Lentidao(
        this.lentidao.reducaoDeAgilidade,
        this.lentidao.duracao,
        usuario,
      );
      if (alvo.aplicarEfeito(efeito)) aplicados.push(efeito);
    }

    if (this.aplicaMolhado) {
      const efeito = new Molhado(2, usuario);
      if (alvo.aplicarEfeito(efeito)) aplicados.push(efeito);
    }

    if (
      this.chanceDeAtordoarLento > 0 &&
      alvoEstavaLento &&
      contexto.proximoAleatorio() < this.chanceDeAtordoarLento * eficiencia
    ) {
      const efeito = new Atordoado(1, usuario);
      if (alvo.aplicarEfeito(efeito)) aplicados.push(efeito);
    }

    return aplicados;
  }

  /** Alvos molhados ou atordoados recebem o bônus elemental. */
  private ehVulneravel(alvo: Combatente): boolean {
    return (
      alvo.temTag(TagDeCombate.MOLHADO) ||
      alvo.temTag(TagDeCombate.ATORDOADO)
    );
  }

  /** Converte o elemento do feitiço no tipo de dano usado pelo combate. */
  private tipoDeDano(): TipoDeDano {
    switch (this.elemento) {
      case Elemento.FOGO:
        return TipoDeDano.FOGO;
      case Elemento.GELO:
        return TipoDeDano.GELO;
      case Elemento.RAIO:
        return TipoDeDano.RAIO;
      default:
        return TipoDeDano.MAGICO;
    }
  }
}

// ---------------------------------------------------------------------------
// Feitiços básicos
// ---------------------------------------------------------------------------

class BolaDeFogo extends FeiticoDeDano {
  public constructor() {
    super({
      nome: 'Bola de Fogo',
      descricao: 'Dano de fogo em área e Queimadura por 3 turnos.',
      elemento: Elemento.FOGO,
      tipoDeAlvo: TipoDeAlvo.INIMIGOS_EM_AREA,
      ...CONFIG.mago.feiticos.bolaDeFogo,
    });
  }
}

class LancaDeGelo extends FeiticoDeDano {
  public constructor() {
    super({
      nome: 'Lança de Gelo',
      descricao: 'Dano de gelo em alvo único e Lentidão.',
      elemento: Elemento.GELO,
      tipoDeAlvo: TipoDeAlvo.INIMIGO,
      ...CONFIG.mago.feiticos.lancaDeGelo,
    });
  }
}

class DescargaEletrica extends FeiticoDeDano {
  public constructor() {
    super({
      nome: 'Descarga Elétrica',
      descricao:
        'Dano de raio em área; causa +50% contra alvos Molhados ou Atordoados e consome Molhado.',
      elemento: Elemento.RAIO,
      tipoDeAlvo: TipoDeAlvo.INIMIGOS_EM_AREA,
      ...CONFIG.mago.feiticos.descargaEletrica,
      consomeMolhado: true,
    });
  }
}

// ---------------------------------------------------------------------------
// Feitiços avançados de foco único
// ---------------------------------------------------------------------------

class Meteoro extends FeiticoDeDano {
  public constructor() {
    super({
      nome: NOME_METEORO,
      descricao: 'Dano massivo de fogo em área e Queimadura forte.',
      elemento: Elemento.FOGO,
      tipoDeAlvo: TipoDeAlvo.INIMIGOS_EM_AREA,
      ...CONFIG.mago.feiticos.meteoro,
      avancado: true,
    });
  }
}

class Nevasca extends FeiticoDeDano {
  public constructor() {
    super({
      nome: NOME_NEVASCA,
      descricao:
        'Dano de gelo contínuo, Lentidão forte, aplica Molhado e pode atordoar alvos já lentos.',
      elemento: Elemento.GELO,
      tipoDeAlvo: TipoDeAlvo.INIMIGOS_EM_AREA,
      ...CONFIG.mago.feiticos.nevasca,
      aplicaMolhado: true,
      avancado: true,
    });
  }
}

class TempestadeDeRaios extends FeiticoDeDano {
  public constructor() {
    super({
      nome: NOME_TEMPESTADE,
      descricao:
        'Múltiplos raios; dano extra pesado contra alvos Molhados ou Atordoados.',
      elemento: Elemento.RAIO,
      tipoDeAlvo: TipoDeAlvo.INIMIGOS_EM_AREA,
      ...CONFIG.mago.feiticos.tempestadeDeRaios,
      consomeMolhado: true,
      avancado: true,
    });
  }
}

// ---------------------------------------------------------------------------
// Feitiços híbridos
// ---------------------------------------------------------------------------

class RessonanciaElemental extends FeiticoDeDano {
  public constructor() {
    super({
      nome: NOME_RESSONANCIA,
      descricao:
        'Dispara fogo, gelo e raio em sequência, combinando Queimadura, Lentidão e dano extra de raio.',
      elemento: Elemento.RAIO,
      tipoDeAlvo: TipoDeAlvo.INIMIGOS_EM_AREA,
      ...CONFIG.mago.feiticos.ressonanciaElemental,
      aplicaMolhado: true,
      avancado: true,
    });
  }
}

class CataclismoArcano extends FeiticoDeDano {
  public constructor() {
    super({
      nome: NOME_CATACLISMO,
      descricao: 'Dano em área massivo com custo altíssimo de mana.',
      elemento: Elemento.FOGO,
      tipoDeAlvo: TipoDeAlvo.INIMIGOS_EM_AREA,
      ...CONFIG.mago.feiticos.cataclismoArcano,
      avancado: true,
    });
  }
}

// ---------------------------------------------------------------------------
// Mago
// ---------------------------------------------------------------------------

/** Mago: dano elemental, controle de grupo e desbloqueio por afinidade. */
export class Mago extends Personagem {
  /**
   * Contagem de conjurações bem-sucedidas por elemento. A afinidade deixou de
   * ser um contador arbitrário: ela é o uso real combinado com o nível.
   */
  private readonly usosPorElemento = new Map<Elemento, number>([
    [Elemento.FOGO, 0],
    [Elemento.GELO, 0],
    [Elemento.RAIO, 0],
  ]);

  public constructor(nome: string, nivelInicial = 1) {
    super(nome, nivelInicial);
  }

  public get classe(): ClasseDePersonagem {
    return ClasseDePersonagem.MAGO;
  }

  public get usaMana(): boolean {
    return true;
  }

  protected definirAtributosBase(): Readonly<Record<Atributo, number>> {
    return STATUS_BASE[ClasseDePersonagem.MAGO];
  }

  protected criarHabilidades(): Habilidade[] {
    const basicas: Habilidade[] = [
      new BolaDeFogo(),
      new LancaDeGelo(),
      new DescargaEletrica(),
      new Meteoro(),
      new Nevasca(),
      new TempestadeDeRaios(),
      new RessonanciaElemental(),
      new CataclismoArcano(),
    ];
    if (!this.incluirMagiasElementais()) {
      return basicas;
    }
    return [
      ...basicas,
      ...criarMagiasElementais({
        focoFogo: (usuario) =>
          usuario instanceof Mago && usuario.focoEmElemento(Elemento.FOGO),
        focoGelo: (usuario) =>
          usuario instanceof Mago && usuario.focoEmElemento(Elemento.GELO),
        focoRaio: (usuario) =>
          usuario instanceof Mago && usuario.focoEmElemento(Elemento.RAIO),
        maestria: (usuario) =>
          usuario instanceof Mago && usuario.temMaestriaElemental,
      }),
    ];
  }

  /**
   * Gancho de herança: Invocador e Necromante sobrescrevem para `false` e não
   * recebem as magias elementais novas.
   */
  protected incluirMagiasElementais(): boolean {
    return true;
  }

  /**
   * Foco em um elemento: usos suficientes e pelo menos o dobro de cada outro.
   * Método puro para ser testável sem combate.
   */
  public focoEmElemento(elemento: Elemento): boolean {
    const config = CONFIG.mago.desbloqueio;
    const usos = this.usosDoElemento(elemento);
    if (usos < config.usosParaFoco) {
      return false;
    }
    return ELEMENTOS.filter((outro) => outro !== elemento).every(
      (outro) =>
        usos >= config.razaoMinimaParaFoco * this.usosDoElemento(outro),
    );
  }

  /** Maestria: usos mínimos em cada um dos três elementos. */
  public get temMaestriaElemental(): boolean {
    const minimo = CONFIG.mago.desbloqueio.usosPorElementoParaMaestria;
    return ELEMENTOS.every(
      (elemento) => this.usosDoElemento(elemento) >= minimo,
    );
  }

  /** Registra uma conjuração bem-sucedida do elemento. */
  public registrarUsoDeElemento(elemento: Elemento): void {
    this.usosPorElemento.set(elemento, this.usosDoElemento(elemento) + 1);
  }

  /** Número de usos registrados para o elemento. */
  public usosDoElemento(elemento: Elemento): number {
    return this.usosPorElemento.get(elemento) ?? 0;
  }

  /** Total de conjurações bem-sucedidas, somando os três elementos. */
  public get totalDeConjuracoes(): number {
    return ELEMENTOS.reduce(
      (total, elemento) => total + this.usosDoElemento(elemento),
      0,
    );
  }

  /**
   * Elemento(s) mais utilizado(s). Em caso de empate, todos os empatados são
   * retornados na ordem canônica Fogo, Gelo, Raio.
   */
  public get elementosMaisUsados(): readonly Elemento[] {
    const maior = Math.max(
      ...ELEMENTOS.map((elemento) => this.usosDoElemento(elemento)),
    );
    if (maior <= 0) {
      return Object.freeze([]);
    }
    return Object.freeze(
      ELEMENTOS.filter(
        (elemento) => this.usosDoElemento(elemento) === maior,
      ),
    );
  }

  /** Fração das conjurações totais feitas com o elemento (0 a 1). */
  public participacaoDoElemento(elemento: Elemento): number {
    const total = this.totalDeConjuracoes;
    return total === 0 ? 0 : this.usosDoElemento(elemento) / total;
  }

  /**
   * Regras de desbloqueio (lentas de propósito):
   *  - magia avançada: nível >= 10, >= 18 usos do elemento e >= 40% de
   *    participação (o elemento precisa estar entre os mais usados);
   *  - híbrida Ressonância: nível >= 20, >= 10 usos de cada elemento e >= 40
   *    conjurações totais;
   *  - Cataclismo: nível >= 30, >= 20 usos de cada elemento e >= 75
   *    conjurações totais.
   */
  public magiasAvancadasDisponiveis(): readonly string[] {
    const config = CONFIG.mago.afinidade;
    const disponiveis: string[] = [];

    if (this.nivel < config.nivelMinimoMagiaAvancada) {
      return Object.freeze(disponiveis);
    }

    const focos: ReadonlyArray<readonly [Elemento, string]> = [
      [Elemento.FOGO, NOME_METEORO],
      [Elemento.GELO, NOME_NEVASCA],
      [Elemento.RAIO, NOME_TEMPESTADE],
    ];
    const maisUsados = this.elementosMaisUsados;
    for (const [elemento, nome] of focos) {
      if (
        maisUsados.includes(elemento) &&
        this.usosDoElemento(elemento) >= config.usosMinimosFoco &&
        this.participacaoDoElemento(elemento) >= config.participacaoMinimaFoco
      ) {
        disponiveis.push(nome);
      }
    }

    const usouTodosOsElementos = ELEMENTOS.every(
      (elemento) =>
        this.usosDoElemento(elemento) >=
        config.usosMinimosPorElementoHibrida,
    );
    if (
      this.nivel >= config.nivelMinimoHibrida &&
      usouTodosOsElementos &&
      this.totalDeConjuracoes >= config.totalMinimoHibrida
    ) {
      disponiveis.push(NOME_RESSONANCIA);
    }

    const dominouTodosOsElementos = ELEMENTOS.every(
      (elemento) =>
        this.usosDoElemento(elemento) >=
        config.usosMinimosPorElementoCataclismo,
    );
    if (
      this.nivel >= config.nivelMinimoCataclismo &&
      dominouTodosOsElementos &&
      this.totalDeConjuracoes >= config.totalMinimoCataclismo
    ) {
      disponiveis.push(NOME_CATACLISMO);
    }

    return Object.freeze(disponiveis);
  }

  /** Texto único com o estado de afinidade, usado na demonstração. */
  public get resumoDeAfinidade(): string {
    const total = this.totalDeConjuracoes;
    const partes = ELEMENTOS.map((elemento) => {
      const usos = this.usosDoElemento(elemento);
      const percentual = total === 0 ? 0 : Math.round((usos / total) * 100);
      return `${NOMES_DOS_ELEMENTOS[elemento]} ${usos} (${percentual}%)`;
    });
    const foco =
      this.elementosMaisUsados
        .map((elemento) => NOMES_DOS_ELEMENTOS[elemento])
        .join(', ') || 'nenhum';
    return `Nível ${this.nivel} | ${partes.join(' | ')} | mais usado(s): ${foco}`;
  }

  /** O Mago recupera uma fração da mana máxima por turno. */
  protected override recuperacaoDeManaPorTurno(): number {
    return CONFIG.mago.regeneracaoDeManaPorTurno;
  }
}
