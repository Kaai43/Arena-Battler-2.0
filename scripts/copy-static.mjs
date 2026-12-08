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
const dirDistPersonagens = resolve(dirDist, "personagens");

mkdirSync(dirDist, { recursive: true });
mkdirSync(dirDistPersonagens, { recursive: true });

// Copia a folha de estilos usando caminho relativo na pasta dist/
copyFileSync(resolve(raiz, "styles.css"), resolve(dirDist, "styles.css"));

// Copia a imagem única de fundo Tela-Limpa.jpeg para dist/
const imagemFundo = "Tela-Limpa.jpeg";
const origemFundo = resolve(raiz, imagemFundo);
if (!existsSync(origemFundo)) {
  throw new Error(`Imagem obrigatória não encontrada na raiz: ${imagemFundo}`);
}
copyFileSync(origemFundo, resolve(dirDist, imagemFundo));

// Copia os sprites dos 5 personagens para dist/personagens/
const spritesPersonagens = [
  "guerreiro.png",
  "mago.png",
  "arqueiro.png",
  "paladino.png",
  "clerigo.png",
];

for (const sprite of spritesPersonagens) {
  const origemSprite = resolve(raiz, "personagens", sprite);
  if (!existsSync(origemSprite)) {
    throw new Error(`Sprite obrigatório não encontrado em personagens/: ${sprite}`);
  }
  copyFileSync(origemSprite, resolve(dirDistPersonagens, sprite));
}

// Adapta index.html para funcionar diretamente a partir de dist/ (ex: GitHub Pages em subpasta)
const htmlOriginal = readFileSync(resolve(raiz, "index.html"), "utf8");
const htmlProducao = htmlOriginal.replace("./dist/ui/main.js", "./ui/main.js");
writeFileSync(resolve(dirDist, "index.html"), htmlProducao, "utf8");

// Evita processamento Jekyll no GitHub Pages
writeFileSync(resolve(dirDist, ".nojekyll"), "", "utf8");
