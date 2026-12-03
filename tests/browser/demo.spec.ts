import { test, expect } from '@playwright/test';

test('demo isolates services and handles duplicates and uncertain replies', async ({ page }) => {
  const external: string[] = [];
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.route('**/*', route => {
    if (new URL(route.request().url()).hostname === '127.0.0.1') return route.continue();
    external.push(route.request().url()); return route.abort();
  });
  await page.goto('/demo');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Del primer contacto');
  await page.getByRole('button', { name: 'Guardar contacto de prueba' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Contacto de prueba guardado' })).toBeVisible();
  await page.getByRole('button', { name: 'Guardar contacto de prueba' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Este contacto ya está guardado' })).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'Consultas ficticias' }).getByRole('button')).toHaveCount(3);
  await page.getByLabel('Resultado a simular').selectOption('uncertain');
  await page.getByRole('button', { name: 'Simular respuesta', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Reenvío bloqueado' })).toBeDisabled();
  await page.getByRole('button', { name: 'Simular que se verificó el fallo' }).click();
  await page.getByLabel('Resultado a simular').selectOption('success');
  await page.getByRole('button', { name: 'Simular respuesta', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Respuesta registrada' })).toBeDisabled();
  await page.getByRole('button', { name: 'Preparar enlace de ejemplo' }).click();
  await page.getByRole('button', { name: 'Abrir vista previa' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Vista previa simulada' })).toBeVisible();
  expect(external).toEqual([]); expect(errors).toEqual([]);
  await page.reload();
  await expect(page.getByRole('navigation', { name: 'Consultas ficticias' }).getByRole('button')).toHaveCount(2);
});

test('demo fits mobile and supports keyboard navigation', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/demo');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Saltar al contenido' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: 'Bandeja de consultas' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.screenshot({ path: 'test-results/demo-mobile.png', fullPage: true });
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.screenshot({ path: 'test-results/demo-desktop.png', fullPage: true });
});
