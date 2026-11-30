/**
 * Mago: dano elemental em área e gestão de mana.
 *
 * Cada feitiço é uma classe de Habilidade própria. O Mago acumula afinidade
 * por elemento ao conjurar; a afinidade, combinada com o nível, desbloqueia as
 * magias avançadas de foco único e as magias híbridas.
 */

import type { ContextoDeCombate } from '../nucleo/ContextoDeCombate';
import type { EfeitoDeStatus } from '../nucleo/EfeitoDeStatus';
import type { ResultadoDeHabilidade } from '../nucleo/Tipos';
import { Habilidade } from '../nucleo/Habilidade';
import { Personagem } from '../nucleo/Personagem';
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

/** Base de todos os feitiços de dano. */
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

  protected override aoUsarComSucesso(usuario: Personagem): void {
    if (usuario instanceof Mago) {
      usuario.registrarAfinidade(
        this.elemento,
        this.avancado
          ? CONFIG.mago.afinidadePorFeiticoAvancado
          : CONFIG.mago.afinidadePorFeiticoBasico,
      );
    }
  }

  protected executar(
    usuario: Personagem,
    contexto: ContextoDeCombate,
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

  private aplicarEfeitosEspecificos(
    usuario: Personagem,
    alvo: Combatente,
    contexto: ContextoDeCombate,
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
      contexto.rng.proximo() < this.chanceDeAtordoarLento * eficiencia
    ) {
      const efeito = new Atordoado(1, usuario);
      if (alvo.aplicarEfeito(efeito)) aplicados.push(efeito);
    }

    return aplicados;
  }

  private ehVulneravel(alvo: Combatente): boolean {
    return (
      alvo.temTag(TagDeCombate.MOLHADO) ||
      alvo.temTag(TagDeCombate.ATORDOADO)
    );
  }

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

export class Mago extends Personagem {
  private readonly afinidades = new Map<Elemento, number>();

  public constructor(nome: string, nivelInicial = 1) {
    super(nome, nivelInicial);
    this.afinidades.set(Elemento.FOGO, 0);
    this.afinidades.set(Elemento.GELO, 0);
    this.afinidades.set(Elemento.RAIO, 0);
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
    return [
      new BolaDeFogo(),
      new LancaDeGelo(),
      new DescargaEletrica(),
      new Meteoro(),
      new Nevasca(),
      new TempestadeDeRaios(),
      new RessonanciaElemental(),
      new CataclismoArcano(),
    ];
  }

  public registrarAfinidade(elemento: Elemento, pontos: number): void {
    if (!Number.isFinite(pontos) || pontos <= 0) {
      throw new Error('A afinidade recebida deve ser um valor positivo.');
    }
    const atual = this.afinidades.get(elemento) ?? 0;
    this.afinidades.set(elemento, atual + Math.floor(pontos));
  }

  public afinidadeDe(elemento: Elemento): number {
    return this.afinidades.get(elemento) ?? 0;
  }

  public get afinidadesPorElemento(): Readonly<Record<Elemento, number>> {
    return Object.freeze({
      [Elemento.FOGO]: this.afinidadeDe(Elemento.FOGO),
      [Elemento.GELO]: this.afinidadeDe(Elemento.GELO),
      [Elemento.RAIO]: this.afinidadeDe(Elemento.RAIO),
    });
  }

  /**
   * Regra de desbloqueio testável:
   *  - foco em um elemento (>= 15) e nível 5 desbloqueia a magia avançada dele;
   *  - 8 pontos em cada elemento desbloqueia as híbridas;
   *  - Cataclismo exige 15 em cada e nível 12.
   */
  public magiasAvancadasDisponiveis(): readonly string[] {
    const disponiveis: string[] = [];
    if (this.nivel < CONFIG.mago.nivelMinimoMagiaAvancada) {
      return Object.freeze(disponiveis);
    }

    const focos: ReadonlyArray<readonly [Elemento, string]> = [
      [Elemento.FOGO, NOME_METEORO],
      [Elemento.GELO, NOME_NEVASCA],
      [Elemento.RAIO, NOME_TEMPESTADE],
    ];
    for (const [elemento, nome] of focos) {
      if (this.afinidadeDe(elemento) >= CONFIG.mago.limiarDeFoco) {
        disponiveis.push(nome);
      }
    }

    const todosComLimiarHibrido = focos.every(
      ([elemento]) => this.afinidadeDe(elemento) >= CONFIG.mago.limiarHibrido,
    );
    if (todosComLimiarHibrido) {
      disponiveis.push(NOME_RESSONANCIA);
    }

    const todosComFoco =
      focos.every(
        ([elemento]) => this.afinidadeDe(elemento) >= CONFIG.mago.limiarDeFoco,
      ) &&
      this.nivel >= CONFIG.mago.nivelMinimoCataclismo;
    if (todosComFoco) {
      disponiveis.push(NOME_CATACLISMO);
    }

    return Object.freeze(disponiveis);
  }

  public get resumoDeAfinidade(): string {
    const afinidades = this.afinidadesPorElemento;
    return `Fogo ${afinidades[Elemento.FOGO]}, Gelo ${afinidades[Elemento.GELO]}, Raio ${afinidades[Elemento.RAIO]}`;
  }

  protected override recuperacaoDeManaPorTurno(): number {
    return CONFIG.mago.regeneracaoDeManaPorTurno;
  }

  /** Ao subir de nível, o elemento mais usado ganha afinidade extra. */
  protected override aoSubirDeNivel(): void {
    let elementoMaisUsado = Elemento.FOGO;
    let maior = -1;
    for (const elemento of [Elemento.FOGO, Elemento.GELO, Elemento.RAIO]) {
      const valor = this.afinidadeDe(elemento);
      if (valor > maior) {
        maior = valor;
        elementoMaisUsado = elemento;
      }
    }
    this.registrarAfinidade(
      elementoMaisUsado,
      CONFIG.mago.afinidadeAoSubirDeNivel,
    );
  }
}
