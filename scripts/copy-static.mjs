import {
  copyFileSync,
  cpSync,
  existsSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { resolve } from "node:path";

const raiz = process.cwd();
const dirDist = resolve(raiz, "dist");
const dirDistPersonagens = resolve(dirDist, "personagens");
const dirDistInimigos = resolve(dirDist, "inimigos");

mkdirSync(dirDist, { recursive: true });
mkdirSync(dirDistPersonagens, { recursive: true });
mkdirSync(dirDistInimigos, { recursive: true });

// Copia a folha de estilos usando caminho relativo na pasta dist/
copyFileSync(resolve(raiz, "styles.css"), resolve(dirDist, "styles.css"));

// Copia a imagem única de fundo Tela-Limpa.jpeg e fundo da Loja para dist/
for (const imagemFundo of ["Tela-Limpa.jpeg", "fundo-limpo-loja.jpeg"]) {
  const origemFundo = resolve(raiz, imagemFundo);
  if (!existsSync(origemFundo)) {
    throw new Error(`Imagem obrigatória não encontrada na raiz: ${imagemFundo}`);
  }
  copyFileSync(origemFundo, resolve(dirDist, imagemFundo));
}

// Copia os mapas da Dungeon (menor e maior) para dist/
const mapasDungeon = [
  "dungeon - mapa menor.jpeg",
  "dungeon - mapa maior.jpeg",
];
for (const mapa of mapasDungeon) {
  const origemMapa = resolve(raiz, mapa);
  if (!existsSync(origemMapa)) {
    throw new Error(`Mapa da Dungeon obrigatório não encontrado na raiz: ${mapa}`);
  }
  copyFileSync(origemMapa, resolve(dirDist, mapa));
}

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

// Copia os sprites dos inimigos para dist/inimigos/
const spritesInimigos = [
  "soldadinho_goblin.png",
  "arqueiro_goblin.png",
  "bruxa.png",
  "gigante.png",
  "anjo_boss.png",
];

for (const sprite of spritesInimigos) {
  const origemSprite = resolve(raiz, "inimigos", sprite);
  if (!existsSync(origemSprite)) {
    throw new Error(`Sprite de inimigo obrigatório não encontrado em inimigos/: ${sprite}`);
  }
  copyFileSync(origemSprite, resolve(dirDistInimigos, sprite));
}

// Adapta index.html para funcionar diretamente a partir de dist/ (ex: GitHub Pages em subpasta)
const htmlOriginal = readFileSync(resolve(raiz, "index.html"), "utf8");
const htmlProducao = htmlOriginal.replace("./dist/ui/main.js", "./ui/main.js");
writeFileSync(resolve(dirDist, "index.html"), htmlProducao, "utf8");

// Evita processamento Jekyll no GitHub Pages
writeFileSync(resolve(dirDist, ".nojekyll"), "", "utf8");
