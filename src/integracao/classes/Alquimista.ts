/**
 * Alquimista: especialista em consumíveis, dano contínuo e suporte por poções.
 *
 * As habilidades alquímicas gastam munição e falham com
 * `MunicaoInsuficienteError` quando as cargas acabam.
 */

import { Habilidade } from '../nucleo/Habilidade.js';
import { Personagem } from '../nucleo/Personagem.js';
import { CONFIG, STATUS_BASE } from '../nucleo/Config.js';
import { Atributo, ClasseDePersonagem } from '../nucleo/Tipos.js';
import { criarHabilidadesDeAlquimista } from './AlquimistaHabilidades.js';

/** Alquimista: usa reagentes em vez de mana. */
export class Alquimista extends Personagem {
  public constructor(nome: string, nivelInicial = 1) {
    super(nome, nivelInicial);
  }

  public get classe(): ClasseDePersonagem {
    return ClasseDePersonagem.ALQUIMISTA;
  }

  public get usaMana(): boolean {
    return false;
  }

  protected definirAtributosBase(): Readonly<Record<Atributo, number>> {
    return STATUS_BASE[ClasseDePersonagem.ALQUIMISTA];
  }

  /** O Alquimista começa com um estoque de reagentes. */
  protected override municaoInicial(): number {
    return CONFIG.alquimista.municaoInicial;
  }

  protected criarHabilidades(): Habilidade[] {
    return criarHabilidadesDeAlquimista();
  }
}
