/**
 * Prepara o site estático para o GitHub Pages.
 *
 * 1. Compila `interface/`, `personagens/` e `gameplay/` com `tsc`.
 * 2. Acrescenta a extensão `.js` nos imports relativos (exigência do navegador).
 * 3. Copia o HTML, o tema, os estilos e os assets para `dist-pages/`.
 *
 * Uso local: `node scripts/publicar-interface.mjs`
 * Depois sirva `dist-pages/` (ex.: `python3 -m http.server -d dist-pages`).
 */

import { execFileSync } from 'node:child_process';
import {
  cpSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { join } from 'node:path';

const RAIZ = process.cwd();
const SAIDA = join(RAIZ, 'dist-pages');

/** Executa o compilador TypeScript usando o tsconfig da interface. */
function compilar() {
  const npx = process.platform === 'win32' ? 'npx.cmd' : 'npx';
  execFileSync(
    npx,
    ['-y', '-p', 'typescript', 'tsc', '-p', 'tsconfig.interface.json'],
    { cwd: RAIZ, stdio: 'inherit' },
  );
}

/** Garante que um caminho relativo termine em `.js`. */
function comExtensao(caminho) {
  if (/\.(js|mjs|json|css)$/.test(caminho)) {
    return caminho;
  }
  return `${caminho}.js`;
}

/** Reescreve os imports relativos de um arquivo JavaScript compilado. */
function reescreverImports(arquivo) {
  const original = readFileSync(arquivo, 'utf8');
  const comFrom = original.replace(
    /(from\s*)(['"])(\.{1,2}\/[^'"]+?)\2/g,
    (_trecho, prefixo, aspas, caminho) =>
      `${prefixo}${aspas}${comExtensao(caminho)}${aspas}`,
  );
  const completo = comFrom.replace(
    /(import\s*\(\s*)(['"])(\.{1,2}\/[^'"]+?)\2/g,
    (_trecho, prefixo, aspas, caminho) =>
      `${prefixo}${aspas}${comExtensao(caminho)}${aspas}`,
  );
  if (completo !== original) {
    writeFileSync(arquivo, completo, 'utf8');
  }
}

/** Percorre uma pasta e reescreve todos os `.js`. */
function percorrer(diretorio) {
  for (const entrada of readdirSync(diretorio, { withFileTypes: true })) {
    const caminho = join(diretorio, entrada.name);
    if (entrada.isDirectory()) {
      percorrer(caminho);
    } else if (caminho.endsWith('.js')) {
      reescreverImports(caminho);
    }
  }
}

/** Copia o HTML ajustando os caminhos para a raiz do artefato. */
function copiarHtml() {
  const origem = readFileSync(join(RAIZ, 'interface', 'index.html'), 'utf8');
  const ajustado = origem
    .replace('href="./tema.css"', 'href="./interface/tema.css"')
    .replace('href="./styles.css"', 'href="./interface/styles.css"')
    .replace('src="./main.js"', 'src="./interface/main.js"');
  writeFileSync(join(SAIDA, 'index.html'), ajustado, 'utf8');
}

rmSync(SAIDA, { recursive: true, force: true });
compilar();

percorrer(SAIDA);
copiarHtml();

mkdirSync(join(SAIDA, 'interface'), { recursive: true });
cpSync(
  join(RAIZ, 'interface', 'tema.css'),
  join(SAIDA, 'interface', 'tema.css'),
);
cpSync(
  join(RAIZ, 'interface', 'styles.css'),
  join(SAIDA, 'interface', 'styles.css'),
);
cpSync(
  join(RAIZ, 'interface', 'assets'),
  join(SAIDA, 'interface', 'assets'),
  { recursive: true },
);

console.log('Site preparado em dist-pages/.');
