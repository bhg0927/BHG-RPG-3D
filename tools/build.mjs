// src/ + assets/ 를 index.html 한 파일로 묶는다. (npm run build)
import { build } from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';
const r = await build({
  entryPoints: ['src/main.js'], bundle: true, minify: true, write: false, format: 'iife', target: 'es2020',
  charset: 'utf8', legalComments: 'none', loader: { '.glb': 'binary', '.png': 'dataurl' },
});
const js = r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const css = readFileSync('src/style.css', 'utf8');
const html = readFileSync('src/page.html', 'utf8')
  .replace('/*__CSS__*/', () => css).replace('/*__JS__*/', () => js);
writeFileSync('index.html', html);
console.log('index.html', (Buffer.byteLength(html) / 1048576).toFixed(2) + 'MB');
