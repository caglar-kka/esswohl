// Gewichtsverlauf: der Trend zählt, nicht der einzelne Tag
import { zielGewicht } from './bedarf';
import type { Eintrag, Gewicht, Nutzer, Slot, Sporteintrag, Ziel } from '../typen';
import { effMin } from './bewegung';
import { iso, tagNummer, tagPlus } from './datum';
import { tagesSumme } from './tagebuch';
import { de } from './zahlen';

/** Mittel aller Wiegungen der letzten 14 Tage, je Wiegung */
export const trend = (w: readonly Gewicht[]): (Gewicht & { t: number })[] =>
  w.map((x, i) => {
    const l = w.slice(0, i + 1).filter((y) => tagNummer(x.d) - tagNummer(y.d) < 14);
    return { ...x, t: l.reduce((s, y) => s + y.kg, 0) / l.length };
  });

/** Ausgleichsgerade durch alle Wiegungen der letzten 4 Wochen, damit einzelne Tage kaum zählen */
export function tempo(w: readonly Gewicht[]): { tage: number; pw: number } {
  const e = tagNummer(w.at(-1)!.d);
  const l = w.map((x): [number, number] => [tagNummer(x.d) - e, x.kg]).filter((x) => x[0] >= -28);
  const mittel = (i: 0 | 1) => l.reduce((a, x) => a + x[i], 0) / l.length;
  const mx = mittel(0);
  const my = mittel(1);
  const n = l.reduce((a, x) => a + (x[0] - mx) ** 2, 0);
  return { tage: -l[0]![0], pw: n ? (l.reduce((a, x) => a + (x[0] - mx) * (x[1] - my), 0) / n) * 7 : 0 };
}

export const diffText = (d: number): string =>
  Math.abs(d) < 0.1 ? 'kaum verändert' : `${de(Math.abs(d), 1)} kg ${d < 0 ? 'weniger' : 'mehr'}`;

/** Stand auf dem Weg zum Wunschgewicht und ein Satz dazu, wohin es geht */
export function verlaufStand(
  u: Nutzer,
  w: readonly Gewicht[],
  startKg: number | null,
  /** goalOf(u)[0] */
  moeglich: Ziel,
  ohneZiel: boolean,
  heute: Date,
) {
  const n = trend(w).at(-1);
  const jetzt = n?.t ?? u.kg!;
  const g = u.goal;
  const z = zielGewicht(u);
  const start = startKg ?? w[0]?.kg ?? u.kg!;
  const da = !!z && (g === 'ab' ? u.kg! <= z : g === 'zu' && u.kg! >= z);
  const mitZiel = !ohneZiel && !!z && (g === 'ab' || g === 'zu') && (da || moeglich === g);
  const ganz = z ? Math.abs(start - z) : 0;
  const weg = g === 'ab' ? start - jetzt : jetzt - start;
  const anteil = da ? 1 : mitZiel && ganz ? Math.min(1, Math.max(0, weg / ganz)) : 0;
  const rest = da || !z ? 0 : g === 'ab' ? jetzt - z : z - jetzt;

  const { tage, pw } = w.length ? tempo(w) : { tage: 0, pw: 0 };
  const alt = n ? tagNummer(iso(heute)) - tagNummer(n.d) : 0;
  const zeit = `In den letzten ${tage} Tagen: ${diffText((pw * tage) / 7)}.`;
  let satz: string;
  if (alt > 14)
    satz = `Dein letzter Eintrag ist ${alt} Tage her. Trag dein Gewicht wieder ein, dann siehst du hier, wohin es geht.`;
  else if (tage < 14)
    satz = 'Trag etwa einmal pro Woche dein Gewicht ein. Nach zwei Wochen siehst du hier, wohin es geht.';
  else if (ohneZiel) satz = `${zeit} Sprich mit deiner Ärztin oder deinem Arzt, was für dich gut ist.`;
  else if (Math.abs(pw) < 0.1)
    satz = `Dein Gewicht ist in den letzten ${tage} Tagen etwa gleich geblieben. ${mitZiel ? 'Solche Pausen sind normal. Schau in zwei Wochen wieder.' : 'Es ist stabil.'}`;
  else if (da) satz = `Du hast dein Wunschgewicht erreicht. ${zeit}`;
  else if (g === 'zu' && pw > 0.65)
    satz = `${zeit} Das ist schneller als geplant. Dabei nimmst du eher Fett als Muskeln zu. Iss etwas weniger und mach Kraftübungen.`;
  else if ((g === 'ab') === pw < 0 && mitZiel)
    satz =
      pw < -1
        ? `${zeit} Das ist ziemlich schnell. Iss genug, vor allem Eiweiß. Bleibt es so, sprich mit deiner Ärztin oder deinem Arzt.`
        : `Deine Richtung stimmt. ${zeit.slice(0, -1)}, also etwa ${de(Math.abs(pw), 1)} kg pro Woche.`;
  else
    satz = `${zeit} ${pw < 0 && g !== 'ab' ? 'Nimmst du ab, ohne es zu wollen, lass das bitte ärztlich abklären.' : 'Einzelne Wochen sagen wenig. Schau, wie es in zwei bis vier Wochen aussieht.'}`;

  return { mitZiel, start, ganz, weg, anteil, rest, satz };
}

export interface Wochendaten {
  log: Record<string, Partial<Record<Slot, Eintrag[]>>>;
  water: Record<string, number>;
  act: Record<string, Sporteintrag[]>;
  w: readonly Gewicht[];
}

const mittel = (l: readonly number[]): number | null => (l.length ? l.reduce((a, b) => a + b, 0) / l.length : null);

/** Sieben Tage im Rückblick, woche 0 = die letzten 7. Der heutige Tag zählt bei Essen und Trinken noch nicht mit. */
export function wochenBlick(d: Wochendaten, heute: Date, woche: number) {
  const tage = Array.from({ length: 7 }, (_, i) => iso(tagPlus(heute, -woche * 7 - i)));
  const voll = tage.filter((t) => t !== iso(heute));
  const essen = voll.map((t) => tagesSumme(d.log, t).k).filter(Boolean);
  const glaeser = voll.map((t) => d.water[t] ?? 0).filter(Boolean);
  const minuten = tage.reduce((a, t) => a + (d.act[t] ?? []).reduce((b, e) => b + effMin(e), 0), 0);
  const gewicht = d.w.filter((x) => tage.includes(x.d)).map((x) => x.kg);
  return {
    gewicht: mittel(gewicht),
    /** Erst ab drei Tagen aussagekräftig */
    essen: essen.length > 2 ? mittel(essen) : null,
    essenTage: essen.length,
    minuten,
    glaeser: mittel(glaeser),
    leer: !essen.length && !glaeser.length && !minuten && !gewicht.length,
  };
}