import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const raiz = process.cwd();
const dirDist = resolve(raiz, "dist");

mkdirSync(dirDist, { recursive: true });

// Copia a folha de estilos usando caminho relativo na pasta dist/
copyFileSync(resolve(raiz, "styles.css"), resolve(dirDist, "styles.css"));

// Adapta index.html para funcionar diretamente a partir de dist/ (ex: GitHub Pages em subpasta)
const htmlOriginal = readFileSync(resolve(raiz, "index.html"), "utf8");
const htmlProducao = htmlOriginal.replace("./dist/ui/main.js", "./ui/main.js");
writeFileSync(resolve(dirDist, "index.html"), htmlProducao, "utf8");

// Evita processamento Jekyll no GitHub Pages
writeFileSync(resolve(dirDist, ".nojekyll"), "", "utf8");
