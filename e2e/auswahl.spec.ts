import { neuLaden } from './hilfen';
import { expect, test } from '@playwright/test';

test('Zutatenauswahl, Mahlzeit aus dem Plus-Fenster und Rückgängig', async ({ page }) => {
  const fehler: string[] = [];
  page.on('pageerror', (e) => fehler.push(e.message));
  page.on('console', (m) => m.type() === 'error' && fehler.push(m.text()));
  const knopf = (name: string | RegExp, exact = false) => page.getByRole('button', { name, exact });
  const weiter = () => knopf('Weiter').click();
  const dialog = page.getByRole('dialog');
  const toast = page.locator('#toast');
  const rueckgaengig = () => toast.getByRole('button', { name: 'Rückgängig' }).click();
  const gewaehlt = page.locator('.pick button[aria-pressed=true]');
  const antippen = () => page.locator('.pick button[aria-pressed=false]').first().click();

  await page.clock.install({ time: new Date('2026-01-05T08:00:00') });
  await page.goto('/');
  await knopf('Los geht’s').click();
  await knopf(/^Abnehmen/).click();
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

  // Aus dem Plus-Fenster für das Abendessen kochen: beim Gericht ist „Abend“ gewählt, obwohl es morgens ist
  await page.locator('[data-a=add][data-s=ab]').click();
  await dialog.locator('[data-a=tomix]').click();
  await antippen();
  await antippen();
  await expect(gewaehlt).toHaveCount(2);
  await knopf('Rezepte finden').click();
  await page.locator('#app [data-a=open]').first().click();
  await expect(dialog.locator('[data-a=ds][aria-pressed=true]')).toHaveText('Abend');
  await dialog.getByRole('button', { name: 'Schließen' }).click();

  // Zurück behält die Markierungen; „Alle entfernen“ steht oben und lässt sich zurücknehmen
  await knopf('Zurück zu den Zutaten').click();
  await expect(gewaehlt).toHaveCount(2);
  await knopf('Alle entfernen').click();
  await expect(gewaehlt).toHaveCount(0);
  await rueckgaengig();
  await expect(gewaehlt).toHaveCount(2);

  // „Speichern und eintragen“ → Rückgängig bringt die Auswahl zurück
  await page.locator('[data-a=tray]').click();
  await knopf('Eigenes Rezept').click();
  await knopf('Speichern und eintragen').click();
  await dialog.locator('[data-a=savemix]').click();
  await rueckgaengig();
  await page.locator('[data-a=kochen]').click();
  await expect(gewaehlt).toHaveCount(2);

  // Dasselbe beim geänderten Rezept: die Bearbeitung ist wieder da
  await knopf('Rezepte finden').click();
  await page.locator('#app [data-a=open]').first().click();
  await dialog.getByRole('button', { name: 'Rezept ändern' }).click();
  await page.locator('[data-a=mixweg]').first().click();
  const werte = page.locator('.werte');
  const stand = await werte.innerText();
  await knopf('Speichern und eintragen').click();
  await dialog.locator('[data-a=rzfertig]').click();
  await rueckgaengig();
  await expect(werte).toHaveText(stand, { useInnerText: true });

  // Am nächsten Tag ist die Auswahl leer
  await page.clock.setSystemTime(new Date('2026-01-06T08:00:00'));
  await neuLaden(page);
  await page.locator('[data-a=kochen]').click();
  await expect(page.getByRole('heading', { name: 'Was hast du zu Hause?' })).toBeVisible();
  await page.locator('[data-a=mk][data-v=teller]').click();
  await expect(gewaehlt).toHaveCount(0);

  expect(fehler).toEqual([]);
});
