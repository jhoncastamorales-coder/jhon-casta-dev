import { readFile } from 'node:fs/promises';
import config from '../astro.config.mjs';

const url = new URL(process.argv[2] || config.site);
const rules = await readFile(new URL('../public/_headers', import.meta.url), 'utf8');
const response = await fetch(url, {
  method: 'HEAD',
  redirect: 'error',
  signal: AbortSignal.timeout(15000),
});
if (!response.ok) throw new Error(`${url} HTTP ${response.status}`);

// Solo las reglas globales del bloque /* corresponden a todas las rutas.
const globalRules = rules.match(/^\/\*\r?\n((?:[ \t]+[^\n]+\n?)+)/m)?.[1] ?? '';
const headers = [...globalRules.matchAll(/^\s+([\w-]+): *(.+)$/gm)];
if (!headers.length) throw new Error('Faltan las reglas globales de public/_headers');
console.log(url.href);
for (const [, name, expected] of headers) {
  const actual = response.headers.get(name);
  if (actual !== expected.trim()) {
    console.error(`${name} — ${actual === null ? 'ausente' : 'valor diferente'}`);
    process.exitCode = 1;
  } else {
    console.log(`${name} ✓`);
  }
}
