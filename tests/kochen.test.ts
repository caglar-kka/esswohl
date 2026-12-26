import { describe, expect, it } from 'vitest';
import { plan } from '../src/kern/bedarf';
import { anZielAnpassen, geaendertesRezept, meinName, passung, unterschied, warumNicht } from '../src/kern/kochen';
import { erstelleKontext } from '../src/kern/kontext';
import { anteil, favoritPortion } from '../src/kern/vorschlaege';
import { sum } from '../src/kern/mengen';
import { LEBENSMITTEL } from '../src/inhalte/daten';
import type { Vorschlag, Zutat } from '../src/typen';
import { leererNutzer } from '../src/zustand';

const F = LEBENSMITTEL;
const z: Zutat[] = [['banane', 100], ['vollmilch-3-5', 200]];
const original: Vorschlag = {
  t: { n: 'Probe-Shake', z, r: 's', how: 'Mixen.' },
  z,
  s: sum(F, z),
  type: 'shake',
};
const eigener = (n: string): Vorschlag => ({ ...original, t: { ...original.t, n } });

describe('Rezept ändern', () => {
  it('schlägt einen freien Namen mit höchstens 40 Zeichen vor', () => {
    expect(meinName([], 'Probe')).toBe('Probe (meins)');
    expect(meinName([eigener('Probe (meins)')], 'Probe (meins)')).toBe('Probe (meins) 2');
    const lang = meinName([], 'Ein sehr langer Name für ein Gericht mit vielen Zutaten');
    expect(lang.length).toBeLessThanOrEqual(40);
    expect(lang.endsWith(' (meins)')).toBe(true);
  });

  it('lässt nach dem Kürzen kein Bindewort hängen', () => {
    expect(meinName([], 'Sehr lange Gemüsepfanne und noch Reis dazu')).not.toMatch(/ (und|mit|auf|in|&) \(meins\)$/);
    expect(meinName([], 'Ofenkartoffel mit Kräuterquark und Gurkensalat')).toBe('Ofenkartoffel mit Kräuterquark (meins)');
  });

  it('bewertet reine Snacks wie Snacks', () => {
    expect(passung(300, 2000, false, true)).toBe('Gut als Snack.');
    expect(passung(600, 2000, false, true)).toBe('Das ist mehr, als für dich geplant ist.');
    expect(passung(300, 2000, false)).toBe('Da passt noch etwas dazu.');
    const k = erstelleKontext(leererNutzer(), {}, { ...plan(leererNutzer()), kcal: 2000 });
    const angepasst = anZielAnpassen(k, z, false, anteil({ ...original.t, s: ['sn'] }, false));
    expect(sum(F, angepasst!).k).toBeLessThan(375);
  });

  it('rechnet Favoriten mit dem Anteil der Mahlzeit', () => {
    const k = erstelleKontext(leererNutzer(), {}, { ...plan(leererNutzer()), kcal: 2000 });
    const t = { ...original.t, s: ['sn' as const] };
    expect(favoritPortion(k, t, false).s.k).toBeLessThan(favoritPortion(k, { ...t, s: ['mi' as const] }, false).s.k);
    expect(favoritPortion(k, original.t, true).s.k).toBeLessThan(favoritPortion(k, original.t, true, 'mi').s.k);
  });

  it('beschreibt, was anders ist', () => {
    expect(unterschied(F, z, z)).toBe('Noch wie im Original.');
    const ohne = unterschied(F, z, [['banane', 100]]);
    expect(ohne).toMatch(/^\d+ kcal weniger als im Original\. Ohne: /);
    expect(unterschied(F, z, [...z, ['haferflocken', 40]])).toMatch(/kcal mehr als im Original\. Neu: /);
  });

  it('lässt das Original unverändert und merkt sich die Anleitung', () => {
    const neu = geaendertesRezept(F, 'Meiner', original, [['banane', 50]]);
    expect(neu.t).toMatchObject({ n: 'Meiner', how: 'Mixen.', mine: 2 });
    expect(neu.s.k).toBeCloseTo(sum(F, [['banane', 50]]).k);
    expect(original.z).toEqual(z);
    expect(geaendertesRezept(F, 'Meiner 2', { ...original, t: { ...original.t, mine: 1 } }, z).t.mine).toBe(1);
  });

  it('nennt den Grund, warum etwas nicht passt', () => {
    expect(warumNicht(F, leererNutzer(), z)).toEqual([]);
    expect(warumNicht(F, { ...leererNutzer(), no: ['Milch'] }, z)).toEqual(['enthält Milch']);
  });
});
