import type { Page } from '@playwright/test';

/**
 * Neu laden, sobald die App fertig gespeichert hat. Der Test ist sonst schneller als das Speichern.
 * Eine neue Schreib-Transaktion kommt erst dran, wenn die laufende der App abgeschlossen ist.
 */
export async function neuLaden(page: Page): Promise<void> {
  await page.evaluate(
    () =>
      new Promise<void>((ok, nein) => {
        const oeffnen = indexedDB.open('esswohl');
        oeffnen.onerror = () => nein(oeffnen.error);
        oeffnen.onsuccess = () => {
          const t = oeffnen.result.transaction(['daten', 'fotos'], 'readwrite');
          t.oncomplete = () => {
            oeffnen.result.close();
            ok();
          };
          t.onabort = () => nein(t.error);
        };
      }),
  );
  await page.reload();
}
