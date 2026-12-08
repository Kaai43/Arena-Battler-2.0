/**
 * Renderizadores puros de componentes da mesa tática:
 * barras de vida/escudo, badges de status (Veneno, Queimadura, Fúria),
 * trilho de medalhões circulares (Skills Passivas) e itens do oponente em combate.
 */
import { Personagem, SkillPassiva, TOOLTIP_QUEIMADURA, TOOLTIP_VENENO } from '../models/index.js';
import { EstadoItemTick } from '../engine/index.js';
import { vincularTooltip } from './toasts.js';

/** Renderiza badges vivos de Veneno (verde #22c55e), Queimadura (laranja #f97316) e Fúria com tooltips obrigatórios. */
export function renderizarBadgesStatus(el: HTMLElement | null, p: Personagem): void {
  if (!el) return;
  el.innerHTML = '';
  if (p.veneno > 0) {
    const b = document.createElement('span');
    b.className = 'badge-dot badge-veneno pulsando-dot';
    b.textContent = `🧪 ${p.veneno} (-${p.veneno} HP/s)`;
    vincularTooltip(b, `🧪 Veneno (${p.veneno} acúmulos)`, TOOLTIP_VENENO);
    el.appendChild(b);
  }
  if (p.queimadura > 0) {
    const b = document.createElement('span');
    b.className = 'badge-dot badge-queimadura pulsando-dot';
    b.textContent = `🔥 ${p.queimadura}`;
    vincularTooltip(b, `🔥 Queimadura (${p.queimadura} acúmulos)`, TOOLTIP_QUEIMADURA);
    el.appendChild(b);
  }
  if (p.furia > 0) {
    const b = document.createElement('span');
    b.className = 'badge-dot badge-furia';
    b.textContent = `💢 +${p.furia} Fúria`;
    el.appendChild(b);
  }
}

/** Atualiza barra de vida, barra de escudo sobreposta e texto numérico de um combatente. */
export function atualizarBarraVidaComEscudo(
  p: Personagem,
  barraVida: HTMLElement | null,
  barraEscudo: HTMLElement | null,
  textoVida: HTMLElement | null,
  badgesEl: HTMLElement | null,
): void {
  const pctVida = Math.max(0, Math.min(100, (p.vida / p.vidaMaxima) * 100));
  const pctEsc = Math.max(0, Math.min(100, (p.escudo / p.vidaMaxima) * 100));
  if (barraVida) barraVida.style.width = `${pctVida}%`;
  if (barraEscudo) barraEscudo.style.width = `${pctEsc}%`;
  if (textoVida) {
    const escTxt = p.escudo > 0 ? ` (+${p.escudo} Escudo)` : '';
    textoVida.textContent = `${p.vida} / ${p.vidaMaxima}${escTxt}`;
  }
  renderizarBadgesStatus(badgesEl, p);
}

/** Renderiza os medalhões circulares de Skills Passivas fora do tabuleiro, com pulso ao disparar. */
export function renderizarTrilhoSkills(
  container: HTMLElement | null,
  skills: readonly SkillPassiva[],
  pulsandoIds: readonly string[] = [],
): void {
  if (!container) return;
  container.innerHTML = '';
  if (skills.length === 0) {
    const vazio = document.createElement('span');
    vazio.className = 'texto-suave';
    vazio.textContent = 'Nenhuma ainda (visite o Grão-Mestre ou vença PvE Ouro)';
    container.appendChild(vazio);
    return;
  }

  const setPulso = new Set(pulsandoIds);
  for (const skill of skills) {
    const med = document.createElement('div');
    med.className = `medalhao-skill raridade-${skill.raridade}`;
    if (setPulso.has(skill.id)) {
      med.classList.add('pulsando');
    }
    med.textContent = skill.icone;
    vincularTooltip(
      med,
      `${skill.icone} ${skill.nome} (${skill.raridade})`,
      `Foco: ${skill.foco} • Gatilho: ${skill.gatilho}\n${skill.efeito}`,
    );
    container.appendChild(med);
  }
}

/** Renderiza as cartas do oponente durante o combate por ticks com barra de recarga e Freeze. */
export function renderizarItensCombateOponente(
  container: HTMLElement | null,
  itensInimigo: readonly EstadoItemTick[],
): void {
  if (!container) return;
  container.innerHTML = '';
  for (const est of itensInimigo) {
    const card = document.createElement('div');
    card.className = 'card-item-combate';
    if (est.disparouNesteTick) card.classList.add('disparando');
    if (est.congeladoRestante > 0) card.classList.add('congelado');

    const topo = document.createElement('strong');
    topo.textContent = est.item.nome;

    const tempo = document.createElement('span');
    tempo.className = 'texto-suave';
    tempo.textContent =
      est.congeladoRestante > 0
        ? `❄ Congelado (${est.congeladoRestante.toFixed(1)}s)`
        : `${est.tempoRestante.toFixed(1)}s / ${est.tempoRecarga.toFixed(1)}s`;

    const barra = document.createElement('div');
    barra.className = 'barra-cooldown';
    const fill = document.createElement('div');
    fill.className = 'barra-cooldown-fill';
    const prog = Math.max(0, Math.min(100, (1 - est.tempoRestante / est.tempoRecarga) * 100));
    fill.style.width = `${prog}%`;
    barra.appendChild(fill);

    card.append(topo, tempo, barra);
    container.appendChild(card);
  }
}
