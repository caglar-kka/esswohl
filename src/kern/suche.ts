// Suche: Umlaute, Teilwörter, Synonyme, Tippfehler
import type { Lebensmittelliste } from '../typen';

export function fold(text: string, umschreiben = false): string {
  let l = text.toLowerCase().replaceAll('ß', 'ss');
  if (umschreiben) l = l.replaceAll('ä', 'ae').replaceAll('ö', 'oe').replaceAll('ü', 'ue');
  return l.normalize('NFD').replace(/\p{M}/gu, '');
}

/** Gleich klingende Schreibweisen: Laks/Lachs, Brokoli/Brokkoli, Fisch/Visch */
export const klang = (s: string): string =>
  s
    .replace(/chs|cks|x/g, 'ks')
    .replace(/cch|ck|c(?!h)/g, 'k')
    .replace(/ph|v/g, 'f')
    .replace(/th|dt/g, 't')
    .replace(/y/g, 'i')
    .replace(/ie/g, 'i')
    .replace(/([aeiou])h(?!e)/g, '$1')
    .replace(/(.)\1/g, '$1');

/** Levenshtein-Abstand */
export function lev(a: string, b: string): number {
  let p = [...Array(b.length + 1).keys()];
  for (let i = 1; i <= a.length; i++) {
    const c = [i];
    for (let j = 1; j <= b.length; j++) {
      c[j] = Math.min(p[j]! + 1, c[j - 1]! + 1, p[j - 1]! + (a[i - 1] !== b[j - 1] ? 1 : 0));
    }
    p = c;
  }
  return p[b.length]!;
}

/** Güte eines Treffers, kleiner ist besser, 9 = kein Treffer. Der erste Text ist der Name, weitere sind Synonyme. */
export function rank(texte: readonly string[], q: string): number {
  let best = 9;
  for (const [i, roh] of texte.entries()) {
    const t = roh.replace(/freie[rs]?\b/gi, 'frei');
    for (const u of [false, true]) {
      const a = fold(t, u);
      const b = fold(q.trim(), u);
      const w = a.split(/[^a-z0-9]+/);
      let r = 9;
      if (a === b) r = 0;
      else if (w.some((x) => x.startsWith(b))) r = a.startsWith(b) ? 1 : 2;
      else if (w.some((x) => x.length > 1 && b.startsWith(x) && /^(e|n|s|en|er)$/.test(b.slice(x.length)))) r = 2.5;
      else if (a.includes(b)) r = 3;
      else if (b.length > 3 && w.some((x) => klang(x).startsWith(klang(b)))) r = 4;
      else if (b.length > 4) {
        const m = b.length > 7 ? 2 : 1;
        const nah = [a, ...w].some(
          (x) => x.length >= b.length - m && [-m, 0, m].some((e) => lev(x.slice(0, b.length + e), b) <= m),
        );
        if (nah) r = 6;
      }
      best = Math.min(best, r + (i ? 1.2 : 0));
    }
  }
  return best;
}

export type Treffer = [string, number];

/** Je Lebensmittel mit mehreren Zubereitungen nur ein Treffer */
export function findFoods(F: Lebensmittelliste, q: string, filter: (id: string) => boolean = () => true): Treffer[] {
  const roh = (id: string) => (/roh|trocken/i.test(F[id]!.v || '') ? 1 : 0);
  const l: Treffer[] = Object.keys(F)
    .filter((i) => !F[i]!.weg && filter(i))
    .map((i): Treffer => {
      const f = F[i]!;
      return [i, q.trim() ? rank([f.n, ...(f.gr ? [f.gr] : []), ...(f.y || [])], q) : 1];
    })
    .filter((a) => a[1] < 9)
    .sort((a, b) => a[1] - b[1] || roh(a[0]) - roh(b[0]) || F[a[0]]!.n.localeCompare(F[b[0]]!.n, 'de'));
  const gesehen = new Set<string>();
  return l
    .filter(([i]) => {
      const g = F[i]!.gr;
      if (!g) return true;
      if (gesehen.has(g)) return false;
      gesehen.add(g);
      return true;
    })
    .map(([i, r]): Treffer => {
      const g = F[i]!.gr;
      return g && q.trim() && rank([g], q) <= r ? [Object.keys(F).find((x) => F[x]!.gr === g && filter(x))!, r] : [i, r];
    });
}

/** Kurzer Name ohne Zubereitung */
export const kurz = (F: Lebensmittelliste, id: string): string =>
  F[id]!.gr || F[id]!.n.replace(/, (roh|trocken|gekocht|ungesüßt|frisch.*)$/, '').replace(/ \(.*\)$/, '');

export const gleich = (F: Lebensmittelliste, a: string, b: string): boolean =>
  a === b || Boolean(F[a]?.gr && F[a]?.gr === F[b]?.gr);
