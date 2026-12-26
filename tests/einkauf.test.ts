import { describe, expect, it } from 'vitest';
import { LEBENSMITTEL as F } from '../src/inhalte/daten';
import { plan } from '../src/kern/bedarf';
import { addShop, einkaufAbschliessen, einkaufText, gekauftesNachHause } from '../src/kern/einkauf';
import { eigenesRezept, freierName, kochtreffer, nameVergeben } from '../src/kern/kochen';
import { erstelleKontext } from '../src/kern/kontext';
import { okFood } from '../src/kern/ausschluss';
import { pruefeZustand } from '../src/speicher/pruefen';
import { leererZustand } from '../src/zustand';
import { person } from './hilfen';

describe('Einkauf', () => {
  const liste = addShop(F, addShop(F, [], [['tomaten', 100]], []).liste, [['tomaten', 150], ['banane', 120], ['wasser', 200]], []).liste;

  it('zählt gleiche Zutaten zusammen', () => {
    expect(liste.map((x) => [x.essen, x.g])).toEqual([['tomaten', 250], ['banane', 120]]);
    expect(einkaufText(F, liste)).toContain('Obst & Gemüse');
  });

  it('merkt Gekauftes als zu Hause und nimmt es von der Liste', () => {
    const abgehakt = liste.map((x) => ({ ...x, done: true }));
    const r = gekauftesNachHause([...abgehakt, { id: 'a', n: 'Küchenrolle', s: 'Sonstiges', done: true }], ['banane']);
    expect(r.liste).toEqual([]);
    expect(r.zuHause).toEqual(['banane', 'tomaten']);
  });

  it('merkt sich beim Abschließen die Menge aus der Woche', () => {
    const woche = { start: '2026-12-21', days: [], k: 2000, got: {} };
    const r = einkaufAbschliessen([{ ...liste[0]!, done: true, w: 250 }, liste[1]!], woche);
    expect(r.liste).toHaveLength(1);
    expect(r.woche?.got).toEqual({ tomaten: 250 });
  });
});

describe('Kochen', () => {
  const u = person({ dia: 't2', med: 'nein', no: ['Milch'] });
  const k = erstelleKontext(u, {}, plan(u));
  const filter = { shake: false, auswahl: ['tomaten', 'ei'], zuHause: [], fehlen: 9, dauer: 0 };

  it('schlägt nur Passendes vor und beachtet Filter', () => {
    const alle = kochtreffer(k, filter);
    expect(alle.length).toBeGreaterThan(0);
    expect(alle.every((x) => x.b.z.every(([i]) => okFood(k.F, u, i)))).toBe(true);
    const wenig = kochtreffer(k, { ...filter, fehlen: 1, dauer: 30 });
    expect(wenig.every((x) => x.fehlt.length <= 1)).toBe(true);
    expect(wenig.length).toBeLessThan(alle.length);
  });

  it('speichert ein eigenes Rezept, das beim Laden gültig bleibt', () => {
    const rezept = { ...eigenesRezept(F, 'Mein Teller', [['tomaten', 200], ['ei', 110]], false), id: 'r1' };
    expect(freierName([rezept], false)).toBe('Mein Teller 2');
    expect(nameVergeben([rezept], 'mein teller')).toBe(true);
    const geladen = pruefeZustand({ ...leererZustand(), mine: [rezept] }, true);
    expect(geladen.daten.mine[0]).toMatchObject({ id: 'r1', t: { n: 'Mein Teller', mine: 1 }, type: 'meal' });
  });
});
