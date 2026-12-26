// Bewegungsplan
import { SPORT, type Sportart } from '../inhalte/sport';
import type { Bewegungswahl, Nutzer, Sporteintrag, Ziel } from '../typen';
import { iso, tagPlus } from './datum';
import { clamp, r0 } from './zahlen';

export const mid = (s: Sportart): number => s[2][s[2].length >> 1]!;

export const sportart = (name: string): Sportart => SPORT.find((x) => x[0] === name)!;

/** Nur der Teil über dem Ruheverbrauch */
export const burn = (met: number, min: number, kg: number): number => ((met - 1) * kg * min) / 60;

/** Davon kommt die Hälfte aufs Tagesziel, weil Schätzungen oft zu hoch sind */
export const bonus = (eintraege: readonly Sporteintrag[], zaehlt: boolean): number =>
  zaehlt ? Math.min(1000, r0(eintraege.reduce((a, e) => a + e.kc, 0) / 20) * 10) : 0;

/** WHO: anstrengende Minuten zählen doppelt, sehr ruhige zählen nicht zur Ausdauer */
export const effMin = (e: Pick<Sporteintrag, 'str' | 'met' | 'min'>): number =>
  e.str && e.met < 6 ? 0 : e.met >= 6 ? e.min * 2 : e.met >= 3 ? e.min : 0;

export const level = (u: Nutzer, gewaehlt: number | null): number =>
  gewaehlt ?? ((u.age ?? 0) >= 65 || !u.pal ? 0 : 1);

/** Je Stufe: mindestens, höchstens, Tage */
export const STUFEN: readonly (readonly [number, number, number])[] = [
  [10, 20, 5],
  [20, 40, 5],
  [30, 60, 5],
];

export const bewegungswahl = (wahl: Bewegungswahl | null, stufe: number): Bewegungswahl =>
  wahl ?? { lo: STUFEN[stufe]![0], hi: STUFEN[stufe]![1], days: STUFEN[stufe]![2], like: [] };

export interface Bewegungstag {
  e: string;
  t: string;
  /** Krafttag */
  k?: boolean;
  /** freiwillige Zugabe */
  x?: boolean;
}

export interface Bewegungsplan extends Bewegungswahl {
  min: number;
  m: number;
  str: number;
  old: boolean;
  plan: (Bewegungstag | null)[];
  want: number;
  ruhig: string[];
}

export function moveGoal(u: Nutzer, ziel: Ziel, gewaehlt: Bewegungswahl | null, stufe: number | null): Bewegungsplan {
  const l = level(u, stufe);
  const v = bewegungswahl(gewaehlt, l);
  const old = (u.age ?? 0) >= 65;
  const want = ziel === 'ab' && l === 2 ? 300 : 150;
  // Sehr ruhige Sportarten zählen nicht als Ausdauer und kommen nur als Zugabe auf Pausentage
  const ruhig = v.like.filter((n) => mid(sportart(n)) < 3);
  const kr = v.like.filter((n) => (sportart(n)[4] && mid(sportart(n)) < 6) || n === 'Krafttraining');
  const l0 = v.like.filter((n) => !ruhig.includes(n) && !kr.includes(n));
  const lk = l0.length ? l0 : ['Spazierengehen', 'Radfahren'];
  const w = (n: string) => (mid(sportart(n)) >= 6 ? 2 : 1);
  const wm = lk.reduce((a, n) => a + w(n), 0) / lk.length;
  const m = clamp(Math.ceil(want / wm / v.days / 5) * 5 + (v.plus || 0), v.lo, v.hi);
  const str = Math.min(v.days, old || (l === 2 && ziel === 'zu') ? 3 : 2);
  const kraft = new Set(Array.from({ length: str }, (_, i) => Math.floor((i * v.days) / str)));
  const days: (Bewegungstag | null)[] = Array(7).fill(null);
  let n = 0;
  let min = 0;
  let z = 0;
  for (let i = 0; i < v.days; i++) {
    const a = lk[n % lk.length]!;
    const s = sportart(a);
    const nm = a === 'Spazierengehen' ? 'zügig gehen' : a;
    const k = kraft.has(i);
    const r = k ? Math.min(m, v.hi - 10) : m;
    const kn = kr[z % (kr.length || 1)] || 'Kraftübungen';
    if (k) z++;
    if (r >= 5) {
      n++;
      min += r * w(a);
    }
    days[Math.floor((i * 7) / v.days)] = {
      k,
      e: k ? '💪' : s[1],
      t: k ? `10 Minuten ${kn}${r >= 5 ? `, ${r} Minuten ${nm}` : ''}` : `${m} Minuten ${nm}`,
    };
  }
  if (ruhig.length) {
    days.forEach((d, i) => {
      const name = ruhig[i % ruhig.length]!;
      if (!d) days[i] = { e: sportart(name)[1], t: `Wenn du magst: 15 Minuten ${name}`, x: true };
    });
  }
  return { ...v, min, m, str, old, plan: days, want, ruhig };
}

export const UEBUNGEN: readonly (readonly string[])[] = [
  ['sitzmarsch', 'aufstehen', 'wand', 'waden', 'druecken'],
  ['marsch', 'kniebeuge', 'wand', 'bruecke', 'rudern'],
  ['schritt', 'liege', 'bruecke', 'rudern', 'plank'],
];

/** Kennungen der fünf Kraftübungen */
export function program(u: Nutzer, ziel: Ziel, stufe: number | null): string[] {
  const l = level(u, stufe);
  const p = [...UEBUNGEN[l]!];
  if (ziel === 'ab' && l === 2) p[3] = 'marsch';
  if (ziel === 'zu' && l === 1) p[0] = 'druecken';
  if ((u.age ?? 0) >= 65) p[l ? 4 : 0] = 'einbein';
  return p;
}

/** Ausdauer-Minuten und Krafttage der letzten 7 Tage */
export function wochenStand(act: Record<string, Sporteintrag[]>, heute: Date): { minuten: number; krafttage: number } {
  const tage = Array.from({ length: 7 }, (_, i) => act[iso(tagPlus(heute, -i))] ?? []);
  return {
    minuten: tage.flat().reduce((a, e) => a + effMin(e), 0),
    krafttage: tage.filter((l) => l.some((e) => e.str)).length,
  };
}