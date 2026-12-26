import { mischungNeu } from '../src/kern/tagebuch';
import { leererZustand as neuerZustand } from '../src/zustand';
import { describe, expect, it } from 'vitest';
import {
  eintraege, entferne, ersetze, fuegeEin, naechsterSlot, tagesSumme, Tagwaechter,
} from '../src/kern/tagebuch';
import { grosserSprung, gueltigerPlan, wiege } from '../src/kern/ziel';
import { faellig } from '../src/kern/trinken';
import type { Eintrag } from '../src/typen';
import { leererZustand } from '../src/zustand';
import { pruefeZustand } from '../src/speicher/pruefen';
import { person } from './hilfen';

const tag = '2026-12-24';
const heute = new Date(2026, 11, 24, 12);
const essen = (id: string, k: number): Eintrag => ({ id, n: id, z: [['butter', 10]], k, p: 1, f: 2, c: 3 });

const zustandMitWoche = () => {
  const z = leererZustand();
  z.u = person({ kg: 85, target: 70 });
  z.w = [{ d: '2026-12-17', kg: 85 }];
  z.week = { start: '2026-12-22', days: [{}, {}, {}, {}, {}, {}, {}], k: 1800, got: {} };
  return z;
};

describe('Tagebuch', () => {
  it('rechnet Summen über alle Mahlzeiten', () => {
    const z = leererZustand();
    fuegeEin(z, tag, 'fr', [essen('a', 100), essen('b', 50)]);
    fuegeEin(z, tag, 'ab', [essen('c', 200)]);
    expect(tagesSumme(z.log, tag)).toEqual({ k: 350, p: 3, f: 6, c: 9 });
  });

  it('macht Eintragen, Löschen, Ändern und Verschieben rückgängig', () => {
    const z = leererZustand();
    const rein = fuegeEin(z, tag, 'fr', [essen('a', 100), essen('b', 50), essen('c', 10)]);
    const ids = (s: 'fr' | 'mi') => eintraege(z.log, tag, s).map((e) => e.id);

    entferne(z, tag, 'fr', 'b')!(z);
    expect(ids('fr')).toEqual(['a', 'b', 'c']);

    ersetze(z, tag, 'fr', essen('b', 999))!(z);
    expect(tagesSumme(z.log, tag).k).toBe(160);

    const zurueck = ersetze(z, tag, 'fr', essen('b', 50), 'mi')!;
    expect([ids('fr'), ids('mi')]).toEqual([['a', 'c'], ['b']]);
    zurueck(z);
    expect([ids('fr'), ids('mi')]).toEqual([['a', 'b', 'c'], []]);

    rein(z);
    expect(ids('fr')).toEqual([]);
  });

  it('schlägt die Mahlzeit zur Uhrzeit vor', () => {
    const z = leererZustand();
    expect(naechsterSlot(z.log, tag, 12, true)).toBe('mi');
    fuegeEin(z, tag, 'mi', [essen('a', 1)]);
    expect(naechsterSlot(z.log, tag, 12, true)).toBe('sn');
    expect(naechsterSlot(z.log, tag, 12, false)).toBe('fr');
  });

  it('meldet den neuen Tag erst, wenn nichts blockiert', () => {
    let jetzt = new Date(2026, 11, 24, 23, 59);
    const w = new Tagwaechter(() => jetzt);
    expect(w.neuerTag()).toBe(false);
    jetzt = new Date(2026, 11, 25, 0, 1);
    expect(w.neuerTag(true)).toBe(false);
    expect(w.neuerTag()).toBe(true);
    expect(w.neuerTag()).toBe(false);
  });
});

describe('Gewicht und Ziel', () => {
  it('fragt bei großem Sprung nach', () => {
    const letzte = { d: '2026-12-17', kg: 85 };
    expect(grosserSprung(letzte, 81, heute)).toBe(false);
    expect(grosserSprung(letzte, 80.9, heute)).toBe(true);
  });

  it('behält das Ziel der Woche, auch nach Speichern und Laden, und kann zurück', () => {
    const z = zustandMitWoche();
    const vorher = gueltigerPlan(z, heute).kcal;
    const r = wiege(z, 82, heute);
    expect(gueltigerPlan(z, heute).kcal).toBe(vorher);
    expect(r.meldung).toMatch(/Ab der nächsten Woche/);
    const geladen = pruefeZustand(structuredClone(z), true).daten;
    expect(gueltigerPlan(geladen, heute).kcal).toBe(vorher);
    // In der nächsten Woche gilt die neue Rechnung
    expect(gueltigerPlan(geladen, new Date(2026, 11, 30)).kcal).toBeLessThan(vorher);
    r.rueckgaengig(z);
    expect(z.u.kg).toBe(85);
    expect(z.w).toHaveLength(1);
    expect(z.week!.fest).toBeUndefined();
  });

  it('wechselt beim Wunschgewicht sofort auf Halten', () => {
    const z = zustandMitWoche();
    const r = wiege(z, 70, heute);
    expect(gueltigerPlan(z, heute).ziel).toBe('halt');
    expect(r.meldung).toMatch(/Wunschgewicht erreicht/);
  });
});

describe('Erinnerung', () => {
  it('erinnert nur, wenn ein Glas fehlt', () => {
    const zeiten = { a: 8, b: 20 };
    expect(faellig(zeiten, 7, 0, 7)).toBeNull();
    expect(faellig(zeiten, 7, 0, 10)).toBe(2);
    expect(faellig(zeiten, 7, 2, 10)).toBeNull();
    expect(faellig(zeiten, 7, 0, 22)).toBeNull();
  });
});

describe('Angetippte Zutaten', () => {
  const mit = (mixTag: string) => ({ ...neuerZustand(), mixTag, mix: { shake: [], teller: [['tomaten', 100] as [string, number]] } });

  it('bleiben am selben Tag und sind am nächsten weg', () => {
    expect(mischungNeu(mit('2026-01-05'), '2026-01-05')).toBeNull();
    expect(mischungNeu(mit('2026-01-05'), '2026-01-06')).toEqual({ mix: { shake: [], teller: [] }, mixTag: '2026-01-06' });
  });

  it('bleiben bei älteren Ständen ohne Tag einmal erhalten', () => {
    const z = mit('');
    expect(mischungNeu(z, '2026-01-05')).toEqual({ mix: z.mix, mixTag: '2026-01-05' });
    expect(mischungNeu(neuerZustand(), '2026-01-05')).toBeNull();
  });
});
