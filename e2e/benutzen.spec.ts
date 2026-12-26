import { neuLaden } from './hilfen';
import { expect, test } from '@playwright/test';

test('eintragen, ändern, löschen, Wasser und Gewicht bleiben erhalten', async ({ page }) => {
  const fehler: string[] = [];
  page.on('pageerror', (e) => fehler.push(e.message));
  page.on('console', (m) => m.type() === 'error' && fehler.push(m.text()));
  const knopf = (name: string | RegExp, exact = false) => page.getByRole('button', { name, exact });
  const weiter = () => knopf('Weiter').click();
  const dialog = page.getByRole('dialog');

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
  await expect(page.getByRole('heading', { name: 'Dein Tag' })).toBeVisible();

  // Brot und Butter suchen und eintragen
  for (const [suche, treffer] of [['Brot', /^Mischbrot|^Brot|Vollkornbrot/], ['Butter', /^Butter/]] as const) {
    // Schutz gegen Doppeltipps: an derselben Stelle tippt Playwright schneller als ein Mensch
    await page.waitForTimeout(400);
    await knopf('Hinzufügen').click();
    await dialog.getByRole('button', { name: /^Suchen/ }).click();
    await dialog.getByLabel('Lebensmittel, Gericht oder Shake').fill(suche);
    await dialog.locator('[data-a=food]').filter({ hasText: treffer }).first().click();
    if (suche === 'Butter') await expect(dialog.locator('#amt')).toHaveValue('5');
    await dialog.getByRole('button', { name: 'Mittag', exact: true }).click();
    await dialog.getByRole('button', { name: 'Eintragen', exact: true }).click();
  }

  await knopf('Tagebuch').last().click();
  const butter = page.locator('[data-a=eopen]').filter({ hasText: 'Butter' });
  await butter.click();
  await dialog.getByRole('button', { name: 'Menge ändern' }).click();
  await dialog.locator('#amt').fill('10');
  // Schutz gegen Doppeltipps: Playwright tippt schneller als ein Mensch
  await page.waitForTimeout(400);
  await dialog.getByRole('button', { name: 'Änderung speichern' }).click();
  await expect(butter).toContainText('10 g');

  await page.waitForTimeout(400);
  await knopf('Butter löschen').click();
  await expect(butter).toHaveCount(0);
  await page.locator('#toast button').click();
  await expect(butter).toContainText('10 g');

  await knopf('Glas 2', true).click();

  await knopf('Hinzufügen').click();
  await dialog.getByRole('button', { name: /^Gewicht eintragen/ }).click();
  await dialog.locator('#wkg').fill('75');
  await dialog.getByRole('button', { name: 'Speichern' }).click();
  await expect(dialog.getByRole('alert')).toContainText('Zuletzt waren es');
  await dialog.getByRole('button', { name: 'Ja, stimmt' }).click();
  await expect(dialog).toBeHidden();

  await neuLaden(page);
  await expect(page.getByRole('heading', { name: 'Dein Tag' })).toBeVisible();
  await expect(page.getByText('2 von', { exact: false }).first()).toBeVisible();
  await expect(page.getByRole('button', { name: /Dein Fortschritt/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /Mittagessen.*Butter/s })).toBeVisible();
  await knopf('Hinzufügen').click();
  await dialog.getByRole('button', { name: /^Gewicht eintragen/ }).click();
  await expect(dialog.locator('#wkg')).toHaveValue('75,0');

  expect(fehler).toEqual([]);
});
