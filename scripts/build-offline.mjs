import { createHash } from 'node:crypto';
import { readFile, readdir, writeFile } from 'node:fs/promises';
import sharp from 'sharp';

for (const size of [192, 512]) {
  await sharp('public/jc.svg', {density: 1152}).resize(size).png().toFile('dist/icon-' + size + '.png');
}
const worker = await readFile('scripts/offline.js', 'utf8');
const hash = createHash('sha256').update(worker);
const paths = ['/', '/privacidad/', '/jc.svg', '/manifest.webmanifest', '/icon-192.png', '/icon-512.png',
  '/stars.css','/stars-small.svg','/stars-medium.svg','/stars-large.svg'];
const assets = (await readdir('dist/_astro')).sort().map(file => '/_astro/' + file);
const portraits = [];
for (const path of assets) {
  if (/\/logo\..+\.webp$/.test(path)) {
    portraits.push({ path, size: (await readFile('dist' + path)).length });
  } else if (!path.startsWith('/_astro/portfolio-preview.')) {
    paths.push(path);
  }
}
portraits.sort((a, b) => a.size - b.size);
const [fallback, ...variants] = portraits.map(({ path }) => path);
if (fallback) paths.push(fallback);
for (const path of [...paths, ...variants, '/_headers']) {
  hash.update(path).update(await readFile('dist' + path + (path.endsWith('/') ? 'index.html' : '')));
}
const version = hash.digest('hex').slice(0,16);
await writeFile('dist/sw.js', worker
  .replace('__VERSION__', version)
  .replace('/* ASSETS */', JSON.stringify(paths))
  .replace('/* PORTRAITS */', JSON.stringify(variants))
  .replace("/* FALLBACK_PORTRAIT */ ''", JSON.stringify(fallback ?? '')));
