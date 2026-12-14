import { execFileSync, spawnSync } from 'node:child_process';
import { readdir, readFile, lstat } from 'node:fs/promises';
import sharp from 'sharp';

const secrets = [
  '-----BEGIN ([A-Z0-9]+ )*PRIVATE KEY-----',
  '(AKIA|ASIA)[A-Z0-9]{16}',
  'gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{40,}',
  'sk-(live|proj)-?[a-zA-Z0-9_-]{20,}',
  "(password|api[_-]?key|secret|token|authorization)[\"' ]*(: *[\"']|= *[\"']?)[A-Za-z0-9_./+-]{16,}",
].join('|');
const privateFile = /(^|\/)(\.env($|\.)|\.dev\.vars|\.git(\/|$)|\.npmrc|id_rsa)|\.(pem|key|pfx|p12|log|sql|bak|map)$/i;

if (process.argv.includes('--history')) {
  const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim();
  const commits = git('rev-list', '--all').split('\n');
  const hits = new Set();
  for (const commit of commits) {
    const result = spawnSync('git', ['grep', '-IlEi', '-e', secrets, commit, '--'], { encoding: 'utf8' });
    if (![0, 1].includes(result.status)) throw new Error('No se pudo revisar Git');
    for (const path of result.stdout.split('\n').filter(Boolean)) hits.add(path.slice(41));
    for (const path of git('ls-tree', '-r', '--name-only', commit).split('\n')) {
      if (privateFile.test(path) && !path.endsWith('.example')) hits.add(path);
    }
  }
  console.log('Commits revisados', commits.length);
  if (hits.size) throw new Error('Revisar estos archivos antes de publicar: ' + [...hits].join(', '));
}

const allowed = /^(?:\.assetsignore|_headers|index\.html|404\.html|privacidad\/index\.html|sw\.js|manifest\.webmanifest|icon-(?:192|512)\.png|jc\.svg|stars(?:\.css|-(?:small|medium|large)\.svg)|sitemap-(?:index|\d+)\.xml|_astro\/[\w.-]+\.(?:css|js|woff2|jpg|jpeg|webp|avif))$/;
let count = 0;
for (const entry of await readdir('dist', { recursive: true })) {
  const file = entry.replaceAll('\\', '/');
  if ((await lstat('dist/' + file)).isDirectory()) continue;
  if (!allowed.test(file) || privateFile.test(file)) throw new Error('Archivo inesperado en dist/' + file);
  const data = await readFile('dist/' + file);
  if (/\.(jpe?g|webp|avif|png)$/i.test(file)) {
    const meta = await sharp(data).metadata();
    if (meta.exif || meta.xmp || meta.iptc) throw new Error('Metadatos personales posibles en ' + file);
  } else if (!file.endsWith('.woff2')) {
    const source = data.toString();
    if (new RegExp(secrets, 'i').test(source) || /sourceMappingURL=/.test(source)) {
      throw new Error('Revisar contenido de ' + file);
    }
  }
  count++;
}
await Promise.all(['index.html', '_headers'].map(file => readFile('dist/' + file)));
console.log('Archivos de publicación revisados', count);
