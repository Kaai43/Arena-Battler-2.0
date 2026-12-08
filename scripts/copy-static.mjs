import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { resolve } from "node:path";

const raiz = process.cwd();
const dirDist = resolve(raiz, "dist");

mkdirSync(dirDist, { recursive: true });

// Copia a folha de estilos usando caminho relativo na pasta dist/
copyFileSync(resolve(raiz, "styles.css"), resolve(dirDist, "styles.css"));

// Copia as 4 imagens das telas para dist/ garantindo caminhos relativos no GitHub Pages
const imagensTelas = [
  "Tela-start.jpeg",
  "Tela-Modos.jpeg",
  "Tela-personagens.jpeg",
  "Tela-Limpa.jpeg",
];

for (const arquivoImagem of imagensTelas) {
  const origem = resolve(raiz, arquivoImagem);
  if (!existsSync(origem)) {
    throw new Error(`Imagem obrigatória não encontrada na raiz: ${arquivoImagem}`);
  }
  copyFileSync(origem, resolve(dirDist, arquivoImagem));
}

// Adapta index.html para funcionar diretamente a partir de dist/ (ex: GitHub Pages em subpasta)
const htmlOriginal = readFileSync(resolve(raiz, "index.html"), "utf8");
const htmlProducao = htmlOriginal.replace("./dist/ui/main.js", "./ui/main.js");
writeFileSync(resolve(dirDist, "index.html"), htmlProducao, "utf8");

// Evita processamento Jekyll no GitHub Pages
writeFileSync(resolve(dirDist, ".nojekyll"), "", "utf8");
