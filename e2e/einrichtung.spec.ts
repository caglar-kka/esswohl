import { neuLaden } from './hilfen';
import { expect, test } from '@playwright/test';

// Nur diese eine Funktion aus Node; dafür kein eigenes Typpaket
declare const Buffer: { from(text: string): Uint8Array<ArrayBuffer> };

test('Einrichtung mit Diabetes Typ 2 bleibt erhalten, Sicherung geht hin und zurück', async ({ page }) => {
  const fehler: string[] = [];
  page.on('pageerror', (e) => fehler.push(e.message));
  page.on('console', (m) => m.type() === 'error' && fehler.push(m.text()));
  const weiter = () => page.getByRole('button', { name: 'Weiter' }).click();
  const dialog = page.getByRole('dialog');

  await page.goto('/');
  await page.getByRole('button', { name: 'Los geht’s' }).click();

  await page.getByRole('button', { name: /^Abnehmen/ }).click();
  await page.getByLabel('Ich habe Diabetes.').check();
  await weiter();
  await expect(page.getByRole('alert').filter({ hasText: 'welchen Diabetes' })).toBeVisible();
  await page.getByRole('button', { name: 'Typ 2' }).click();
  await page.getByRole('button', { name: 'Nein', exact: true }).click();
  await weiter();

  await page.getByRole('button', { name: 'Frau' }).click();
  await page.getByLabel(/^Alter/).fill('45');
  await page.getByLabel(/^Größe/).fill('1,65');
  await page.getByLabel(/^Gewicht/).fill('85');
  await weiter();

  await page.getByRole('button', { name: /Teils sitzen/ }).click();
  await weiter();
  await expect(page.getByRole('heading', { name: 'Dein Wunschgewicht' })).toBeVisible();
  await weiter();
  await page.getByLabel(/besonders gern/).fill('Laks');
  await page.locator('#h-like button').first().click();
  await weiter();
  await expect(page.getByRole('heading', { name: 'Was geht gar nicht?' })).toBeVisible();
  await weiter();
  await expect(page.getByText('Auf Diabetes eingestellt (Typ 2)')).toBeVisible();
  await page.getByRole('button', { name: 'Zu meinem Tag' }).click();
  await expect(page.getByRole('heading', { name: 'Dein Tag' })).toBeVisible();

  await neuLaden(page);
  await expect(page.getByRole('heading', { name: 'Dein Tag' })).toBeVisible();
  await page.getByRole('button', { name: 'Mein Plan' }).click();
  await expect(dialog.getByText('Auf Diabetes eingestellt (Typ 2)')).toBeVisible();

  // Ändern und abbrechen führt dorthin zurück, wo man herkam
  await dialog.getByRole('button', { name: 'Alter, Größe, Gewicht' }).click();
  await expect(page.getByLabel(/^Größe/)).toHaveValue('165');
  await page.getByLabel(/^Gewicht/).fill('90');
  await page.getByRole('button', { name: 'Abbrechen' }).last().click();
  await expect(dialog).toBeVisible();

  await dialog.getByText('Meine Daten und Sicherung').click();
  const download = page.waitForEvent('download');
  await dialog.getByRole('button', { name: 'Sicherung speichern' }).click();
  const datei = await (await download).path();

  await dialog.getByRole('button', { name: 'Alles löschen' }).click();
  await dialog.getByRole('button', { name: 'Ja, alles löschen' }).click();
  await expect(page.getByRole('button', { name: 'Los geht’s' })).toBeVisible();

  // Schutz gegen Doppeltipps: an derselben Stelle tippt Playwright schneller als ein Mensch
  await page.waitForTimeout(400);
  await page.locator('#datei').setInputFiles({ name: 'kaputt.json', mimeType: 'application/json', buffer: Buffer.from('{') });
  await expect(dialog.getByText('keine Sicherung')).toBeVisible();
  await dialog.getByRole('button', { name: 'Schließen' }).last().click();
  await page.locator('#datei').setInputFiles(datei);
  await dialog.getByRole('button', { name: 'Ja, ersetzen' }).click();
  await expect(page.getByRole('heading', { name: 'Dein Tag' })).toBeVisible();
  await neuLaden(page);
  await page.getByRole('button', { name: 'Mein Plan' }).click();
  await expect(dialog.getByText('Auf Diabetes eingestellt (Typ 2)')).toBeVisible();

  expect(fehler).toEqual([]);
});
