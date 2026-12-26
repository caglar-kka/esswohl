import { expect, test, type Page } from '@playwright/test';

/** Keine kaputten Werte und nichts, was seitlich übersteht, auf schmalen Handys */
async function pruefe(page: Page, wo: string): Promise<void> {
  for (const width of [320, 390]) {
    await page.setViewportSize({ width, height: 800 });
    const ergebnis = await page.evaluate(() => {
      const offen = document.querySelector<HTMLDialogElement>('#dlg[open]');
      const wurzeln = [document.documentElement, ...(offen ? [offen] : [])];
      return {
        text: document.body.innerText,
        breit: wurzeln.some((e) => e.scrollWidth > e.clientWidth + 1),
      };
    });
    expect(ergebnis.text, `${wo} bei ${width}px`).not.toMatch(/undefined|NaN|\[object/);
    expect(ergebnis.breit, `${wo} läuft bei ${width}px seitlich über`).toBe(false);
  }
}

test('Diabetes-Bereich, Ess-Wissen, Bewegung und Fortschritt', async ({ page }) => {
  const fehler: string[] = [];
  page.on('pageerror', (e) => fehler.push(e.message));
  page.on('console', (m) => m.type() === 'error' && fehler.push(m.text()));
  const knopf = (name: string | RegExp, exact = false) => page.getByRole('button', { name, exact });
  const weiter = () => knopf('Weiter').click();
  const zurueck = () => knopf('Zurück', true).click();
  const schliessen = () => knopf('Schließen').first().click();
  const dialog = page.getByRole('dialog');

  await page.goto('/');
  await knopf('Los geht’s').click();
  await knopf(/^Abnehmen/).click();
  await page.getByLabel('Ich habe Diabetes.').check();
  await knopf('Typ 2').click();
  await knopf('Nein', true).click();
  await weiter();
  await knopf('Frau').click();
  await page.getByLabel(/^Alter/).fill('45');
  await page.getByLabel(/^Größe/).fill('165');
  await page.getByLabel(/^Gewicht/).fill('85');
  await weiter();
  await knopf(/Teils sitzen/).click();
  await weiter();
  await weiter();
  await weiter();
  await weiter();
  await knopf('Zu meinem Tag').click();

  await knopf(/Dein Diabetes-Bereich/).click();
  await expect(page.getByRole('heading', { name: 'Diabetes', exact: true })).toBeVisible();
  await expect(page.locator('#app [data-a=open]').first()).toBeVisible();
  await pruefe(page, 'Diabetes, Essen');
  await knopf('Snacks', true).click();
  await pruefe(page, 'Diabetes, Snacks');
  await knopf('Trinken', true).click();
  await expect(page.getByText('Gegen den Durst')).toBeVisible();
  await pruefe(page, 'Diabetes, Getränke');
  await knopf('Wissen', true).click();
  await page.getByText('Unterzucker: Was tun?').click();
  await expect(page.getByText('Bewusstlos oder Krampfanfall? Sofort 112 anrufen.')).toBeVisible();
  await pruefe(page, 'Diabetes, Wissen');
  await zurueck();

  await knopf('Alle Themen und Nährwerte').click();
  await page.getByLabel('Was möchtest du wissen?').fill('Kaloriendefizit');
  await page.getByText('Was bedeutet Kaloriendefizit?').click();
  await expect(page.getByText('Defizit heißt: Es fehlt etwas.')).toBeVisible();
  await pruefe(page, 'Ess-Wissen, Artikel');
  await knopf('Nährwerte', true).click();
  await expect(page.getByText('10.25826/Data20251217-134202-0')).toBeVisible();
  await knopf('Viel Eiweiß').click();
  await page.getByLabel('Lebensmittel suchen').fill('Kartoffel');
  await expect(page.locator('#ft [data-a=food]').first()).toBeVisible();
  await pruefe(page, 'Ess-Wissen, Nährwerte');
  await zurueck();

  await knopf(/^Bewegung/).click();
  await knopf('+ 10 Min. gegangen').click();
  await expect(page.getByText('10 Minuten, etwa')).toBeVisible();
  await page.locator('[data-a=sport]').click();
  await dialog.getByLabel('Sportart suchen').fill('Schwimmen');
  await dialog.locator('#h-sport [data-a=sp]').first().click();
  // Schutz gegen Doppeltipps: Playwright tippt schneller als ein Mensch
  await page.waitForTimeout(400);
  await dialog.getByRole('button', { name: 'Eintragen', exact: true }).click();
  await expect(page.locator('#app .item b').filter({ hasText: 'Schwimmen' })).toBeVisible();
  await page.getByText('Plan anpassen').click();
  await knopf('4', true).click();
  await expect(page.getByText('an 4 Tagen', { exact: false }).first()).toBeVisible();
  await pruefe(page, 'Bewegung');
  await knopf('Schritte heute').click();
  await dialog.locator('#st').fill('4.200');
  // Schutz gegen Doppeltipps: an derselben Stelle tippt Playwright schneller als ein Mensch
  await page.waitForTimeout(400);
  await dialog.getByRole('button', { name: 'Speichern' }).click();
  await expect(knopf('Schritte heute')).toContainText('4.200');
  await page.locator('[data-a=ex]').first().click();
  await expect(dialog.getByText('Leichter:')).toBeVisible();
  await pruefe(page, 'Übung');
  await dialog.getByRole('button', { name: 'Alle 5 Übungen starten' }).click();
  await dialog.getByRole('button', { name: 'Überspringen' }).click();
  await expect(dialog.getByText('Kurze Pause')).toBeVisible();
  await pruefe(page, 'Übungsuhr');
  await schliessen();
  await zurueck();

  await knopf(/Dein Fortschritt/).click();
  await expect(page.getByRole('heading', { name: 'Woche für Woche' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Dein Ziel' })).toBeVisible();
  await pruefe(page, 'Fortschritt');
  await zurueck();

  // Typ 1: keine berechneten Ziele mehr
  await knopf('Mein Plan').click();
  await dialog.getByRole('button', { name: 'Diabetes-Angaben ändern' }).click();
  await knopf('Typ 1').click();
  await knopf(/^(Speichern|Fertig|Übernehmen)$/).click();
  if (await dialog.isVisible()) await schliessen();
  const ohneZiel = async (wo: string) => {
    await expect(page.locator('#app'), wo).not.toContainText(/geplant etwa|von [\d.]+ kcal|Tagesziel|kcal am Tag|Dein Ziel/);
    await pruefe(page, wo);
  };
  await ohneZiel('Start ohne Ziele');
  await knopf('Unterzucker? Das jetzt tun').click();
  await expect(dialog.getByRole('link', { name: '112 anrufen' })).toBeVisible();
  await pruefe(page, 'Unterzucker-Hilfe');
  await schliessen();
  await knopf('Getränke für dich ansehen').click();
  await ohneZiel('Getränke');
  await knopf('Essen', true).click();
  await expect(page.getByText('Die Portionen sind nur Beispiele.')).toBeVisible();
  await ohneZiel('Diabetes-Essen');
  await zurueck();
  await knopf(/Dein Fortschritt/).click();
  await ohneZiel('Fortschritt ohne Ziele');
  await zurueck();
  await knopf(/^Bewegung/).click();
  await expect(page.getByText('Bewegung kann Unterzucker auslösen', { exact: false })).toBeVisible();
  await ohneZiel('Bewegung ohne Ziele');

  expect(fehler).toEqual([]);
});
