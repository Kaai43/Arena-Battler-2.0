/**
 * Copia a interface integrada do Duelo (@d3lwin) para dist/ e ajusta imports.
 * A pagina principal continua sendo index.html + styles.css (dominio).
 * A tela do duelo fica em dist/duelo.html com assets em dist/duelo/.
 */
import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const RAIZ = process.cwd();
const DIST = join(RAIZ, "dist");
const DUEL_DIST = join(DIST, "duelo");
const SRC_IFACE = join(RAIZ, "src", "integracao", "interface");

function comExtensao(caminho) {
  if (/\.(js|mjs|json|css)$/.test(caminho)) return caminho;
  return `${caminho}.js`;
}

function reescreverImports(arquivo) {
  const original = readFileSync(arquivo, "utf8");
  const completo = original.replace(
    /(from\s*)(['"])(\.{1,2}\/[^'"]+?)\2/g,
    (_t, prefixo, aspas, caminho) => `${prefixo}${aspas}${comExtensao(caminho)}${aspas}`,
  );
  if (completo !== original) writeFileSync(arquivo, completo, "utf8");
}

function percorrer(dir) {
  for (const entrada of readdirSync(dir, { withFileTypes: true })) {
    const caminho = join(dir, entrada.name);
    if (entrada.isDirectory()) percorrer(caminho);
    else if (caminho.endsWith(".js")) reescreverImports(caminho);
  }
}

mkdirSync(DUEL_DIST, { recursive: true });
percorrer(DIST);

const htmlOrigem = readFileSync(join(SRC_IFACE, "index.html"), "utf8");
const htmlAjustado = htmlOrigem
  .replace('href="./tema.css"', 'href="./duelo/tema.css"')
  .replace('href="./styles.css"', 'href="./duelo/styles.css"')
  .replace('src="./main.js"', 'src="./integracao/interface/main.js"');
writeFileSync(join(DIST, "duelo.html"), htmlAjustado, "utf8");

cpSync(join(SRC_IFACE, "tema.css"), join(DUEL_DIST, "tema.css"));
cpSync(join(SRC_IFACE, "styles.css"), join(DUEL_DIST, "styles.css"));
cpSync(join(SRC_IFACE, "assets"), join(DUEL_DIST, "assets"), { recursive: true });

console.log("Duelo integrado publicado em dist/duelo.html");
