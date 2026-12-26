import { expect, test, type Page } from '@playwright/test';
import { neuLaden } from './hilfen';

const NUMMER = '4006381333931';

// Nachgestellter Dienst: der Test fragt nie bei Open Food Facts an
async function stelleDienstNach(page: Page): Promise<() => number> {
  let anfragen = 0;
  await page.route('https://world.openfoodfacts.org/**', (route) => {
    anfragen++;
    const wert = (value: number) => ({ value, source: 'packaging' });
    return route.fulfill({
      headers: { 'Access-Control-Allow-Origin': '*' },
      json: {
        product: {
          product_name: 'Testjoghurt',
          nutrition: {
            aggregated_set: {
              per: '100g',
              nutrients: { 'energy-kcal': wert(62), proteins: wert(3.5), carbohydrates: wert(4.8), fat: wert(3.2) },
            },
          },
        },
      },
    });
  });
  return () => anfragen;
}

// Nachgestellte Kamera und Scanner: die Browser im Test haben beides nicht
async function stelleKameraNach(page: Page): Promise<void> {
  await page.addInitScript((nummer) => {
    Object.assign(window, {
      BarcodeDetector: class {
        static getSupportedFormats(): Promise<string[]> {
          return Promise.resolve(['ean_13']);
        }
        detect = async () => [{ rawValue: nummer }];
      },
    });
    navigator.mediaDevices.getUserMedia = async () => {
      const flaeche = document.createElement('canvas');
      flaeche.getContext('2d')!.fillRect(0, 0, 10, 10);
      return flaeche.captureStream(5);
    };
  }, NUMMER);
}

async function richteEin(page: Page): Promise<void> {
  await page.goto('/');
  const knopf = (name: string | RegExp) => page.getByRole('button', { name });
  await knopf('Los geht’s').click();
  await knopf(/^Abnehmen/).click();
  await knopf('Weiter').click();
  await knopf('Frau').click();
  await page.getByLabel(/^Alter/).fill('40');
  await page.getByLabel(/^Größe/).fill('168');
  await page.getByLabel(/^Gewicht/).fill('85');
  await knopf('Weiter').click();
  await knopf(/Teils sitzen/).click();
  for (let seite = 0; seite < 4; seite++) await knopf('Weiter').click();
  await knopf('Zu meinem Tag').click();
  await expect(page.getByRole('heading', { name: 'Dein Tag' })).toBeVisible();
}

async function oeffneScanner(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Hinzufügen', exact: true }).click();
  await page.getByRole('button', { name: /^Barcode scannen/ }).click();
}

test('scannen, prüfen, eintragen und beim zweiten Mal ohne Abfrage wiederfinden', async ({ page }) => {
  const fehler: string[] = [];
  page.on('pageerror', (e) => fehler.push(e.message));
  const anfragen = await stelleDienstNach(page);
  await stelleKameraNach(page);
  await richteEin(page);

  await oeffneScanner(page);
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('button', { name: 'Kamera starten' }).click();
  await expect(dialog.getByLabel('Name')).toHaveValue('Testjoghurt');
  await expect(dialog.getByLabel('Kalorien (kcal)')).toHaveValue('62');
  await expect(dialog.getByText('Die Werte stehen auf der Packung in der Spalte „je 100 g“.', { exact: true })).toBeVisible();
  await dialog.getByRole('button', { name: 'Weiter zur Menge' }).click();
  await dialog.getByRole('button', { name: /^Eintragen/ }).click();

  await oeffneScanner(page);
  await dialog.getByLabel('Nummer unter dem Barcode').fill(NUMMER);
  await dialog.getByRole('button', { name: 'Produkt suchen' }).click();
  await expect(dialog.getByRole('heading', { name: 'Testjoghurt' })).toBeVisible();
  expect(anfragen()).toBe(1);
  expect(fehler).toEqual([]);
});

test('unbekanntes Produkt selbst eintragen: bleibt nach dem Neuladen gespeichert', async ({ page }) => {
  let anfragen = 0;
  await page.route('https://world.openfoodfacts.org/**', (route) => {
    anfragen++;
    return route.fulfill({ status: 404, headers: { 'Access-Control-Allow-Origin': '*' }, json: {} });
  });
  await richteEin(page);
  const dialog = page.getByRole('dialog');
  const sucheNummer = async () => {
    await oeffneScanner(page);
    await dialog.getByLabel('Nummer unter dem Barcode').fill(NUMMER);
    await dialog.getByRole('button', { name: 'Produkt suchen' }).click();
  };

  await sucheNummer();
  await dialog.getByLabel('Name').fill('Hofkäse');
  await dialog.getByLabel('Kalorien (kcal)').fill('350');
  await dialog.getByLabel('Eiweiß (g)').fill('25');
  await dialog.getByLabel('Kohlenhydrate (g)').fill('0');
  await dialog.getByLabel('Fett (g)').fill('28');
  await dialog.getByRole('button', { name: 'Weiter zur Menge' }).click();
  await expect(dialog.getByRole('heading', { name: 'Hofkäse' })).toBeVisible();

  await neuLaden(page);
  await sucheNummer();
  await expect(dialog.getByRole('heading', { name: 'Hofkäse' })).toBeVisible();
  expect(anfragen).toBe(1);

  // Auch ohne Scannen über die Suche zu finden
  await dialog.getByRole('button', { name: 'Schließen' }).click();
  await page.getByRole('button', { name: 'Hinzufügen', exact: true }).click();
  await dialog.getByRole('button', { name: /^Suchen/ }).click();
  await dialog.getByRole('searchbox').fill('Hofkäse');
  await expect(dialog.getByRole('button', { name: /Hofkäse/ })).toBeVisible();
});
