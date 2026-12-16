import { test, expect } from '@playwright/test';

test('Recupera fuentes, abre el documento y se abstiene sin evidencia', async ({ page }) => {
  await page.goto('./');
  await expect(page.locator('.document-row')).toHaveCount(6);
  await page.getByRole('button', { name: '¿Hasta cuándo puedo cancelar una reserva?' }).click();
  await page.getByRole('button', { name: 'Consultar', exact: true }).click();
  await expect(page.locator('#answer-kind')).toHaveText('Solo recuperación');
  await expect(page.locator('#matches')).toContainText('dos horas antes');
  await page.locator('.match-title button').first().click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await expect(page.locator('#document-text')).toContainText('cancelación tardía');
  await page.getByRole('button', { name: 'Cerrar', exact: true }).click();
  await page.getByLabel('Tu pregunta').fill('¿Quién ganó el mundial de fútbol?');
  await page.getByRole('button', { name: 'Consultar', exact: true }).click();
  await expect(page.locator('#answer-kind')).toHaveText('Sin evidencia');
  await expect(page.locator('#answer')).toContainText('No encuentro esa información');
});

test('Añade texto seguro y persiste la biblioteca al recargar', async ({ page }) => {
  await page.goto('./');
  await page.locator('#upload').setInputFiles({ name: 'taller.md', mimeType: 'text/markdown', buffer: Buffer.from('El taller de cerámica comienza a las 17:30. <img src=x onerror=alert(1)>') });
  await expect(page.locator('.document-row')).toHaveCount(7);
  await page.reload();
  await expect(page.locator('.document-row')).toHaveCount(7);
  await page.getByLabel('Tu pregunta').fill('¿A qué hora comienza el taller de cerámica?');
  await page.getByRole('button', { name: 'Consultar', exact: true }).click();
  await expect(page.locator('#matches')).toContainText('17:30');
  await expect(page.locator('#matches img')).toHaveCount(0);
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Exportar biblioteca' }).click();
  expect((await download).suggestedFilename()).toBe('margen-biblioteca.json');
});

test('La biblioteca vacía sigue vacía tras recargar y la copia se valida', async ({ page }) => {
  await page.goto('./');
  page.on('dialog', dialog => dialog.accept());
  await page.locator('#import').setInputFiles({ name: 'empty.json', mimeType: 'application/json', buffer: Buffer.from('[]') });
  await expect(page.locator('.document-row')).toHaveCount(0);
  await page.reload();
  await expect(page.locator('.document-row')).toHaveCount(0);
  await page.locator('#import').setInputFiles({ name: 'bad.json', mimeType: 'application/json', buffer: Buffer.from('[{"id":"x"}]') });
  await expect(page.getByRole('alert')).toContainText('formato');
});

test('El diseño móvil no desborda ni tiene navegación por anclas', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('./');
  await expect(page.locator('.document-row')).toHaveCount(6);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await expect(page.locator('a[href^="#"]')).toHaveCount(0);
});
