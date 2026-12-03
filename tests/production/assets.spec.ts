import { test, expect } from '@playwright/test';

test('production demo loads its styles on direct visit and reload', async ({ page }) => {
  for (let visit = 0; visit < 2; visit++) {
    if (visit === 0) await page.goto('/demo'); else await page.reload();
    const title = page.getByRole('heading', { level: 1 });
    await expect(title).toBeVisible();
    await expect(title).toHaveCSS('font-size', '64px');
    await expect(page.locator('.demo-inbox')).toHaveCSS('display', 'grid');
    await expect(page.locator('.vn-demo')).toHaveCSS('background-color', 'rgb(245, 248, 247)');
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.locator('.demo-inbox')).toHaveCSS('grid-template-columns', '348px');
  await expect(page.getByRole('heading', { level: 1 })).toHaveCSS('font-size', '36px');
});

test('brand assets are available locally without Supabase', async ({ page, request }) => {
  const response = await request.get('/logo.png');
  expect(response.status()).toBe(200);
  expect(response.headers()['content-type']).toContain('image/png');
  await page.goto('/demo');
  await page.evaluate(() => {
    const image = document.createElement('img'); image.id = 'brand-probe'; image.src = '/logo.png'; document.body.append(image);
  });
  await expect.poll(() => page.locator('#brand-probe').evaluate(e => (e as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
});

test('complete product showcase runs without production configuration', async ({ page }) => {
  const services: string[] = [];
  page.on('request', request => { if (new URL(request.url()).hostname !== '127.0.0.1') services.push(request.url()); });
  await page.goto('/explorar/admin');
  await expect(page.getByRole('heading', { name: 'Dashboard', exact: true })).toBeVisible();
  await expect(page.getByRole('complementary', { name: 'Entorno de ejemplo' })).toHaveCSS('position', 'fixed');
  await page.getByRole('link', { name: 'Proyectos', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Red de oficina Horizonte' })).toBeVisible();
  await expect.poll(() => page.locator('main img').evaluateAll(images => images.every(image => (image as HTMLImageElement).complete && (image as HTMLImageElement).naturalWidth > 0))).toBe(true);
  expect(services).toEqual([]);
});
