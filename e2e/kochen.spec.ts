import { neuLaden } from './hilfen';
import { expect, test, type Page } from '@playwright/test';

/** Kein kaputter Text und nichts, das seitlich über den Rand läuft */
async function pruefeAnsicht(page: Page, name: string): Promise<void> {
  for (const breite of [320, 390]) {
    await page.setViewportSize({ width: breite, height: 844 });
    await expect(page.locator('#app')).not.toContainText(/undefined|NaN|\[object/);
    const ueber = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(ueber, `${name} in ${breite} px`).toBeLessThanOrEqual(0);
  }
  await page.screenshot({ path: test.info().outputPath(`${name}.png`) });
}

test('kochen, Woche tauschen und Einkauf bleiben erhalten', async ({ page }) => {
  const fehler: string[] = [];
  page.on('pageerror', (e) => fehler.push(e.message));
  page.on('console', (m) => m.type() === 'error' && fehler.push(m.text()));
  const knopf = (name: string | RegExp, exact = false) => page.getByRole('button', { name, exact });
  const weiter = () => knopf('Weiter').click();
  const dialog = page.getByRole('dialog');
  const reiter = (name: string) => page.locator('[data-a=tab]').filter({ hasText: name }).click();

  await page.goto('/');
  await knopf('Los geht’s').click();
  await knopf(/^Abnehmen/).click();
  await page.getByLabel('Ich habe Diabetes.').check();
  await knopf('Typ 2', true).click();
  await knopf('Nein', true).click();
  await weiter();
  await knopf('Frau').click();
  await page.getByLabel(/^Alter/).fill('40');
  await page.getByLabel(/^Größe/).fill('168');
  await page.getByLabel(/^Gewicht/).fill('85');
  await weiter();
  await knopf(/Teils sitzen/).click();
  await weiter();
  await weiter();
  await weiter();
  await weiter();
  await knopf('Zu meinem Tag').click();

  await knopf('Vorschläge', true).click();
  await pruefeAnsicht(page, 'shakes');
  await reiter('Essen');
  await pruefeAnsicht(page, 'essen');

  await reiter('Kochen');
  await page.locator('[data-a=mk][data-v=teller]').click();
  for (const kategorie of ['Gemüse', 'Eiweiß']) {
    await page.locator('[data-a=cat]').filter({ hasText: kategorie }).click();
    const kacheln = page.locator('.pick button[aria-pressed=false]');
    await kacheln.first().click();
    if (kategorie === 'Gemüse') await kacheln.first().click();
  }
  await expect(page.locator('.tray')).toContainText('3 Zutaten');
  await pruefeAnsicht(page, 'kochen');
  await knopf('Rezepte finden').click();
  await pruefeAnsicht(page, 'rezepte');
  await page.locator('[data-a=open]').first().click();
  await dialog.locator('[data-a=log]').click();
  await expect(page.locator('#toast')).toContainText('eingetragen');

  await knopf('Zurück zu den Zutaten').click();
  await expect(page.getByRole('heading', { name: 'Was hast du zu Hause?' })).toBeVisible();

  await reiter('Woche');
  await pruefeAnsicht(page, 'woche');
  const tausch = page.locator('[data-a=swap]').first();
  const gericht = page.locator('.item [data-a=open]').first();
  const vorher = await gericht.innerText();
  // Schutz gegen Doppeltipps: Playwright tippt schneller als ein Mensch
  await page.waitForTimeout(400);
  await tausch.click();
  await expect(gericht).not.toHaveText(vorher, { useInnerText: true });
  await page.waitForTimeout(400);
  await page.locator('[data-a=shopweek]').click();

  await expect(page.getByRole('heading', { name: 'Einkaufsliste' })).toBeVisible();
  await pruefeAnsicht(page, 'einkauf');
  const offen = page.locator('[data-a=buy][aria-pressed=false]');
  const anzahl = await offen.count();
  expect(anzahl).toBeGreaterThan(3);
  for (let i = 0; i < anzahl; i++) {
    // Schutz gegen Doppeltipps: Playwright tippt schneller als ein Mensch
    await page.waitForTimeout(400);
    await offen.first().click();
  }
  await page.waitForTimeout(400);
  await knopf('Gekauftes als „zu Hause“ merken').click();
  await expect(page.getByText('Noch leer.')).toBeVisible();

  await neuLaden(page);
  await knopf('Einkauf', true).click();
  await expect(page.locator('[data-a=aisle][data-v=home] .cnt')).toHaveText(String(anzahl));
  await knopf('Vorschläge', true).click();
  await reiter('Woche');
  await expect(page.getByText('Steht auf der Einkaufsliste')).toBeVisible();
  await expect(page.locator('.item [data-a=open]').first()).not.toHaveText(vorher, { useInnerText: true });
  await knopf('Tagebuch', true).click();
  await expect(page.locator('[data-a=eopen]')).toHaveCount(1);

  expect(fehler).toEqual([]);
});
