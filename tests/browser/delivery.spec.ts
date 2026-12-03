import { test, expect, type Page } from '@playwright/test';

const admin = { id: '00000000-0000-4000-8000-000000000001', email: 'regression@example.invalid', app_metadata: { role: 'admin' }, aud: 'authenticated' };
const fixture = () => ({ id: '00000000-0000-4000-8000-000000000002', name: 'Regression fixture', email: 'regression@example.invalid', message: 'Consulta de prueba', project_type: 'Comercial', created_at: new Date().toISOString(), replied: false, reply_state: 'idle', reply_attempt: '', reply_text: '', attachment_name: 'cotizacion.pdf', attachment_path: 'contact/00000000-0000-4000-8000-000000000002/00000000-0000-4000-8000-000000000002.pdf' });

async function setup(page: Page, options: { authenticated?: boolean; failMail?: boolean; failFinish?: boolean } = {}) {
  const state = { message: fixture(), emails: [] as Record<string, unknown>[], contacts: [] as Record<string, unknown>[], expirations: [] as number[], claims: 0 };
  if (options.authenticated) await page.addInitScript(user => {
    localStorage.setItem('sb-visualnet-test-auth-token', JSON.stringify({ access_token: 'test-token', refresh_token: 'test-refresh', expires_at: Math.floor(Date.now()/1000)+3600, user }));
  }, admin);
  // All external requests are intercepted. No real email or production data is touched.
  await page.route('**/*', async route => {
    const request = route.request(); const url = new URL(request.url());
    if (url.hostname === '127.0.0.1') return route.continue();
    if (url.hostname === 'api.emailjs.com') {
      state.emails.push(request.postDataJSON());
      return route.fulfill({ status: options.failMail ? 500 : 200, body: options.failMail ? 'Simulated failure' : 'OK' });
    }
    if (url.hostname !== 'visualnet-test.supabase.co') return route.abort();
    const json = (data: unknown, status = 200) => route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(data) });
    if (url.pathname === '/auth/v1/user') return json(admin);
    if (url.pathname === '/rest/v1/contact_messages') {
      if (request.method() === 'POST') {
        const data = request.postDataJSON()[0];
        const duplicate = state.contacts.some(c => c.request_id === data.request_id);
        state.contacts.push(data);
        return duplicate ? json({ code: '23505', message: 'duplicate' }, 409) : route.fulfill({ status: 201, body: '' });
      }
      return json([state.message]);
    }
    if (url.pathname.endsWith('/rpc/begin_reply')) {
      state.claims++;
      if (state.message.reply_state !== 'idle') return json(false);
      const data = request.postDataJSON();
      Object.assign(state.message, { reply_state: 'sending', reply_attempt: data.p_attempt, reply_text: data.p_text });
      return json(true);
    }
    if (url.pathname.endsWith('/rpc/finish_reply')) {
      if (options.failFinish) return json({ message: 'Simulated database outage' }, 503);
      const sent = request.postDataJSON().p_sent;
      Object.assign(state.message, { reply_state: sent ? 'sent' : 'uncertain', replied: sent });
      return json(true);
    }
    if (url.pathname.startsWith('/storage/v1/object/sign/')) {
      state.expirations.push(request.postDataJSON().expiresIn);
      return json({ signedURL: '/object/sign/cotizaciones/fixture.pdf?token=test-only' });
    }
    if (url.pathname.startsWith('/storage/v1/object/')) return json({ Key: 'cotizaciones/test.pdf' });
    return json([]);
  });
  page.on('dialog', dialog => dialog.accept());
  return state;
}

test('contact retry after reload retains identity and does not notify twice', async ({ page }) => {
  const state = await setup(page, { failMail: true });
  const fill = async () => {
    await page.locator('input[name=name]').fill('Regression fixture');
    await page.locator('input[name=email]').fill('regression@example.invalid');
    await page.locator('textarea[name=message]').fill('Consulta de prueba');
    await page.getByRole('button', { name: 'Enviar', exact: true }).click();
  };
  await page.goto('/contacto'); await fill();
  await expect(page.getByRole('status')).toContainText('Tu mensaje está guardado');
  await page.reload(); await fill();
  await expect(page.getByRole('status')).toContainText('Tu mensaje está guardado');
  expect(state.contacts).toHaveLength(2);
  expect(state.contacts[0].request_id).toBe(state.contacts[1].request_id);
  expect(state.emails).toHaveLength(1);
});

test('reply has expiring private attachment and stays locked after database failure', async ({ page }) => {
  const state = await setup(page, { authenticated: true, failFinish: true });
  await page.goto('/admin/mensajes');
  await page.getByRole('button', { name: 'Responder', exact: true }).click();
  await page.getByPlaceholder('Escribe tu respuesta aquí...').fill('Respuesta de prueba');
  await page.locator('input[type=file]').setInputFiles({ name: 'cotizacion.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4 test') });
  await page.getByRole('button', { name: 'Enviar Respuesta', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Responder', exact: true })).toBeDisabled();
  await page.reload();
  await expect(page.getByRole('button', { name: 'Responder', exact: true })).toBeDisabled();
  expect(state.emails).toHaveLength(1); expect(state.claims).toBe(1);
  expect(state.expirations).toEqual([604800]);
  expect(JSON.stringify(state.emails[0])).toContain('7 días');
  expect(state.message.reply_state).toBe('sending');
});

test('admin generates a five-minute link on demand and renews after expiry', async ({ page }) => {
  const state = await setup(page, { authenticated: true });
  await page.goto('/admin/mensajes');
  expect(state.expirations).toHaveLength(0);
  await page.getByRole('button', { name: 'Preparar enlace: cotizacion.pdf' }).click();
  await expect(page.getByRole('link', { name: /Abrir archivo/ })).toHaveAttribute('href', /token=test-only/);
  await page.clock.install(); await page.clock.fastForward(301000);
  await page.getByRole('link', { name: /Abrir archivo/ }).click();
  await expect(page.getByRole('alert')).toContainText('El enlace venció');
  await page.getByRole('button', { name: 'Preparar enlace: cotizacion.pdf' }).click();
  await expect(page.getByRole('link', { name: /Abrir archivo/ })).toBeVisible();
  expect(state.expirations).toEqual([300,300]);
});

test('anonymous visitors cannot open messages', async ({ page }) => {
  await setup(page); await page.goto('/admin/mensajes');
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByText('Regression fixture')).toHaveCount(0);
});

test('message markup is rendered as text and cannot execute scripts', async ({ page }) => {
  const state = await setup(page, { authenticated: true });
  state.message.name = '<img src=x onerror="window.__securityProbe=1">';
  state.message.message = '<svg onload="window.__securityProbe=1"></svg>';
  await page.goto('/admin/mensajes');
  await expect(page.getByText(state.message.name, { exact: true })).toBeVisible();
  await expect(page.getByText(state.message.message, { exact: true })).toBeVisible();
  await expect(page.locator('img[src="x"], svg[onload]')).toHaveCount(0);
  expect(await page.evaluate(() => Object.prototype.hasOwnProperty.call(window, '__securityProbe'))).toBe(false);
});
