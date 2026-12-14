import { test, expect } from '@playwright/test';
import type { Page } from '@playwright/test';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
declare global {
  interface Window { axe: typeof import('axe-core') }
}

const axe = readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');
const site = 'https://jhon-casta-dev.jhoncastamorales.workers.dev';
const consoleErrors = new WeakMap<Page, string[]>();

test.beforeEach(async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', err => errors.push(err.message));
  page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
  await page.addInitScript(() => {
    document.addEventListener('securitypolicyviolation', e => console.error('CSP', e.violatedDirective));
  });
  consoleErrors.set(page, errors);
});
test.afterEach(async ({ page }, testInfo) => {
  const expected = testInfo.title === 'Retrato no disponible' ? 'ERR_FAILED'
    : testInfo.title.endsWith('bloqueado') ? 'ERR_BLOCKED_BY_CLIENT' : undefined;
  expect(consoleErrors.get(page)?.filter(msg => !expected || !msg.includes(expected))).toEqual([]);
});

for (const width of [320, 390, 768, 1366]) {
  test('Terminal a ' + width + ' px', async ({ page }) => {
    await page.setViewportSize({ width, height: 820 });
    await page.goto('/');
    await expect(page.locator('form')).toBeVisible();
    await expect(page.locator('li:visible')).toHaveText(['NestJS','TypeScript','MariaDB']);
    for (const cmd of ['stack','experiencia','help','clear','whoami']) {
      if (cmd === 'stack') await page.locator('#perfil a[href="#stack"]').click();
      else if (cmd === 'help' || cmd === 'clear') {
        await page.locator('#command').fill(cmd);
        await page.locator('#command').press('Enter');
      } else await page.locator('nav [data-cmd=' + cmd + ']').click();
      const visible = page.locator('#output section:visible');
      if (cmd === 'clear') await expect(visible).toHaveCount(0);
      else await expect(visible).toHaveAttribute('id', cmd === 'whoami' ? 'perfil' : cmd);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    }
    await page.locator('#expand').click();
    await expect(page.locator('body')).toHaveClass('wide');
  });
}

test('Comandos, Unicode, autocompletado, historial y borrado', async ({page}) => {
  await page.goto('/');
  const input = page.locator('#command');
  async function run(text: string) {
    await input.fill(text);
    await input.press('Enter');
  }
  await run('ＳＴＡＣＫ');
  await expect(page.locator('#stack li')).toHaveCount(15);
  await run('texto desconocido');
  await expect(input).toHaveValue('texto desconocido');
  await expect(page.locator('#error-help')).toBeVisible();
  await expect(page.locator('#error')).toContainText('desconocido');
  await input.press('ArrowUp');
  await expect(input).toHaveValue('stack');
  await input.fill('exp');
  await input.press('Tab');
  await expect(input).toHaveValue('experiencia');
  await run('github');
  await expect(page.locator('#github a')).toHaveAttribute('href','https://github.com/jhoncastamorales-coder');
  await run('clear');
  await input.press('ArrowUp');
  await expect(input).toHaveValue('github');
  await input.press('Escape');
  await expect(page.locator('#perfil')).toBeVisible();
});

test('Cabeceras, enlaces, tarjeta de presentación y 404', async ({request}) => {
  const home = await request.get('/');
  const headers = home.headers();
  for (const key of ['content-security-policy','x-frame-options','x-content-type-options','referrer-policy','permissions-policy','strict-transport-security']) expect(headers[key]).toBeTruthy();
  const html = await home.text();
  const links = new Set(Array.from(html.matchAll(/(?:src|href)="(\/[^"]*)"/g), m => m[1]));
  for (const link of links) expect((await request.get(link)).ok(),link).toBeTruthy();
  const image = html.match(/property="og:image" content="([^"]+)"/)?.[1] ?? '';
  expect(image.startsWith(site + '/_astro/')).toBeTruthy();
  const preview = await request.get(new URL(image).pathname);
  expect(preview.headers()['content-type']).toContain('image/jpeg');
  expect(preview.headers()['cache-control']).toContain('immutable');
  const missing = await request.get('/ruta-inexistente');
  expect(missing.status()).toBe(404);
  expect(await missing.text()).toContain('Ruta desconocida');
});

test('Vista estática sin JavaScript', async ({browser,baseURL}) => {
  const page = await browser.newPage({ javaScriptEnabled: false, baseURL });
  await page.goto('/');
  for (const id of ['perfil','stack','experiencia']) await expect(page.locator('#'+id)).toBeVisible();
  await expect(page.locator('form')).toBeHidden();
  await page.close();
});

test('El historial se limita a 50 comandos y no persiste al recargar', async ({page}) => {
  await page.goto('/');
  await page.waitForSelector('form');
  const oldest = await page.locator('#command').evaluate((el: HTMLInputElement) => {
    for (let i = 0; i < 51; i++) {
      el.value = i === 0 ? 'github' : i % 2 ? 'help' : 'stack';
      el.form!.requestSubmit();
    }
    for (let i = 0; i < 52; i++) el.dispatchEvent(new KeyboardEvent('keydown', {key:'ArrowUp'}));
    return el.value;
  });
  expect(oldest).toBe('help');
  await page.reload();
  await page.locator('#command').press('ArrowUp');
  await expect(page.locator('#command')).toHaveValue('');
});

test('Recuperación sin mostrar información interna', async ({page}) => {
  await page.goto('/');
  await page.locator('#command').press('Control+l');
  await page.evaluate(() => {
    window.dispatchEvent(new PromiseRejectionEvent('unhandledrejection', {
      promise: Promise.resolve(), reason: 'detalle privado de prueba'
    }));
  });
  await expect(page.locator('#recovery')).toBeVisible();
  await expect(page.locator('#perfil')).toBeVisible();
  await expect(page.locator('body')).not.toContainText('detalle privado de prueba');
});

test('Accesibilidad, movimiento reducido y ausencia de analítica local', async ({page}) => {
  await page.emulateMedia({reducedMotion:'reduce'});
  for (const route of ['/', '/privacidad/']) {
    await page.goto(route);
    expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
    await expect(page.locator('#clarity-tag')).toHaveCount(0);
    await page.evaluate(axe);
    const failures = await page.evaluate(async () => {
      const results = await window.axe.run(document, {
        runOnly: { type: 'tag', values: ['wcag2a','wcag2aa','wcag21aa'] },
      });
      return results.violations.map(v => [v.id,v.nodes.map(n=>n.target)]);
    });
    expect(failures).toEqual([]);
  }
});

test('Retrato no disponible', async ({page}) => {
  await page.route('**/*.webp', route => route.abort('failed'));
  await page.goto('/');
  await expect(page.locator('#initials')).toBeVisible();
});

test.describe('Analítica en el dominio simulado', () => {
  // El registro del worker escapa a page.route. Su caché se verifica en modern.spec.ts.
  test.use({ serviceWorkers: 'block' });
  for (const blocked of [false, true]) {
    test('Consentimiento con Clarity ' + (blocked ? 'bloqueado' : 'simulado'), async ({page,baseURL}) => {
      let tags = 0;
      await page.route('**/*', async route => {
        const url = new URL(route.request().url());
        if (url.origin === site) {
          const response = await page.request.get(baseURL + url.pathname);
          return route.fulfill({response});
        }
        expect(url.href).toBe('https://www.clarity.ms/tag/zt4izudtgx');
        tags++;
        return blocked ? route.abort('blockedbyclient') : route.fulfill({ contentType:'application/javascript',body:'/* stub */' });
      });
      await page.goto(site + '/#privacy');
      await page.locator('[data-choice=no]').click();
      await page.reload();
      expect(tags).toBe(0);
      await page.locator('[data-choice=yes]').click();
      await expect.poll(()=>tags).toBe(1);
      const queued = await page.evaluate(() => Reflect.get(window, 'clarity').q);
      expect(queued).toEqual([['consentv2', {ad_Storage:'denied', analytics_Storage:'granted'}]]);
      await expect(page.locator('form')).toHaveAttribute('data-clarity-mask','true');
      await page.locator('#perfil a[href="#stack"]').click();
      await expect(page.locator('#stack')).toBeVisible();
      await Promise.all([page.waitForEvent('load'),page.locator('[data-choice=no]').click()]);
      await expect(page.locator('#clarity-tag')).toHaveCount(0);
      expect(tags).toBe(1);
    });
  }
});
