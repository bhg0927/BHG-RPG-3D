// src/ + assets/ 를 index.html 한 파일로 묶는다. (npm run build)
import { build } from 'esbuild';
import subsetFont from 'subset-font';
import { readFileSync, writeFileSync } from 'node:fs';
const r = await build({
  entryPoints: ['src/main.js'], bundle: true, minify: true, write: false, format: 'iife', target: 'es2020',
  charset: 'utf8', legalComments: 'none', loader: { '.glb': 'binary', '.png': 'dataurl', '.webp': 'dataurl' },
});
const js = r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script'), page = readFileSync('src/page.html', 'utf8');
// 게임에 나오는 글자만 글꼴에 남겨 용량을 줄인다. 대사를 고치면 다음 빌드에서 저절로 맞춰진다
const glyphs = [...new Set((js + page).match(/[가-힣←-⇿■-◿‐-⁞·×−✓✦]/g)), ...Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i))].join('');
let css = readFileSync('src/style.css', 'utf8'), kb = 0;
for (const [m, file] of [...css.matchAll(/url\((\.\.\/assets\/fonts\/[^)]+)\)/g)]) { const f = await subsetFont(readFileSync(file.replace('../', '')), glyphs, { targetFormat: 'woff2' }); kb += f.length / 1024; css = css.replace(m, `url(data:font/woff2;base64,${f.toString('base64')})`); }
const html = page.replace('/*__CSS__*/', () => css).replace('/*__JS__*/', () => js);
writeFileSync('index.html', html);
console.log('index.html', (Buffer.byteLength(html) / 1048576).toFixed(2) + 'MB', `(글꼴 ${kb.toFixed(0)}KB, 글자 ${glyphs.length}개)`);
