import { test, expect } from '@playwright/test';

test('La ventana permanece fija al recorrer la terminal', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.waitForSelector('form');
  for (const [width, height] of [[1366,768],[390,844],[667,375]]) {
    await page.setViewportSize({width,height});
    const frame = page.locator('main');
    const bounds = await frame.boundingBox();
    await page.locator('nav [data-cmd=experiencia]').click();
    await expect(page.locator('#experiencia')).toBeVisible();
    await expect(frame).toHaveJSProperty('scrollTop',0);
    expect(await frame.boundingBox()).toEqual(bounds);
    const area = page.locator(height < 576 ? '.screen' : '#output');
    const footer = page.locator('footer');
    const before = await footer.boundingBox();
    await area.evaluate(el => { el.scrollTop = el.scrollHeight; });
    expect(await area.evaluate(el => el.scrollTop)).toBeGreaterThan(0);
    expect(await footer.boundingBox()).toEqual(before);
    expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBe(height);
    await page.locator('nav [data-cmd=whoami]').click();
    await expect(area).toHaveJSProperty('scrollTop',0);
    expect(await frame.boundingBox()).toEqual(bounds);
  }
});

test('Enlaces directos, historial y fichas de proyectos', async ({page}) => {
  await page.goto('/#projects');
  await expect(page.locator('#projects')).toBeVisible();
  await page.getByRole('button',{name:'Detalles de Little Star'}).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.locator('nav [data-cmd=contact]').click();
  await expect(page).toHaveURL(/#contact$/);
  await expect(page.locator('#contact')).toBeVisible();
  await page.goBack();
  await expect(page.locator('#projects')).toBeVisible();
  await page.goForward();
  await expect(page.locator('#contact')).toBeVisible();
  await page.reload();
  await expect(page.locator('#contact')).toBeVisible();
  await page.goto('/#texto-desconocido');
  await expect(page.locator('#perfil')).toBeVisible();
});

test('Paleta de comandos, sugerencias y atajos', async ({page}) => {
  await page.goto('/');
  const cmd = page.locator('#command');
  await cmd.fill('pro');
  await expect(page.locator('#suggestions')).toContainText('projects');
  await cmd.press('Tab');
  await expect(cmd).toHaveValue('projects');
  await cmd.press('Control+c');
  await expect(cmd).toHaveValue('');
  await cmd.press('Control+k');
  await expect(page.locator('#filter')).toBeFocused();
  await page.locator('#filter').fill('neo');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(page.locator('#neofetch')).toBeVisible();
  await cmd.fill('history');
  await cmd.press('Enter');
  await expect(page.locator('#history-list button')).toHaveText(['neofetch']);
  await page.locator('#history-list button').click();
  await expect(page.locator('#neofetch')).toBeVisible();
  await cmd.press('Control+l');
  await expect(page.locator('#output section:visible')).toHaveCount(0);
  await cmd.press('ArrowUp');
  await expect(cmd).toHaveValue('neofetch');
  await cmd.fill('history');
  await cmd.press('Enter');
  await page.locator('#erase-history summary').click();
  await page.locator('#confirm-erase').click();
  await expect(page.locator('#history-empty')).toBeVisible();
  await cmd.press('ArrowUp');
  await expect(cmd).toHaveValue('');
});

test('Navegación accesible, alias y confirmación de copia', async ({page,context}) => {
  await context.grantPermissions(['clipboard-write']);
  await page.goto('/');
  await page.locator('nav [data-cmd=projects]').click();
  await expect(page.locator('#projects > h2')).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.locator('#projects a[href="#experiencia"]')).toBeFocused();
  const input = page.locator('#command');
  await input.fill('proy');
  await input.press('Tab');
  await expect(input).toHaveValue('proyectos');
  await input.press('Enter');
  await input.press('Alt+ArrowDown');
  await expect(page.locator('#projects > h2')).toBeFocused();
  await page.locator('#projects a[href="#contact"]').click();
  await expect(page.locator('.github-button')).toBeHidden();
  await page.locator('#contact [data-copy]').click();
  await expect(page.locator('#notice')).toContainText('GitHub');
  await page.locator('nav [data-cmd=whoami]').click();
  await expect(page.locator('#notice')).toBeEmpty();
  await expect(page.locator('.github-button')).toBeVisible();
});

test('Opciones, movimiento y enlaces compartidos', async ({page,baseURL}) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator,'share',{value: async (data:ShareData) => {
      document.body.dataset.shared = data.url;
    }});
    Object.defineProperty(navigator,'clipboard',{value:{writeText:async (url:string)=>{
      document.body.dataset.copied = url;
    }}});
  });
  await page.goto('/?ref=example#contact');
  await page.locator('#contact [data-share]').click();
  await expect(page.locator('body')).toHaveAttribute('data-shared',baseURL+'/#contact');
  await page.locator('#tools').click();
  await page.locator('#options [data-copy]').click();
  await expect(page.locator('body')).toHaveAttribute('data-copied',baseURL+'/#contact');
  await page.locator('#tools').click();
  await page.locator('#motion').click();
  await expect(page.locator('body')).toHaveClass(/paused/);
  await page.locator('#options [data-cmd=vitals]').click();
  await expect(page.locator('#vitals')).toBeVisible();
  await expect(page.locator('#options')).toBeHidden();
});

test('Aplicación instalable, caché y lectura sin red', async ({page,context})=>{
  await page.goto('/');
  const manifest = await (await page.request.get('/manifest.webmanifest')).json();
  expect(manifest.icons.map((icon:{sizes:string})=>icon.sizes)).toEqual(['192x192','512x512']);
  await page.waitForFunction(()=>!!navigator.serviceWorker.controller,null,{timeout:10000});
  const origins = await page.evaluate(async()=> {
    const cache=await caches.open((await caches.keys())[0]);
    return (await cache.keys()).every(r=>new URL(r.url).origin===location.origin);
  });
  expect(origins).toBeTruthy();
  await context.setOffline(true);
  try {
    await page.reload();
    await expect.poll(() => page.locator('#perfil img').evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
    await page.locator('nav [data-cmd=projects]').click();
    await expect(page.locator('#projects')).toBeVisible();
    await page.goto('/privacidad/');
    await expect(page.locator('h1')).toHaveText('Privacidad');
  } finally { await context.setOffline(false); }
});

test('Alto contraste y texto ampliado',async({page})=>{
  await page.setViewportSize({width:320,height:750});
  await page.emulateMedia({forcedColors:'active',reducedMotion:'reduce'});
  await page.goto('/');
  await page.evaluate(()=>{document.documentElement.style.fontSize='200%'});
  for (const cmd of ['whoami','projects','neofetch','contact','stack','help','experiencia']) {
    await page.locator('#command').fill(cmd);
    await page.locator('#command').press('Enter');
    expect(await page.locator('main').evaluate(el=>el.scrollWidth<=el.clientWidth+1),cmd).toBeTruthy();
  }
});
