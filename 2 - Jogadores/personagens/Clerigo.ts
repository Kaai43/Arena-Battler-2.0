/**
 * Clérigo: buffs de grupo e ataques sagrados.
 *
 * Fé (FE) substitui Inteligência e cresce automaticamente a cada nível, além
 * dos pontos distribuíveis. Benção Divina tem comportamento SOLO/PARTY e Mão
 * de Deus causa dano extra contra mortos-vivos e demônios.
 */

import type { ContextoDeCombate } from '../nucleo/ContextoDeCombate';
import type { EfeitoDeStatus } from '../nucleo/EfeitoDeStatus';
import type {
  Combatente,
  ResultadoDeHabilidade,
} from '../nucleo/Tipos';
import {
  Habilidade,
  HabilidadeComAliados,
} from '../nucleo/Habilidade';
import { Personagem } from '../nucleo/Personagem';
import {
  CONFIG,
  STATUS_BASE,
  duracaoAjustadaPorCarisma,
} from '../nucleo/Config';
import {
  Atributo,
  ClasseDePersonagem,
  TagDeCombate,
  TipoDeAlvo,
  TipoDeDano,
} from '../nucleo/Tipos';
import { Bencao } from '../nucleo/EfeitoDeStatus';

class BencaoDivina extends HabilidadeComAliados {
  public constructor() {
    super({
      nome: 'Benção Divina',
      descricao:
        'Aumenta dano e resistência dos aliados. Em SOLO, dura mais e afeta apenas o Clérigo.',
      tipoDeAlvo: TipoDeAlvo.ALIADOS_EM_GRUPO,
      custoDeManaBase: CONFIG.clerigo.bencaoDivina.custoDeMana,
      cooldownBase: CONFIG.clerigo.bencaoDivina.cooldown,
    });
  }

  protected executarEmSolo(
    usuario: Personagem,
    contexto: ContextoDeCombate,
    _alvos: readonly Combatente[],
  ): ResultadoDeHabilidade {
    return this.aplicar(
      usuario,
      [usuario],
      contexto,
      CONFIG.clerigo.bencaoDivina.bonusDeDuracaoModoSolo,
    );
  }

  protected executarEmParty(
    usuario: Personagem,
    contexto: ContextoDeCombate,
    alvos: readonly Combatente[],
  ): ResultadoDeHabilidade {
    const aliados = alvos.filter(
      (alvo): alvo is Personagem =>
        alvo instanceof Personagem && alvo.estaVivo(),
    );
    if (aliados.length === 0) {
      return this.falha('Não há aliados vivos para receber a Benção Divina.');
    }
    return this.aplicar(usuario, aliados, contexto, 1);
  }

  private aplicar(
    usuario: Personagem,
    alvos: readonly Personagem[],
    _contexto: ContextoDeCombate,
    multiplicadorDeDuracao: number,
  ): ResultadoDeHabilidade {
    const config = CONFIG.clerigo.bencaoDivina;
    const fe = usuario.atributo(Atributo.FE);
    const carisma = usuario.atributo(Atributo.CARISMA);
    const eficiencia = usuario.eficienciaDasHabilidades;

    const duracaoBase =
      config.duracaoBase +
      Math.floor(usuario.nivel * config.duracaoPorCincoNiveis) +
      Math.floor(fe * config.duracaoPorQuatroDeFe);
    const duracao = Math.max(
      1,
      Math.round(
        duracaoAjustadaPorCarisma(duracaoBase, carisma) *
          multiplicadorDeDuracao,
      ),
    );

    const efeitos: EfeitoDeStatus[] = [];
    const afetados: string[] = [];
    for (const alvo of alvos) {
      if (!alvo.estaVivo()) continue;
      const bencao = new Bencao(
        config.bonusDeDano * eficiencia,
        Math.min(0.5, config.reducaoDeDano * eficiencia),
        duracao,
        usuario,
      );
      if (alvo.aplicarEfeito(bencao)) {
        efeitos.push(bencao);
        afetados.push(alvo.nome);
      }
    }

    if (afetados.length === 0) {
      return this.falha('Nenhum aliado pôde receber a Benção Divina.');
    }

    return this.sucesso(
      `${usuario.nome} abençoa ${afetados.join(', ')} por ${duracao} turnos (+${Math.round(
        config.bonusDeDano * eficiencia * 100,
      )}% de dano, -${Math.round(
        config.reducaoDeDano * eficiencia * 100,
      )}% de dano recebido).`,
      { efeitos, alvosAfetados: afetados },
    );
  }
}

class MaoDeDeus extends Habilidade {
  public constructor() {
    super({
      nome: 'Mão de Deus',
      descricao:
        'Ataque sagrado em área que empurra inimigos e causa dano extra a mortos-vivos, demônios e fracos ao sagrado.',
      tipoDeAlvo: TipoDeAlvo.INIMIGOS_EM_AREA,
      custoDeManaBase: CONFIG.clerigo.maoDeDeus.custoDeMana,
      cooldownBase: CONFIG.clerigo.maoDeDeus.cooldown,
    });
  }

  protected executar(
    usuario: Personagem,
    contexto: ContextoDeCombate,
    alvos: readonly Combatente[],
  ): ResultadoDeHabilidade {
    const config = CONFIG.clerigo.maoDeDeus;
    const eficiencia = this.eficiencia(usuario.nivel);
    const danoBase =
      (usuario.ataqueMagico * config.multiplicadorDeAtaque + config.danoBase) *
      eficiencia;

    let danoTotal = 0;
    const afetados: string[] = [];
    const empurrados: string[] = [];

    for (const alvo of alvos) {
      if (!alvo.estaVivo()) continue;

      const vulneravel =
        alvo.temTag(TagDeCombate.MORTO_VIVO) ||
        alvo.temTag(TagDeCombate.DEMONIO) ||
        alvo.temTag(TagDeCombate.FRACO_A_SAGRADO);

      const dano = vulneravel
        ? danoBase * (1 + config.bonusContraTagsSagradas * eficiencia)
        : danoBase;

      const resultado = this.causarDano(
        usuario,
        alvo,
        contexto,
        dano,
        TipoDeDano.SAGRADO,
        { chanceDeCritico: usuario.chanceDeCriticoBase },
      );
      danoTotal += resultado.danoFinal;
      afetados.push(alvo.nome);

      if (alvo.empurrar !== undefined && alvo.estaVivo()) {
        alvo.empurrar();
        empurrados.push(alvo.nome);
      }
    }

    const textoEmpurrao =
      empurrados.length > 0
        ? ` Empurrados: ${empurrados.join(', ')}.`
        : '';

    return this.sucesso(
      `${usuario.nome} invoca Mão de Deus: ${Math.round(
        danoTotal,
      )} de dano sagrado em ${afetados.join(', ')}.${textoEmpurrao}`,
      { danoCausado: danoTotal, alvosAfetados: afetados },
    );
  }
}

export class Clerigo extends Personagem {
  public constructor(nome: string, nivelInicial = 1) {
    super(nome, nivelInicial);
    // A Fé cresce automaticamente também para personagens criados acima do
    // nível 1 (o crescimento por XP passa pelo gancho aoSubirDeNivel).
    this.aumentarAtributoBase(
      Atributo.FE,
      (this.nivel - 1) * CONFIG.clerigo.fePorNivel,
    );
    this.recuperarTotalmente();
  }

  public get classe(): ClasseDePersonagem {
    return ClasseDePersonagem.CLERIGO;
  }

  public get usaMana(): boolean {
    return true;
  }

  protected definirAtributosBase(): Readonly<Record<Atributo, number>> {
    return STATUS_BASE[ClasseDePersonagem.CLERIGO];
  }

  protected criarHabilidades(): Habilidade[] {
    return [new BencaoDivina(), new MaoDeDeus()];
  }

  /** Fé substitui Inteligência: o Clérigo não pode ler nem distribuir INT. */
  protected override atributoEhPermitido(atributo: Atributo): boolean {
    return atributo !== Atributo.INTELIGENCIA;
  }

  protected override atributoDeFocoBase(): Atributo {
    return Atributo.FE;
  }

  protected override aoSubirDeNivel(): void {
    this.aumentarAtributoBase(
      Atributo.FE,
      CONFIG.clerigo.fePorNivel,
    );
  }
}
