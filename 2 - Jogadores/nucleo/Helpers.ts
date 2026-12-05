/**
 * Helpers compartilhados pelas habilidades novas.
 *
 * Ficam fora das classes para evitar duplicação de fórmulas simples e para
 * manter as habilidades focadas apenas na regra que as diferencia.
 */

import type { Combatente } from './Tipos';
import type { Personagem } from './Personagem';
import { TagDeCombate, TipoDeEfeito } from './Tipos';
import { Provocado } from './EfeitoDeStatus';

/**
 * Cura uma fração da vida máxima.
 *
 * @param alvo Quem recebe a cura.
 * @param fracao Fração da vida máxima (0,2 = 20%).
 * @param origem Quem aplicou a cura.
 * @param vidaMaximaReferencia Permite usar a vida de outro personagem como
 *   base (Imposição de Mãos usa a vida máxima do Paladino).
 */
export function curarPercentualDaVidaMaxima(
  alvo: Personagem,
  fracao: number,
  origem?: Combatente,
  vidaMaximaReferencia?: number,
): number {
  const referencia = vidaMaximaReferencia ?? alvo.pontosDeVidaMaximos;
  return alvo.curar(referencia * Math.max(0, fracao), origem);
}

/** Custo em mana como fração da mana máxima atual do usuário. */
export function custoPorcentualDeMana(
  usuario: Personagem,
  fracao: number,
): number {
  return Math.max(0, Math.round(usuario.manaMaxima * Math.max(0, fracao)));
}

/** Alvos vulneráveis ao dano sagrado (mesma regra da Mão de Deus). */
export function alvoEhVulneravelAoSagrado(alvo: Combatente): boolean {
  return (
    alvo.temTag(TagDeCombate.MORTO_VIVO) ||
    alvo.temTag(TagDeCombate.DEMONIO) ||
    alvo.temTag(TagDeCombate.FRACO_A_SAGRADO)
  );
}

/**
 * Alvo forçado pela provocação.
 *
 * O módulo de combate deve consultar esta função antes de escolher um alvo de
 * ataque único. Se o provocador morreu, o efeito deixa de redirecionar.
 */
export function alvoDeProvocacao(
  combatente: Combatente,
): Personagem | undefined {
  const efeito = combatente.obterEfeito?.(TipoDeEfeito.PROVOCADO);
  if (efeito instanceof Provocado && efeito.provocador.estaVivo()) {
    return efeito.provocador;
  }
  return undefined;
}
