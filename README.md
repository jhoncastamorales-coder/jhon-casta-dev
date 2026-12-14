# Jhon Castaño · Portafolio

Sitio estático construido con Astro para Cloudflare Pages. Usa Node.js 22 o superior y pnpm 12.18.0.

## Desarrollo local

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Abre http://localhost:4321. Para agregar dependencias, usa `pnpm add` y guarda los cambios de `pnpm-lock.yaml` en Git.

| Comando | Función |
| --- | --- |
| `pnpm check` | Compila y comprueba los tipos |
| `pnpm build` | Genera el sitio en `dist/` |
| `pnpm preview` | Compila y sirve una vista previa local |
| `pnpm deploy` | Compila y publica en Cloudflare Pages con Wrangler |

## Cloudflare Pages

Usa `pnpm build` como comando de compilación y `dist` como directorio de salida. Define `SITE_URL` con la URL pública definitiva para el sitemap y las imágenes sociales.
