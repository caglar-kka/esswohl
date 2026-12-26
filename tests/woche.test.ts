import { describe, expect, it } from 'vitest';
import { MEIDE } from '../src/inhalte/regeln';
import { okFood } from '../src/kern/ausschluss';
import { erstelleKontext, type Kontext } from '../src/kern/kontext';
import { options } from '../src/kern/vorschlaege';
import { fixWeek, grams, isFish, makeWeek, type Planung } from '../src/kern/woche';
import type { Nutzer, Woche } from '../src/typen';
import { person } from './hilfen';

/** Wiederholbarer Zufall */
function zufallsfolge(start: number): () => number {
  let s = start;
  return () => (s = (s * 48271) % 2147483647) / 2147483647;
}

const PERSONEN: Nutzer[] = [
  person(),
  person({ goal: 'halt', sex: 'm', kg: 80, cm: 182, target: null }),
  person({ goal: 'zu', kg: 55, target: 62, pal: 2 }),
  person({ diet: 'vegetarisch', no: ['Nüsse'] }),
  person({ diet: 'vegan' }),
  person({ pork: true, no: ['Milch'] }),
  person({ dia: 't2', med: 'nein' }),
  person({ dia: 't1', diet: 'vegetarisch' }),
  person({ care: ['s'], hide: ['tomaten'] }),
  person({ no: ['Fisch', 'Ei'], eat: ['a'], taste: ['beerig'] }),
];

const planung = (i: number): Planung => ({
  heute: new Date(2026, 0, 5),
  zuHause: [],
  zweimal: i % 3 !== 0,
  personen: 1,
  zufall: zufallsfolge(i + 1),
});

function pruefeWoche(k: Kontext, w: Woche, wo: string): void {
  expect(w.days).toHaveLength(7);
  for (const d of w.days) expect(Object.keys(d).sort(), `${wo}: Lücke`).toEqual(['ab', 'fr', 'mi', 'sn']);
  const alle = w.days.flatMap((d) => Object.values(d));
  expect(alle.reduce((a, b) => a + grams(k.F, b, 'fleisch'), 0), `${wo}: Fleisch`).toBeLessThanOrEqual(300);
  expect(alle.filter((b) => isFish(k.F, b)).length, `${wo}: Fisch`).toBeLessThanOrEqual(2);
  for (const b of alle)
    for (const [id] of b.z) {
      expect(okFood(k.F, k.u, id), `${wo}: ${b.t.n} enthält ${id}`).toBe(true);
      if (k.u.dia) expect(MEIDE.has(id), `${wo}: ${id}`).toBe(false);
    }
}

describe('Wochenplan', () => {
  const kontexte = PERSONEN.map((u) => erstelleKontext(u));

  it('hält 100 zufällige Wochen ohne Lücke und in den Grenzen, auch nach geänderten Angaben', () => {
    for (let i = 0; i < 100; i++) {
      const k = kontexte[i % kontexte.length]!;
      const woche = makeWeek(k, planung(i));
      pruefeWoche(k, woche, `Woche ${i}`);
      const neu = kontexte[(i + 1 + Math.floor(i / 10)) % kontexte.length]!;
      pruefeWoche(neu, fixWeek(neu, woche, planung(i)).woche, `Woche ${i} angepasst`);
    }
  }, 60_000);

  it('lässt eine passende Woche unverändert', () => {
    const k = kontexte[0]!;
    const woche = makeWeek(k, planung(1));
    const r = fixWeek(k, woche, planung(2));
    expect(r.geaendert).toBe(0);
    expect(r.woche.days).toEqual(woche.days);
  });

  it('passt auch eine Woche an, die erst später beginnt', () => {
    const k = kontexte[0]!;
    const woche = makeWeek(k, planung(1));
    const r = fixWeek(kontexte[4]!, woche, { ...planung(2), heute: new Date(2026, 0, 2) });
    pruefeWoche(kontexte[4]!, r.woche, 'Woche in der Zukunft');
  });

  it('schlägt bei Diabetes nichts Gemiedenes vor', () => {
    const k = kontexte[6]!;
    for (const slot of ['fr', 'mi', 'sn', 'ab'] as const)
      for (const b of options(k, slot, k.P.kcal * 0.25)) for (const [id] of b.z) expect(MEIDE.has(id)).toBe(false);
  });
});
