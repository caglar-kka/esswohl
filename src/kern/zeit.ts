// Geschätzte Kochzeit aus der Anleitung; „über Nacht“ zählt extra
import type { Rezept } from '../typen';

export function zeit(t: Rezept): number {
  if (!t.b) return 5;
  if (t.min) return t.min;
  const how = t.how ?? '';
  const angaben = [
    ...how
      .replace('Kartoffeln 20 Minuten kochen.', '')
      .replace(/letzten \d+ Minuten/g, '')
      .matchAll(/(\d+) Minuten/g),
  ].map((a) => Number(a[1]));
  const roh = t.z.some(([i]) => /^(kartoffeln|reis|quinoa|linsen|rote-linsen|suesskartoffel)$/.test(i))
    ? 20
    : t.z.some(([i]) => /^nudeln/.test(i) && !/gekocht/.test(i))
      ? 12
      : 0;
  const s = angaben.reduce((a, b) => a + b, 0);
  const grund = ({ r: 5, b: 10 } as Record<string, number>)[t.b] ?? 10;
  const ofen = !s && /ofen|backen|Grad/i.test(how) ? 45 : 0;
  const herd = !s && /^[ts]$/.test(t.b) && !t.s?.every((x) => x === 'sn') ? 12 : 0;
  return Math.ceil(grund / 5 + Math.max(s, roh, ofen, herd) / 5) * 5;
}

export const zeitText = (t: Rezept): string =>
  `etwa ${zeit(t)} Minuten${/über Nacht/.test(t.how || '') ? ', dann über Nacht kühlen' : ''}`;
