// Shakes, Gerichte und Snacks zum Kalorienziel
import { GERICHTE, SHAKES, slotAnteil } from '../inhalte/daten';
import { SAUER } from '../inhalte/regeln';
import type { Nutzer, Rezept, Slot, Vorschlag, Zutat } from '../typen';
import { likes, ok, okFood } from './ausschluss';
import { khOk } from './bedarf';
import type { Kontext } from './kontext';
import { scale, sum } from './mengen';
import { clamp, r0 } from './zahlen';

function gemerkt(k: Kontext, schluessel: string, rechne: () => Vorschlag[]): Vorschlag[] {
  let l = k.merker.get(schluessel);
  if (!l) k.merker.set(schluessel, (l = rechne()));
  return l;
}

const gewicht = (z: readonly Zutat[]): number => z.reduce((a, b) => a + b[1], 0);

/** Bei Krankheit (etwa der Nieren) schiebt die App das Eiweiß nicht an */
const eiweissBonus = (u: Nutzer): boolean => !u.care.includes('k');

/** Shakes: Mischungsverhältnis bleibt gleich, nur die Menge ändert sich */
export function shakes(k: Kontext, ziel: number): Vorschlag[] {
  const { F, u, P } = k;
  return gemerkt(k, 's' + r0(ziel), () => {
    const out: Vorschlag[] = [];
    for (const t of SHAKES) {
      if (!ok(F, u, t.z)) continue;
      const trifft = !u.taste.length || u.taste.includes(t.r);
      let best: Vorschlag | null = null;
      const boostOk =
        eiweissBonus(u) &&
        t.z.some(([i]) => F[i]!.a.includes('milch')) &&
        okFood(F, u, 'magerquark') &&
        !t.z.some(([i]) => SAUER.includes(i) || /saft/.test(i));
      for (const boost of boostOk ? [0, 100] : [0]) {
        for (const x of t.rez ? [0.5, 0.75, 1] : [0.75, 1, 1.25, 1.5]) {
          const z = scale(F, t.z, x);
          if (boost) {
            const q = z.find((a) => a[0] === 'magerquark');
            if (q) q[1] += boost;
            else z.push(['magerquark', boost]);
          }
          if (gewicht(z) > 620) continue;
          const s = sum(F, z);
          const dev = Math.abs(s.k - ziel) / ziel;
          if (dev > 0.2 || !khOk(u, P.kcal, s, ziel)) continue;
          const score =
            dev * 3 +
            (eiweissBonus(u) ? Math.max(0, 1 - s.p / ((ziel / P.kcal) * P.p)) * 1.4 : 0) +
            Math.abs(1 - x) * 0.3 +
            (boost ? 0.25 : 0) +
            (trifft ? 0 : 2) +
            (t.img ? 0 : 0.25) -
            likes(F, u, z) * 0.4 -
            (u.dia && t.d ? 0.5 : 0);
          if (!best || score < best.score!) best = { t, z, s, score, boost, type: 'shake' };
        }
      }
      if (best) out.push(best);
    }
    return out.sort((a, b) => a.score! - b.score!);
  });
}

/** Gerichte: beim Abnehmen zuerst viel Volumen, beim Zunehmen zuerst viel Energie */
export function meals(k: Kontext, slot: Slot, ziel: number): Vorschlag[] {
  const { F, u, P } = k;
  return gemerkt(k, slot + r0(ziel), () =>
    GERICHTE.filter((m) => m.s!.includes(slot) && ok(F, u, m.z))
      .map((m) => {
        let b: Vorschlag | null = null;
        for (let x = 0.5; x <= 2.3; x += 0.05) {
          const z = scale(F, m.z, x);
          const s = sum(F, z);
          const d = Math.abs(s.k - ziel);
          if (!b || d < b.d!) b = { t: m, z, s, d, type: 'meal' };
        }
        const v = b!;
        v.dens = (v.s.k / gewicht(v.z)) * 100;
        const e = clamp(v.dens / 150, 0.3, 2);
        v.score =
          (v.d! / ziel) * 3 +
          (P.ziel === 'ab' ? e : P.ziel === 'zu' ? -e : 0) +
          (eiweissBonus(u) ? Math.max(0, 1 - v.s.p / ((ziel / P.kcal) * P.p)) * 1.2 : 0) +
          (u.eat.length && !u.eat.includes(m.r) ? 1.5 : 0) -
          likes(F, u, v.z) * 0.4 -
          (u.dia && m.d ? 0.4 : 0);
        return v;
      })
      .filter((b) => b.d! < ziel * 0.17 && khOk(u, P.kcal, b.s, ziel))
      .sort((a, b) => a.score! - b.score!),
  );
}

/** Beim Snack wechseln sich Shakes und kleine Snacks ab */
export function options(k: Kontext, slot: Slot, ziel: number): Vorschlag[] {
  const m = meals(k, slot, ziel);
  if (slot !== 'sn') return m;
  const s = shakes(k, ziel);
  return Array.from({ length: Math.max(s.length, m.length) }, (_, i) => [s[i], m[i]])
    .flat()
    .filter((x): x is Vorschlag => Boolean(x));
}

/** Rezept auf die passende Portion bringen */
export function passend(k: Kontext, t: Rezept, shake: boolean, ziel: number): Vorschlag {
  const type = shake ? 'shake' : 'meal';
  let b: Vorschlag | null = null;
  for (let x = 0.5; x <= 2.3; x += 0.1) {
    const z = scale(k.F, t.z, x);
    const s = sum(k.F, z);
    const d = Math.abs(s.k - ziel);
    if ((!shake || gewicht(z) <= 620) && (!b || d < b.d!)) b = { t, z, s, d, type };
  }
  return b ?? { t, z: t.z, s: sum(k.F, t.z), type };
}

/** Anteil am Tagesziel: Shakes und reine Snacks klein, sonst eine Mahlzeit */
export const anteil = (t: Rezept, shake: boolean): number => (shake || t.s?.join() === 'sn' ? 0.15 : 0.3);

/**
 * Portion für die Favoriten: nach der Mahlzeit, für die man einträgt, sonst nach denen des Gerichts.
 * Shakes sind eine kleine Portion, außer man trägt eine Mahlzeit ein.
 */
export function favoritPortion(k: Kontext, t: Rezept, shake: boolean, slot?: Slot): Vorschlag {
  const teile = shake
    ? slot && slot !== 'sn' ? [0.27] : []
    : [...(slot ? [slot] : []), ...(t.s ?? [])].map(slotAnteil);
  for (const teil of teile) {
    const ziel = k.P.kcal * teil;
    const b = passend(k, t, shake, ziel);
    if (khOk(k.u, k.P.kcal, b.s, ziel)) return b;
  }
  return passend(k, t, shake, k.P.kcal * anteil(t, shake));
}

/** Passt ein Vorschlag noch zu den Angaben? */
export const passtNoch = (k: Kontext, b: Vorschlag, ziel: number): boolean =>
  ok(k.F, k.u, b.z) && khOk(k.u, k.P.kcal, b.s, ziel);
