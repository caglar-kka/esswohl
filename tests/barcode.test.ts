import { describe, expect, it } from 'vitest';
import { istBarcode, leseProdukt } from '../src/kern/barcode';

const antwort = (satz: object, produkt: object = {}) => ({
  product: { product_name: 'Testjoghurt', nutrition: { aggregated_set: satz }, ...produkt },
});
const wert = (value: number, source = 'packaging') => ({ value, source });

describe('istBarcode', () => {
  it('nimmt Nummern mit passender Prüfziffer', () => {
    expect(istBarcode('4006381333931')).toBe(true);
    expect(istBarcode('96385074')).toBe(true);
    expect(istBarcode('036000291452')).toBe(true);
  });

  it('lehnt Tippfehler und falsche Längen ab', () => {
    expect(istBarcode('4006381333932')).toBe(false);
    expect(istBarcode('12345')).toBe(false);
    expect(istBarcode('40063813339a1')).toBe(false);
  });
});

describe('leseProdukt', () => {
  it('liest Name, Marke und Werte je 100 g', () => {
    const satz = {
      per: '100g',
      nutrients: { 'energy-kcal': wert(61.4), proteins: wert(3.44), carbohydrates: wert(4.8), fat: wert(3.5) },
    };
    expect(leseProdukt(antwort(satz, { brands: 'Beispielhof, Andere' }))).toEqual({
      name: 'Testjoghurt Beispielhof', u: 'g', k: 61.4, p: 3.4, c: 4.8, f: 3.5,
    });
  });

  it('erkennt Getränke in Milliliter', () => {
    expect(leseProdukt(antwort({ per: '100ml', nutrients: {} }))?.u).toBe('ml');
  });

  it('lässt geschätzte, unmögliche und fehlende Werte leer', () => {
    const satz = { per: '100g', nutrients: { 'energy-kcal': wert(5000), proteins: wert(3, 'estimate') } };
    const p = leseProdukt(antwort(satz));
    expect([p?.k, p?.p, p?.f]).toEqual([undefined, undefined, undefined]);
  });

  it('übernimmt keine Werte je Portion oder für die zubereitete Speise', () => {
    const nutrients = { 'energy-kcal': wert(200) };
    expect(leseProdukt(antwort({ per: 'serving', nutrients }))?.k).toBeUndefined();
    expect(leseProdukt(antwort({ per: '100g', preparation: 'prepared', nutrients }))?.k).toBeUndefined();
  });

  it('meldet kein Produkt bei leerer oder fremder Antwort', () => {
    expect(leseProdukt({ status: 'failure' })).toBeNull();
    expect(leseProdukt('Fehler')).toBeNull();
  });
});
