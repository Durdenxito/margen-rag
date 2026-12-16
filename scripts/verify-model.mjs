import { chromium } from '@playwright/test';
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';

await fs.mkdir('artifacts', { recursive: true });
const browser = await chromium.launchPersistentContext('artifacts/browser-profile', { headless: true, viewport: { width: 1440, height: 1080 } });
try {
  const page = browser.pages()[0];
  await page.goto(process.env.APP_URL ?? 'http://127.0.0.1:4220');
  await page.locator('#load-model').click();
  await page.waitForFunction(() => {
    const text = document.getElementById('model-status').textContent;
    return text.includes('generación en este navegador') || text.includes('No se pudo');
  }, null, { timeout: 900000 });
  assert.match(await page.locator('#model-status').innerText(), /generación en este navegador/);
  const results = [];
  for (const [question, expected] of [
    ['¿Hasta cuándo puedo cancelar una reserva?', /dos horas|2 horas/i],
    ['¿A qué hora abre los sábados?', /0?9[:.]00|nueve/i],
  ]) {
    await page.getByLabel('Tu pregunta').fill(question);
    await page.getByRole('button', { name: 'Consultar', exact: true }).click();
    await page.waitForFunction(() => ['Generada con contexto', 'Generación interrumpida'].includes(document.getElementById('answer-kind').textContent), null, { timeout: 900000 });
    const answer = await page.locator('#answer').innerText();
    assert.equal(await page.locator('#answer-kind').innerText(), 'Generada con contexto');
    assert.match(answer, expected);
    results.push({ question, answer, time: await page.locator('#query-status').innerText() });
  }
  await fs.writeFile('artifacts/model-validation.json', JSON.stringify(results, null, 2));
  console.log(JSON.stringify(results, null, 2));
} finally {
  await browser.close();
}
