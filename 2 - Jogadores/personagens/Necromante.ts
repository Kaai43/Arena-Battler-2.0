/**
 * Necromante — subclasse de Mago especializada em magia sombria,
 * drenagem de vida e aplicação de veneno em área.
 */

import { Veneno } from '../nucleo/EfeitoDeStatus';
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

/** Dano sombrio com conversão parcial em cura do próprio Necromante. */
class DrenarVida extends Habilidade {
  /** Lê custo e cooldown da configuração da classe. */
  public constructor() {
    const cfg = CONFIG.necromante.drenarVida;
    super({
      nome: 'Drenar Vida',
      descricao:
        'Causa dano sombrio a um inimigo e converte parte do dano em cura própria.',
      tipoDeAlvo: TipoDeAlvo.INIMIGO,
      custoDeManaBase: cfg.custoDeMana,
      cooldownBase: cfg.cooldown,
    });
  }

  /**
   * Aplica o dano e cura uma fração do dano efetivo.
   * A cura usa o dano final (depois de defesas e esquiva), não o dano bruto.
   */
  protected executar(
    usuario: Personagem,
    contexto: ContextoDeHabilidade,
    alvos: readonly Combatente[],
  ): ResultadoDeHabilidade {
    const alvo = alvos[0];
    if (!alvo || !alvo.estaVivo()) {
      return this.falha('Nenhum alvo válido para drenar vida.');
    }

    const cfg = CONFIG.necromante.drenarVida;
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

    const cura = usuario.curar(
      Math.round(resultado.danoFinal * CONFIG.necromante.fracaoDeDrenoNaVida),
      usuario,
    );

    return this.sucesso(
      `${usuario.nome} drenou ${alvo.nome} (${resultado.danoFinal} de dano, +${cura} de vida).`,
      {
        danoCausado: resultado.danoFinal,
        curaRealizada: cura,
        alvosAfetados: [alvo.nome],
      },
    );
  }
}

/** Área sombria que envenena os alvos sobreviventes. */
class PesteSombria extends Habilidade {
  /** Lê custo e cooldown da configuração da classe. */
  public constructor() {
    const cfg = CONFIG.necromante.pesteSombria;
    super({
      nome: 'Peste Sombria',
      descricao:
        'Libera energia necromântica em área, causando dano mágico e envenenando os alvos.',
      tipoDeAlvo: TipoDeAlvo.INIMIGOS_EM_AREA,
      custoDeManaBase: cfg.custoDeMana,
      cooldownBase: cfg.cooldown,
    });
  }

  /**
   * Aplica dano em cada alvo vivo e envenena apenas quem sobrevive.
   * O veneno escala com a eficiência do nível, como os demais efeitos.
   */
  protected executar(
    usuario: Personagem,
    contexto: ContextoDeHabilidade,
    alvos: readonly Combatente[],
  ): ResultadoDeHabilidade {
    const cfg = CONFIG.necromante.pesteSombria;
    const eficiencia = this.eficiencia(usuario.nivel);
    let danoTotal = 0;
    const efeitosAplicados: Veneno[] = [];
    const alvosAfetados: string[] = [];

    for (const alvo of alvos) {
      if (!alvo.estaVivo()) continue;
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
      danoTotal += resultado.danoFinal;
      alvosAfetados.push(alvo.nome);

      if (alvo.estaVivo()) {
        const veneno = new Veneno(
          Math.round(cfg.veneno.potencia * eficiencia),
          cfg.veneno.duracao,
          usuario,
        );
        if (alvo.aplicarEfeito(veneno)) {
          efeitosAplicados.push(veneno);
        }
      }
    }

    if (alvosAfetados.length === 0) {
      return this.falha('Nenhum alvo vivo atingido.');
    }

    return this.sucesso(
      `${usuario.nome} lançou Peste Sombria (${danoTotal} de dano total).`,
      {
        danoCausado: danoTotal,
        efeitos: efeitosAplicados,
        alvosAfetados,
      },
    );
  }
}

/** Necromante: Mago com drenagem de vida e veneno em área. */
export class Necromante extends Mago {
  public constructor(nome: string, nivelInicial = 1) {
    super(nome, nivelInicial);
  }

  public override get classe(): ClasseDePersonagem {
    return ClasseDePersonagem.NECROMANTE;
  }

  protected override definirAtributosBase(): Readonly<Record<Atributo, number>> {
    return STATUS_BASE[ClasseDePersonagem.NECROMANTE];
  }

  protected override criarHabilidades(): Habilidade[] {
    return [
      ...super.criarHabilidades(),
      new DrenarVida(),
      new PesteSombria(),
    ];
  }

  /** Não herda as magias elementais novas do Mago. */
  protected override incluirMagiasElementais(): boolean {
    return false;
  }

  protected override recuperacaoDeManaPorTurno(): number {
    return CONFIG.necromante.regeneracaoDeManaPorTurno;
  }
}
