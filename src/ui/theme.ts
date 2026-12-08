export type TemaArena = "bege" | "escuro";

const CHAVE_STORAGE_TEMA = "arena-batalha-tema";
const TEMA_PADRAO: TemaArena = "bege";

function lerTemaSalvo(): TemaArena {
  try {
    const valor = window.localStorage.getItem(CHAVE_STORAGE_TEMA);
    if (valor === "bege" || valor === "escuro") {
      return valor;
    }
  } catch {
    // Fallback silencioso se o navegador bloquear acesso ao localStorage.
  }
  return TEMA_PADRAO;
}

function salvarTema(tema: TemaArena): void {
  try {
    window.localStorage.setItem(CHAVE_STORAGE_TEMA, tema);
  } catch {
    // Ignora falha de escrita em modo privado/restrito sem quebrar a UI.
  }
}

function aplicarTemaNoDocumento(
  tema: TemaArena,
  botaoTema: HTMLButtonElement,
  rotuloTema: HTMLElement
): void {
  document.documentElement.setAttribute("data-theme", tema);
  const estaEscuro = tema === "escuro";
  botaoTema.setAttribute("aria-pressed", String(estaEscuro));
  rotuloTema.textContent = estaEscuro ? "Modo Escuro" : "Modo Claro Bege";
}

/**
 * Inicializa o seletor de tema no topo da tela e persiste a preferência no localStorage.
 */
export function inicializarTema(
  botaoTema: HTMLButtonElement,
  rotuloTema: HTMLElement
): void {
  let temaAtual = lerTemaSalvo();
  aplicarTemaNoDocumento(temaAtual, botaoTema, rotuloTema);

  botaoTema.addEventListener("click", () => {
    temaAtual = temaAtual === "bege" ? "escuro" : "bege";
    salvarTema(temaAtual);
    aplicarTemaNoDocumento(temaAtual, botaoTema, rotuloTema);
  });
}
