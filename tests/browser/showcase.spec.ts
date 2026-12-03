import { test, expect, type Page } from '@playwright/test';

async function isolate(page: Page) {
  const external: string[] = [];
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.route('**/*', route => {
    if (new URL(route.request().url()).hostname === '127.0.0.1') return route.continue();
    external.push(route.request().url()); return route.abort();
  });
  page.on('dialog', dialog => dialog.accept());
  return { external, errors };
}

test('real project screens create, edit and publish only in local showcase memory', async ({ page, baseURL }) => {
  const signals = await isolate(page);
  await page.goto('/explorar/admin');
  await expect(page.getByRole('heading', { name: 'Dashboard', exact: true })).toBeVisible();
  await page.getByRole('link', { name: 'Proyectos', exact: true }).click();
  await page.getByRole('link', { name: 'Nuevo Proyecto' }).click();
  await page.getByLabel('Título del Proyecto *').fill('Proyecto de prueba');
  await page.getByLabel('Cliente *').fill('Cliente ficticio');
  await page.getByLabel('URL de Imagen *').fill(baseURL + '/tour/2.webp');
  await page.getByLabel('Tipo de Cable *').fill('Cat6A');
  await page.getByLabel('Descripción *').fill('Proyecto creado solo en la memoria del recorrido.');
  await page.getByRole('button', { name: 'Crear Proyecto', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Proyecto de prueba', exact: true })).toBeVisible();
  await page.getByRole('link', { name: 'Editar', exact: true }).first().click();
  await page.getByLabel('Título del Proyecto *').fill('Proyecto actualizado');
  await page.getByRole('button', { name: 'Actualizar', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Proyecto actualizado' })).toBeVisible();
  await page.getByRole('navigation', { name: 'Recorrido del producto' }).getByRole('link', { name: 'Sitio', exact: true }).click();
  await page.locator('header').getByRole('link', { name: 'Portafolio', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Proyecto actualizado' })).toBeVisible();
  await page.getByRole('button', { name: 'Educación', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Proyecto actualizado' })).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Proyecto actualizado' })).toHaveCount(0);
  expect(signals.external).toEqual([]); expect(signals.errors).toEqual([]);
  await page.goto('/admin');
  await expect(page).toHaveURL(/\/login$/);
});

test('real contact and reply screens are connected without email or production requests', async ({ page }) => {
  const signals = await isolate(page);
  await page.goto('/explorar/contacto');
  await page.getByLabel('Nombre *', { exact: true }).fill('Consulta de prueba');
  await page.getByLabel('Email *', { exact: true }).fill('test@example.invalid');
  await page.getByLabel('Mensaje *', { exact: true }).fill('Consulta ficticia para probar el panel.');
  await page.getByRole('button', { name: 'Enviar', exact: true }).click();
  await expect(page.getByText('¡Mensaje enviado con éxito!')).toBeVisible();
  await page.getByRole('navigation', { name: 'Recorrido del producto' }).getByRole('link', { name: 'Consultas' }).click();
  await expect(page.getByRole('heading', { name: 'Consulta de prueba', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Responder', exact: true }).first().click();
  await page.getByPlaceholder('Escribe tu respuesta aquí...').fill('Gracias. Esta respuesta es solo un ejemplo.');
  await page.getByRole('button', { name: 'Enviar Respuesta', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Responder', exact: true }).first()).toBeDisabled();
  await page.getByRole('button', { name: 'Preparar enlace: Plano de ejemplo.pdf' }).click();
  await expect(page.getByRole('link', { name: /Abrir archivo/ })).toHaveAttribute('href', '/sample-quote.txt');
  expect(signals.external).toEqual([]); expect(signals.errors).toEqual([]);
  await page.screenshot({ path: 'test-results/product-messages.png', fullPage: true });
});

test('mobile panel and tour remain usable without external assets', async ({ page }) => {
  const signals = await isolate(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/explorar/admin');
  await page.getByRole('button', { name: 'Abrir navegación' }).click();
  await page.getByRole('link', { name: 'Proyectos', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Gestión de Proyectos' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Abrir navegación' })).toHaveAttribute('aria-expanded', 'false');
  await expect(page.locator('aside.fixed')).toHaveCSS('visibility', 'hidden');
  const header = await page.locator('header').boundingBox();
  const title = await page.getByRole('heading', { name: 'Gestión de Proyectos' }).boundingBox();
  expect(title!.y).toBeGreaterThanOrEqual(header!.y + header!.height);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.screenshot({ path: 'test-results/product-mobile.png', fullPage: true });
  await page.getByRole('navigation', { name: 'Recorrido del producto' }).getByRole('link', { name: 'Sitio', exact: true }).click();
  await page.locator('header').getByRole('button', { name: 'Abrir menú' }).click();
  await page.locator('header').getByRole('link', { name: 'Tour Virtual', exact: true }).last().click();
  await expect(page.getByRole('heading', { name: 'Tour Virtual Interactivo' })).toBeVisible();
  await expect(page.locator('main img').last()).toBeVisible();
  await expect.poll(() => page.locator('main img').evaluateAll(images => images.every(image => (image as HTMLImageElement).complete && (image as HTMLImageElement).naturalWidth > 0))).toBe(true);
  expect(signals.external).toEqual([]); expect(signals.errors).toEqual([]);
});

test('public catalog remains useful when its service is unavailable', async ({ page }) => {
  await page.route('https://visualnet-test.supabase.co/rest/v1/projects*', route => route.fulfill({ status: 503, contentType: 'application/json', body: JSON.stringify({ message: 'Service unavailable' }) }));
  await page.goto('/portafolio');
  await expect(page.getByRole('status').filter({ hasText: 'última versión pública guardada' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Edificio Residencial Torres del Mar' })).toBeVisible();
  await page.getByRole('button', { name: 'Comercial', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Oficinas Corporativas TechHub' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Edificio Residencial Torres del Mar' })).toHaveCount(0);
});
