/** Utilitários de DOM compartilhados pelas telas. */

/** Nome de cada tela declarada em `index.html`. */
export type NomeDaTela = 'menu' | 'criacao' | 'arena' | 'resultado';

/** Busca um elemento obrigatório e falha cedo se o HTML estiver incompleto. */
export function exigirElemento<T extends HTMLElement>(id: string): T {
  const elemento = document.getElementById(id);
  if (elemento === null) {
    throw new Error(`Elemento #${id} não encontrado na página.`);
  }
  return elemento as T;
}

/** Exibe somente a tela pedida. */
export function mostrarTela(tela: NomeDaTela): void {
  const secoes = document.querySelectorAll<HTMLElement>('[data-tela]');
  secoes.forEach((secao) => {
    secao.hidden = secao.dataset.tela !== tela;
  });
}

/** Cria um elemento com texto e classe opcionais. */
export function criarElemento<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  texto?: string,
  classe?: string,
): HTMLElementTagNameMap[K] {
  const elemento = document.createElement(tag);
  if (texto !== undefined) {
    elemento.textContent = texto;
  }
  if (classe !== undefined) {
    elemento.className = classe;
  }
  return elemento;
}

/** Remove todos os filhos de um elemento. */
export function limpar(elemento: HTMLElement): void {
  while (elemento.firstChild !== null) {
    elemento.removeChild(elemento.firstChild);
  }
}

let temporizadorDaMensagem: number | undefined;

/** Mostra uma mensagem de erro vinda do domínio na área aria-live. */
export function mostrarMensagem(mensagem: string): void {
  const area = exigirElemento<HTMLElement>('mensagens-erro');
  area.textContent = mensagem;
  area.hidden = false;
  if (temporizadorDaMensagem !== undefined) {
    window.clearTimeout(temporizadorDaMensagem);
  }
  temporizadorDaMensagem = window.setTimeout(() => {
    area.hidden = true;
    area.textContent = '';
  }, 8000);
}

/** Esconde a área de mensagens imediatamente. */
export function limparMensagem(): void {
  const area = exigirElemento<HTMLElement>('mensagens-erro');
  area.hidden = true;
  area.textContent = '';
  if (temporizadorDaMensagem !== undefined) {
    window.clearTimeout(temporizadorDaMensagem);
    temporizadorDaMensagem = undefined;
  }
}
