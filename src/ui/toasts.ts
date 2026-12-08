/**
 * Módulo de feedback visual da UI: toasts amigáveis para exceções/notificações,
 * tooltips instantâneos e números flutuantes (ouro e combate).
 */

const containerToasts = document.getElementById('container-toasts') as HTMLDivElement | null;
const tooltipFlutuante = document.getElementById('tooltip-flutuante') as HTMLDivElement | null;
const alertaErro = document.getElementById('alerta-erro') as HTMLDivElement | null;
const painelGoldHud = document.getElementById('painel-gold-hud') as HTMLDivElement | null;

/** Exibe notificação toast amigável (usado para exceções e eventos importantes). */
export function exibirToast(mensagem: string, ehErro = false): void {
  if (containerToasts) {
    const toast = document.createElement('div');
    toast.className = ehErro ? 'toast-msg toast-erro' : 'toast-msg';
    toast.textContent = mensagem;
    containerToasts.appendChild(toast);
    window.setTimeout(() => toast.remove(), 3400);
  }
  if (ehErro && alertaErro) {
    alertaErro.textContent = mensagem;
    alertaErro.hidden = false;
    window.setTimeout(() => {
      alertaErro.hidden = true;
    }, 3600);
  }
}

/** Exibe número flutuante animado (`+4g`, `-5g`, `-32`, `CRIT! -64`, `+18 Escudo`). */
export function criarNumeroFlutuante(
  ancora: HTMLElement | null,
  texto: string,
  classeEstilo: string,
): void {
  if (!ancora) return;
  const span = document.createElement('span');
  span.className = `numero-flutuante ${classeEstilo}`;
  span.textContent = texto;
  span.style.right = `${10 + Math.floor(Math.random() * 44)}px`;
  ancora.appendChild(span);
  window.setTimeout(() => span.remove(), 960);
}

/** Exibe feedback flutuante de variação de ouro sobre o HUD de Ouro. */
export function animarDeltaOuro(delta: number): void {
  if (delta === 0) return;
  const texto = delta > 0 ? `+${delta}g` : `${delta}g`;
  criarNumeroFlutuante(painelGoldHud, texto, delta > 0 ? 'flut-ouro-pos' : 'flut-ouro-neg');
}

/** Vincula tooltip rico instantâneo a qualquer elemento (cartas, medalhões, encontros). */
export function vincularTooltip(el: HTMLElement, titulo: string, corpo: string): void {
  el.addEventListener('pointerenter', (ev) => {
    if (!tooltipFlutuante) return;
    tooltipFlutuante.innerHTML = '';
    const strong = document.createElement('strong');
    strong.textContent = titulo;
    const div = document.createElement('div');
    div.textContent = corpo;
    tooltipFlutuante.append(strong, div);
    tooltipFlutuante.hidden = false;
    posicionarTooltip(ev.clientX, ev.clientY);
  });
  el.addEventListener('pointermove', (ev) => {
    if (tooltipFlutuante && !tooltipFlutuante.hidden) {
      posicionarTooltip(ev.clientX, ev.clientY);
    }
  });
  el.addEventListener('pointerleave', () => {
    if (tooltipFlutuante) tooltipFlutuante.hidden = true;
  });
}

function posicionarTooltip(x: number, y: number): void {
  if (!tooltipFlutuante) return;
  const margem = 14;
  const maxX = window.innerWidth - tooltipFlutuante.offsetWidth - margem;
  const maxY = window.innerHeight - tooltipFlutuante.offsetHeight - margem;
  tooltipFlutuante.style.left = `${Math.max(margem, Math.min(x + 14, maxX))}px`;
  tooltipFlutuante.style.top = `${Math.max(margem, Math.min(y + 14, maxY))}px`;
}
