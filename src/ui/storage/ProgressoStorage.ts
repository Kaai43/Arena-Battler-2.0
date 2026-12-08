import { EstadoProgressaoSalvo } from "../../domain/dungeon/ProgressaoJogador.js";

type MapaProgressoPorClasse = Record<string, EstadoProgressaoSalvo>;

const CHAVE_STORAGE = "arena-batalha-progresso-v1";

function normalizarChaveClasse(classe: string): string {
  return classe
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

function lerMapaCompleto(): MapaProgressoPorClasse {
  try {
    const bruto = window.localStorage.getItem(CHAVE_STORAGE);
    if (!bruto) {
      return {};
    }
    const analisado = JSON.parse(bruto) as unknown;
    if (!analisado || typeof analisado !== "object") {
      return {};
    }
    return analisado as MapaProgressoPorClasse;
  } catch {
    return {};
  }
}

function gravarMapaCompleto(mapa: MapaProgressoPorClasse): void {
  try {
    window.localStorage.setItem(CHAVE_STORAGE, JSON.stringify(mapa));
  } catch {
    // Ignora falhas de quota ou modo privado sem interromper a jogabilidade.
  }
}

/**
 * Persistência local (localStorage) do nível, XP e ouro de cada classe no computador do jogador.
 */
export class ProgressoStorage {
  static carregar(classe: string): EstadoProgressaoSalvo | null {
    const chave = normalizarChaveClasse(classe);
    const mapa = lerMapaCompleto();
    const registro = mapa[chave];
    if (
      !registro ||
      typeof registro.nivel !== "number" ||
      typeof registro.experiencia !== "number" ||
      typeof registro.experienciaTotal !== "number" ||
      typeof registro.ouro !== "number"
    ) {
      return null;
    }
    return {
      nivel: Math.max(1, Math.min(99, Math.round(registro.nivel))),
      experiencia: Math.max(0, Math.round(registro.experiencia)),
      experienciaTotal: Math.max(0, Math.round(registro.experienciaTotal)),
      ouro: Math.max(0, Math.round(registro.ouro)),
      aliados: Array.isArray(registro.aliados)
        ? registro.aliados.filter((item): item is string => typeof item === "string").slice(0, 3)
        : undefined,
    };
  }

  static salvar(classe: string, estado: EstadoProgressaoSalvo): void {
    const chave = normalizarChaveClasse(classe);
    const mapa = lerMapaCompleto();
    mapa[chave] = {
      nivel: Math.max(1, Math.min(99, Math.round(estado.nivel))),
      experiencia: Math.max(0, Math.round(estado.experiencia)),
      experienciaTotal: Math.max(0, Math.round(estado.experienciaTotal)),
      ouro: Math.max(0, Math.round(estado.ouro)),
      aliados: Array.isArray(estado.aliados) ? estado.aliados.slice(0, 3) : [],
    };
    gravarMapaCompleto(mapa);
  }

  static limparClasse(classe: string): void {
    const chave = normalizarChaveClasse(classe);
    const mapa = lerMapaCompleto();
    delete mapa[chave];
    gravarMapaCompleto(mapa);
  }

  static limparTudo(): void {
    try {
      window.localStorage.removeItem(CHAVE_STORAGE);
    } catch {
      // Ignora erro de acesso ao localStorage.
    }
  }
}
