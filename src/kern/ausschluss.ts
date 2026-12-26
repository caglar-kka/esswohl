// Was nie vorgeschlagen wird: Allergien, Ernährungsweise, Abgewähltes, Schwangerschaft, Diabetes
import { ALLERGIEN, ERNAEHRUNG, MEIDE, SAUER } from '../inhalte/regeln';
import type { Lebensmittelliste, Nutzer, Rezept, Zutat } from '../typen';
import { gleich } from './suche';

export const schwanger = (u: Nutzer): boolean => u.care.includes('s') || u.dia === 'ss';

export function okFood(F: Lebensmittelliste, u: Nutzer, id: string): boolean {
  const lm = F[id];
  if (!lm) return false;
  const a = lm.a;
  return (
    !(u.dia && MEIDE.has(id)) &&
    !(schwanger(u) && /geraeuchert|raeucher(lachs|fisch)|^thunfisch/.test(id)) &&
    !u.no.some((n) => ALLERGIEN[n]?.some((x) => a.includes(x))) &&
    !ERNAEHRUNG[u.diet].some((x) => a.includes(x)) &&
    !(u.pork && a.includes('schwein')) &&
    !u.hide.some((h) => gleich(F, h, id))
  );
}

export const ok = (F: Lebensmittelliste, u: Nutzer, zutaten: readonly Zutat[]): boolean =>
  zutaten.every(([id]) => okFood(F, u, id));

/** Wie viele Zutaten besonders gemocht werden */
export const likes = (F: Lebensmittelliste, u: Nutzer, zutaten: readonly Zutat[]): number =>
  zutaten.filter(([i]) => u.like.some((l) => gleich(F, l, i))).length;

/** Säure und Milch oder Soja werden schnell bitter */
export function clash(F: Lebensmittelliste, auswahl: readonly string[], id: string): boolean {
  const milchOderSoja = (x: string) => F[x]!.a.some((a) => a === 'milch' || a === 'soja');
  return (
    (auswahl.some((s) => SAUER.includes(s)) && milchOderSoja(id)) || (SAUER.includes(id) && auswahl.some(milchOderSoja))
  );
}

/** Zutaten, die in fertigen Rezepten mit der Auswahl zusammenstehen */
export function partner(
  F: Lebensmittelliste,
  u: Nutzer,
  auswahl: readonly string[],
  quelle: readonly Rezept[],
  shakes: boolean,
): string[] {
  const n: Record<string, number> = {};
  for (const t of quelle) {
    const ids = t.z.map((a) => a[0]);
    const m = auswahl.filter((i) => ids.includes(i)).length;
    if (m || !auswahl.length) {
      for (const i of ids) if (!auswahl.includes(i) && okFood(F, u, i)) n[i] = (n[i] || 0) + (m * m || 1);
    }
  }
  return Object.entries(n)
    .filter(([i]) => !shakes || !clash(F, auswahl, i))
    .sort((a, b) => b[1] - a[1])
    .map((a) => a[0]);
}
