// Mengen und Summen
import { STUECK } from '../inhalte/daten';
import { HOECHSTMENGE } from '../inhalte/regeln';
import type { Eintrag, Lebensmittelliste, Naehrwerte, Vorschlag, Zutat } from '../typen';
import { neueId } from './kennung';
import { de, r0 } from './zahlen';

export const gram = (F: Lebensmittelliste, id: string, m: number): number => m * (F[id]!.d || 1);

export function sum(F: Lebensmittelliste, zutaten: readonly Zutat[]): Naehrwerte {
  const s = { k: 0, p: 0, f: 0, c: 0 };
  for (const [id, m] of zutaten) {
    for (const q of ['k', 'p', 'f', 'c'] as const) s[q] += (F[id]![q] * gram(F, id, m)) / 100;
  }
  return s;
}

/** Auf eine übliche Menge runden */
export function amount(F: Lebensmittelliste, id: string, v: number): number {
  const s = STUECK[id];
  if (s && s[1]) {
    const e = s[0] * s[1];
    return Math.max(1, r0(v / e)) * e;
  }
  if (v < 10) return Math.max(1, r0(v));
  return F[id]!.u === 'ml' ? r0(v / 10) * 10 : r0(v / 5) * 5;
}

/** Mengen vervielfachen. Selbst gewählte größere Mengen werden nicht still gekürzt. */
export const scale = (F: Lebensmittelliste, zutaten: readonly Zutat[], x: number): Zutat[] =>
  zutaten.map(([id, m]) => {
    const max = HOECHSTMENGE[id];
    const neu = amount(F, id, m * x);
    return [id, max ? Math.min(Math.max(max, m), neu) : neu];
  });

/** Menge als Text, z. B. „110 g (1 Banane)“ */
export function fmt(F: Lebensmittelliste, id: string, m: number): string {
  if (F[id]!.por) return m === 50 ? '½ Portion' : `${de(m / 100, m % 100 ? 1 : 0)} ${m > 100 ? 'Portionen' : 'Portion'}`;
  const s = STUECK[id];
  let t = '';
  if (s) {
    const n = r0((m / s[0]) * 2) / 2;
    if (n >= 0.5) t = ` (${n === 0.5 ? '½' : de(n, n % 1 ? 1 : 0)} ${n <= 1 ? s[2] : s[3]})`;
  }
  return `${de(m)} ${F[id]!.u}${t}`;
}

/** Für den Laden: ganze Stücke und runde Mengen, immer aufgerundet */
export function shopAmt(F: Lebensmittelliste, id: string, g: number): string {
  const f = F[id]!;
  const s = STUECK[id];
  const fluessig = f.u === 'ml' || /drink|saft/i.test(f.n);
  const n = s && (f.s !== 'Brot' || s[1]) ? Math.ceil(g / s[0] - 0.15) || 1 : 99;
  if (n <= 12 || id === 'ei') return n + ' Stück';
  if (g >= 1000) return `${de(Math.ceil(g / 100) / 10, 1)} ${fluessig ? 'Liter' : 'kg'}`;
  return g < 30 ? 'wenig' : `${Math.ceil(g / 50) * 50} ${fluessig ? 'ml' : 'g'}`;
}

/** Eintrag auf ein Vielfaches ändern */
export function mal(e: Eintrag, x: number): Eintrag {
  for (const q of ['k', 'p', 'f', 'c'] as const) e[q] *= x;
  e.z = e.z.map(([i, m]) => [i, m * x]);
  return e;
}

/** Tagebuch-Eintrag aus einem Vorschlag, q = Portionen */
export const entry = (b: Vorschlag, q = 1): Eintrag =>
  Object.assign(mal({ id: neueId(), n: b.t.n, ...b.s, z: b.z, b }, q), { q });
