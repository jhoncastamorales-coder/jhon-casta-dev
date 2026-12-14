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
| `pnpm check` | Comprueba Astro y TypeScript, compila y revisa los archivos publicados |
| `pnpm run check:history` | Revisa el historial local de Git y el último directorio `dist/` |
| `pnpm test` | Prueba `dist/` en Chromium con un Worker local |
| `pnpm audit` | Consulta avisos de seguridad de las dependencias |
| `pnpm build` | Genera el sitio en `dist/` |
| `pnpm preview` | Compila y sirve una vista previa local |
| `pnpm run deploy` | Compila y publica en Workers desde tu equipo |
| `pnpm run deploy:pages` | Compila y publica en Pages con la configuración alternativa |

## Terminal

- Escribe `help` o abre la paleta con `Ctrl+K`. Usa `Tab` para completar una sugerencia única y las flechas verticales para recorrer comandos anteriores.
- En la entrada, usa `Ctrl+C` para cancelar, `Ctrl+L` para limpiar la pantalla y `Alt+↓` para ir al resultado. En `history` puedes repetir un comando o confirmar el borrado del historial.
- En el menú de la terminal puedes copiar la URL de la sección, pausar animaciones, consultar Core Web Vitals e instalar el portafolio si el navegador ofrece esa opción.
- La primera visita con conexión prepara la caché para consultar el portafolio sin red. Las métricas se calculan en el dispositivo y se muestran con `vitals`.

## Cloudflare Workers Builds

Usa `pnpm run build` para compilar y `pnpm wrangler deploy` para publicar los archivos de `dist/`. El nombre del Worker debe coincidir con `name` en `wrangler.json`. Define `SITE_URL` con la URL pública definitiva para el sitemap y las imágenes sociales.

Para validar la configuración sin publicar, ejecuta `pnpm run build` y luego `pnpm wrangler deploy --dry-run`.

## Cabeceras de seguridad

Cloudflare aplica las reglas de `public/_headers` al servir los archivos estáticos. Después de publicar, ejecuta `pnpm run check:headers` para comparar las cabeceras públicas con las del repositorio.

Para probarlas en local, ejecuta `pnpm build` y `pnpm exec wrangler dev --local`. En otra terminal ejecuta `pnpm run check:headers http://127.0.0.1:8787/` con el puerto que indique Wrangler. La vista previa de Astro por sí sola no aplica estas reglas.

## Verificación y privacidad

Instala Chromium una vez con `pnpm exec playwright install chromium`. En Linux usa `pnpm exec playwright install --with-deps chromium`. Antes de publicar ejecuta lo siguiente.

```sh
pnpm audit --audit-level high
pnpm run check
pnpm run check:history
pnpm test
pnpm exec wrangler deploy --dry-run
```

La compilación rechaza archivos fuera de la lista de `scripts/check-public.mjs`, mapas de código fuente y metadatos EXIF, XMP e IPTC en fotos. Al agregar rutas o recursos, revisa la lista. La búsqueda de credenciales usa patrones y solo cubre los commits disponibles en el clon. Ante un hallazgo, confirma su naturaleza sin publicar el valor y revoca cualquier credencial expuesta.

La terminal mantiene hasta 50 comandos reconocidos en memoria. Clarity solo se carga tras aceptar en «Privacidad y analítica» en el dominio de producción de `src/privacy.ts`. Si cambias de dominio, actualiza también la URL en Astro, las pruebas y la comprobación diaria. Verifica la preferencia en un navegador limpio, su retirada y la ausencia de texto de comandos en las grabaciones. Los tests sustituyen el servicio externo para evitar enviar datos.

## Operación

- GitHub Actions ejecuta **Verificar portafolio** en solicitudes de cambio y al actualizar `main`. El [monitor de disponibilidad](https://github.com/jhoncastamorales-coder/jhon-casta-dev/actions/workflows/availability.yml) se programa cada hora al minuto 23 UTC y se puede lanzar manualmente. GitHub puede retrasar las ejecuciones. Tres respuestas fallidas de la portada activan un error. Las cabeceras se comprueban por separado.
- Para recibir avisos del flujo en [Notificaciones de GitHub](https://github.com/settings/notifications), activa las notificaciones de Actions por correo o web y selecciona solo ejecuciones fallidas. GitHub envía los avisos programados al usuario que creó o modificó el horario. Revisa el consumo de minutos de tu cuenta.
- Workers Builds puede publicar independientemente de Actions. Para bloquear cambios fallidos, protege `main` con una regla que exija solicitudes de cambio y el estado **Verificar portafolio** antes de fusionar. En el panel de Cloudflare usa `pnpm run check` como comando de compilación para incluir los tipos.
- Comprueba la autenticación de dos factores en ambas cuentas, la detección de secretos y protección de envíos en GitHub, y los permisos del token de compilación en Cloudflare. Los flujos incluidos solo leen el repositorio y no requieren credenciales de publicación.
- El Worker sirve archivos estáticos. La caché de un año solo se aplica a los recursos versionados de `/_astro/`. Revisa [límites de Workers Static Assets](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/) al añadir funciones de servidor.
- Si falla una publicación, identifica la última versión funcional en **Workers & Pages → jhon-casta-dev → Deployments**. Usa la opción de [rollback](https://developers.cloudflare.com/workers/configuration/versions-and-deployments/rollbacks/) de esa versión. Comprueba la portada y las cabeceras. Revierte en Git el cambio defectuoso en una rama mediante `git revert` y valida la corrección antes de fusionar para evitar que el próximo despliegue reintroduzca el fallo.
