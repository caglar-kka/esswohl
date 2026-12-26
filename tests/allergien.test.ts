import { describe, expect, it } from 'vitest';
import { GERICHTE, LEBENSMITTEL as F, SHAKES } from '../src/inhalte/daten';
import { ok, okFood } from '../src/kern/ausschluss';
import { erstelleKontext } from '../src/kern/kontext';
import { passend } from '../src/kern/vorschlaege';
import { fixWeek, makeWeek } from '../src/kern/woche';
import { person } from './hilfen';

const nussAllergie = person({ no: ['Nüsse'] });
const mitErdnuss = Object.keys(F).filter((i) => F[i]!.a.includes('erdnuesse'));
const enthaeltErdnuss = (z: readonly (readonly [string, number])[]) => z.some(([i]) => mitErdnuss.includes(i));

describe('„Nüsse“ schließt auch Erdnüsse aus', () => {
  it('bei jedem Lebensmittel, Gericht und Shake', () => {
    expect(mitErdnuss.length).toBeGreaterThan(0);
    expect(mitErdnuss.filter((i) => okFood(F, nussAllergie, i))).toEqual([]);
    const rezepte = [...GERICHTE, ...SHAKES];
    expect(rezepte.some((t) => enthaeltErdnuss(t.z))).toBe(true);
    expect(rezepte.filter((t) => ok(F, nussAllergie, t.z) && enthaeltErdnuss(t.z))).toEqual([]);
  });

  it('nur „Erdnüsse“ lässt andere Nüsse zu', () => {
    const nurErdnuss = person({ no: ['Erdnüsse'] });
    expect(okFood(F, nurErdnuss, 'walnuesse')).toBe(true);
    expect(mitErdnuss.filter((i) => okFood(F, nurErdnuss, i))).toEqual([]);
  });

  it('auch in einem schon früher geplanten Wochenplan', () => {
    const p = { heute: new Date(2026, 0, 5), zuHause: [], zweimal: false, personen: 1, zufall: () => 0.5 };
    const k = erstelleKontext(person());
    const alt = makeWeek(k, p);
    const erdnuss = GERICHTE.find((t) => enthaeltErdnuss(t.z))!;
    alt.days[3]!.mi = passend(k, erdnuss, false, 600);
    const { woche } = fixWeek(erstelleKontext(nussAllergie), alt, p);
    const danach = woche!.days.flatMap((d) => Object.values(d)).filter((b) => b && enthaeltErdnuss(b.z));
    expect(danach).toEqual([]);
  });
});
