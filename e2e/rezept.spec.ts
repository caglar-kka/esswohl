import { neuLaden } from './hilfen';
import { expect, test, type Page } from '@playwright/test';

/** Nichts läuft seitlich über; dazu ein Bild in 390 px */
async function pruefe(page: Page, name: string): Promise<void> {
  for (const breite of [320, 390]) {
    await page.setViewportSize({ width: breite, height: 844 });
    const breit = await page.evaluate(() => {
      const offen = document.querySelector('#dlg[open]');
      return [document.documentElement, ...(offen ? [offen] : [])].some((e) => e.scrollWidth > e.clientWidth + 1);
    });
    await expect(page.locator('#app')).not.toContainText(/undefined|NaN|\[object/);
    expect(breit, `${name} läuft bei ${breite}px seitlich über`).toBe(false);
  }
  await page.screenshot({ path: test.info().outputPath(`${name}.png`) });
}

test('Rezept ändern, als Favorit merken und wiederfinden', async ({ page }) => {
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
  await pruefe(page, 'start');

  // Eine eigene Mischung anfangen
  await knopf('Vorschläge', true).click();
  await reiter('Kochen');
  await page.locator('[data-a=mk][data-v=teller]').click();
  await page.locator('.pick button').first().click();
  await expect(page.locator('.tray')).toContainText('1 Zutat');

  await reiter('Essen');
  await pruefe(page, 'essen');
  const karte = page.locator('#app .item [data-a=open]').first();
  const name = await karte.locator('b').first().innerText();
  await karte.click();
  const zutaten = dialog.locator('[data-a=have]');
  await expect(zutaten.first()).toBeVisible();
  const original = await zutaten.allInnerTexts();
  await pruefe(page, 'gericht');

  await dialog.getByRole('button', { name: 'Rezept ändern' }).click();
  const werte = page.locator('.werte');
  await expect(werte).toContainText('Noch wie im Original.');
  const vorher = await werte.locator('.num').innerText();
  await page.locator('[data-a=mixweg]').first().click();
  await expect(page.locator('.zt')).toHaveCount(original.length - 1);
  await expect(werte).toContainText('Ohne:');
  await expect(werte.locator('.num')).not.toHaveText(vorher);
  await knopf('Zutat hinzufügen').click();
  await page.locator('[data-a=cat]').filter({ hasText: 'Gemüse' }).click();
  await page.locator('.pick button[aria-pressed=false]').first().click();
  await expect(werte).toContainText('Neu:');
  await knopf('Fertig', true).click();
  const nachher = await werte.locator('.num').innerText();
  await page.locator('.zt').first().getByRole('button', { name: / mehr$/ }).click();
  await expect(werte.locator('.num')).not.toHaveText(nachher);
  await pruefe(page, 'aendern');

  // Nach einer neuen Änderung gibt es kein altes „Rückgängig“ mehr
  const toast = page.locator('#toast');
  await page.locator('[data-a=mixweg]').last().click();
  await expect(toast.getByRole('button', { name: 'Rückgängig' })).toBeVisible();
  await page.locator('.zt').first().getByRole('button', { name: / mehr$/ }).click();
  await expect(toast).toBeHidden();

  // Verlassen ohne Speichern wirft nichts weg
  const stand = await werte.innerText();
  await page.getByRole('button', { name: 'Zurück', exact: true }).click();
  await expect(toast).toContainText('Noch nicht gespeichert');
  await toast.getByRole('button', { name: 'Weiter ändern' }).click();
  await expect(werte).toHaveText(stand, { useInnerText: true });
  await page.goBack();
  await expect(toast).toContainText('Noch nicht gespeichert');
  await page.locator('#app .item [data-a=open]').filter({ has: page.getByText(name, { exact: true }) }).first().click();
  await dialog.getByRole('button', { name: 'Rezept ändern' }).click();
  await expect(werte).toHaveText(stand, { useInnerText: true });
  await expect(knopf('Zurück zum Original')).toBeVisible();

  await knopf('Nur speichern').click();
  const meins = `${name} (meins)`.slice(-40);
  await expect(dialog.getByLabel('Name')).toHaveValue(/\(meins\)$/);
  const gespeichert = await dialog.getByLabel('Name').inputValue();
  expect(gespeichert.length).toBeLessThanOrEqual(meins.length);
  await dialog.getByRole('button', { name: 'Speichern', exact: true }).click();
  await expect(dialog.getByRole('heading', { name: gespeichert })).toBeVisible();
  await expect(dialog.getByText('Diese Anleitung gehört zum Original.')).toBeVisible();
  // Die Meldung liegt sichtbar im offenen Fenster, nicht dahinter
  await expect(dialog.locator('#toast')).toContainText('Rezept gespeichert');
  await expect(dialog.locator('#toast')).toBeVisible();
  const herz = dialog.getByRole('button', { name: `Favorit: ${gespeichert}` });
  await herz.click();
  await expect(herz).toHaveAttribute('aria-pressed', 'true');
  await pruefe(page, 'meins');
  await dialog.getByRole('button', { name: 'Schließen' }).click();

  // Das Original ist unverändert
  await page.locator('#app .item [data-a=open]').filter({ has: page.getByText(name, { exact: true }) }).first().click();
  await expect(zutaten.first()).toBeVisible();
  expect(await zutaten.allInnerTexts()).toEqual(original);
  await dialog.getByRole('button', { name: 'Schließen' }).click();

  await knopf('Deine Favoriten', true).click();
  await expect(page.getByRole('heading', { name: 'Deine Favoriten' })).toBeVisible();
  await neuLaden(page);
  await knopf('Deine Favoriten', true).click();
  await expect(page.getByRole('heading', { name: 'Von dir' })).toBeVisible();
  await expect(knopf(`Favorit: ${gespeichert}`)).toHaveAttribute('aria-pressed', 'true');
  await pruefe(page, 'favoriten');
  await page.locator('#app [data-a=open]').filter({ hasText: gespeichert }).click();
  await dialog.locator('[data-a=log]').click();
  await expect(page.locator('#toast')).toContainText('eingetragen');

  // Die angefangene Mischung ist noch da
  await knopf('Vorschläge', true).click();
  await reiter('Kochen');
  // Nach dem Neuladen ist wieder „Shake“ gewählt
  await page.locator('[data-a=mk][data-v=teller]').click();
  await expect(page.locator('.tray')).toContainText('1 Zutat');

  expect(fehler).toEqual([]);
});
