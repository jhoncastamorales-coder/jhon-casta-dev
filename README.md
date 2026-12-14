# Jhon Castaño · Portafolio

Sitio estático construido con Astro para Cloudflare Workers Static Assets. Usa Node.js 24.22.1 (`.node-version`) y pnpm 12.18.0 (`packageManager`).

## Desarrollo local

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Abre http://localhost:4321. Para agregar dependencias, usa `pnpm add` y guarda los cambios de `pnpm-lock.yaml` en Git.

| Comando | Función |
| --- | --- |
| `pnpm check` | Compila y comprueba los tipos |
| `pnpm audit` | Consulta avisos de seguridad de las dependencias |
| `pnpm build` | Genera el sitio en `dist/` |
| `pnpm preview` | Compila y sirve una vista previa local |
| `pnpm run deploy` | Compila y publica en Workers desde tu equipo |
| `pnpm run deploy:pages` | Compila y publica en Pages con la configuración alternativa |

## Cloudflare Workers Builds

Usa `pnpm run build` para compilar y `pnpm wrangler deploy` para publicar los archivos de `dist/`. El nombre del Worker debe coincidir con `name` en `wrangler.json`. Define `SITE_URL` con la URL pública definitiva para el sitemap y las imágenes sociales.

Para validar la configuración sin publicar, ejecuta `pnpm run build` y luego `pnpm wrangler deploy --dry-run`.

## Cabeceras de seguridad

Cloudflare aplica las reglas de `public/_headers` al servir los archivos estáticos. Después de publicar, ejecuta `pnpm run check:headers` para comparar las cabeceras públicas con las del repositorio.

Para probarlas en local, ejecuta `pnpm build` y `pnpm exec wrangler dev --local`. En otra terminal ejecuta `pnpm run check:headers http://127.0.0.1:8787/` con el puerto que indique Wrangler. La vista previa de Astro por sí sola no aplica estas reglas.
