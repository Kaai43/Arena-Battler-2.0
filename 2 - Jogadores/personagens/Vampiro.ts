/**
 * Vampiro: dano corpo a corpo com dreno de vida e troca de vida por poder.
 *
 * O ataque básico recupera uma fração do dano efetivo. A cura é limitada pela
 * vida máxima pelo próprio método `curar` da classe base.
 */

import type { ContextoDeHabilidade, ResultadoDeDano } from '../nucleo/Tipos';
import type { Combatente } from '../nucleo/Tipos';
import { Habilidade } from '../nucleo/Habilidade';
import { Personagem } from '../nucleo/Personagem';
import { CONFIG, STATUS_BASE } from '../nucleo/Config';
import { Atributo, ClasseDePersonagem } from '../nucleo/Tipos';
import { criarHabilidadesDeVampiro } from './VampiroHabilidades';

/** Vampiro: ataque com dreno e habilidades que custam vida. */
export class Vampiro extends Personagem {
  public constructor(nome: string, nivelInicial = 1) {
    super(nome, nivelInicial);
  }

  public get classe(): ClasseDePersonagem {
    return ClasseDePersonagem.VAMPIRO;
  }

  public get usaMana(): boolean {
    return true;
  }

  protected definirAtributosBase(): Readonly<Record<Atributo, number>> {
    return STATUS_BASE[ClasseDePersonagem.VAMPIRO];
  }

  protected criarHabilidades(): Habilidade[] {
    return criarHabilidadesDeVampiro();
  }

  /** Recuperação passiva de mana, menor que a do Invocador. */
  protected override recuperacaoDeManaPorTurno(): number {
    return CONFIG.vampiro.regeneracaoDeManaPorTurno;
  }

  /** O ataque básico drena parte do dano efetivo como vida. */
  public override atacarBasico(
    alvo: Combatente,
    contexto: ContextoDeHabilidade,
  ): ResultadoDeDano {
    const resultado = super.atacarBasico(alvo, contexto);
    if (resultado.danoFinal > 0) {
      this.curar(resultado.danoFinal * CONFIG.vampiro.drenoBasico, this);
    }
    return resultado;
  }
}
