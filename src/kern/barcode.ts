// Barcode prüfen und die Antwort von Open Food Facts lesen

/** Ein gefundenes Produkt. Werte je 100 g oder ml; fehlende bleiben leer. */
export interface Produkt {
  name: string;
  u: 'g' | 'ml';
  k?: number;
  p?: number;
  c?: number;
  f?: number;
}

/** EAN-8, UPC-A, EAN-13 oder GTIN-14 mit passender Prüfziffer */
export function istBarcode(nummer: string): boolean {
  if (!/^(\d{8}|\d{12,14})$/.test(nummer)) return false;
  // Von rechts abwechselnd mit 1 und 3 gewichtet muss die Summe durch 10 teilbar sein
  const summe = [...nummer].reverse().reduce((s, ziffer, i) => s + Number(ziffer) * (i % 2 ? 3 : 1), 0);
  return summe % 10 === 0;
}

const objekt = (w: unknown): Record<string, unknown> =>
  typeof w === 'object' && w !== null ? (w as Record<string, unknown>) : {};

const text = (w: unknown): string => (typeof w === 'string' ? w.trim() : '');

/** Nur Angaben, die jemand eingetragen hat: Schätzungen aus der Zutatenliste zählen nicht */
function wert(naehrstoffe: Record<string, unknown>, name: string, hoechstens: number): number | undefined {
  const { value, source } = objekt(naehrstoffe[name]);
  if (source === 'estimate' || typeof value !== 'number' || !(value >= 0 && value <= hoechstens)) return undefined;
  return Math.round(value * 10) / 10;
}

/** null = die Antwort enthält kein Produkt */
export function leseProdukt(antwort: unknown): Produkt | null {
  const produkt = objekt(objekt(antwort).product);
  if (!Object.keys(produkt).length) return null;
  const satz = objekt(objekt(produkt.nutrition).aggregated_set);
  // Werte für die zubereitete Speise oder je Portion passen nicht zur Spalte „je 100 g“
  const passt = (satz.per === '100g' || satz.per === '100ml') && satz.preparation !== 'prepared';
  const n = passt ? objekt(satz.nutrients) : {};
  const marke = text(produkt.brands).split(',')[0]!.trim();
  const titel = text(produkt.product_name_de) || text(produkt.product_name);
  const name = titel && marke && !titel.toLowerCase().includes(marke.toLowerCase()) ? `${titel} ${marke}` : titel || marke;
  return {
    name,
    u: satz.per === '100ml' ? 'ml' : 'g',
    k: wert(n, 'energy-kcal', 900),
    p: wert(n, 'proteins', 100),
    c: wert(n, 'carbohydrates', 100),
    f: wert(n, 'fat', 100),
  };
}
