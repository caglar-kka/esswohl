// Einkaufsliste
import type { Einkaufsposten, Lebensmittelliste, Woche, Zutat } from '../typen';
import { neueId } from './kennung';
import { shopAmt } from './mengen';
import { weekSig, wochenTag } from './woche';

export const ABTEILUNGEN = [
  'Obst & Gemüse',
  'Brot',
  'Kühlregal',
  'Fleisch & Fisch',
  'Vorrat',
  'Tiefkühl',
  'Getränke',
  'Sonstiges',
] as const;

const BOHNE = /^(kichererbsen|kidneybohnen|weisse-bohnen|linsen-gekocht)$/;

/** „Dose oder trocken“ muss auf der Liste stehen: trockene Bohnen wären etwa die dreifache Menge */
export function ladenName(F: Lebensmittelliste, id: string): string {
  if (id === 'linsen-gekocht') return 'Linsen (Dose oder Glas)';
  if (BOHNE.test(id)) return F[id]!.n.replace(', gekocht', ' (Dose oder Glas)');
  if (id === 'linsen') return 'Linsen, trocken';
  if (id === 'rote-bete-gekocht') return 'Rote Bete, gekocht (Packung)';
  return F[id]!.n.replace(/, (roh|trocken|gekocht)$/, '');
}

/** Gekauft werden Kartoffeln roh, egal ob das Rezept sie gekocht rechnet */
const imLaden = (id: string): string => (/^kartoffeln-(gekocht|gebraten)$/.test(id) ? 'kartoffeln' : id);

export interface Hinzugefuegt {
  liste: Einkaufsposten[];
  neu: number;
  zuHause: number;
}

export function addShop(
  F: Lebensmittelliste,
  liste: readonly Einkaufsposten[],
  zutaten: readonly Zutat[],
  daheim: readonly string[],
): Hinzugefuegt {
  const neueListe = liste.map((x) => (x.essen ? { ...x, essen: imLaden(x.essen) } : { ...x }));
  const vorrat = new Set(daheim.map(imLaden));
  let neu = 0;
  let zuHause = 0;
  for (const [zutat, m] of zutaten) {
    const id = imLaden(zutat);
    if (id === 'wasser' || id === 'eiswuerfel') continue;
    if (vorrat.has(id)) {
      zuHause++;
      continue;
    }
    const x = neueListe.find((x) => x.essen === id && !x.done);
    if (x) x.g = (x.g || 0) + m;
    else {
      neueListe.push({ id: neueId(), essen: id, n: ladenName(F, id), g: m, s: F[id]!.s || 'Sonstiges' });
      neu++;
    }
  }
  return { liste: neueListe, neu, zuHause };
}

/** Die Liste als Text zum Teilen, nur was noch fehlt */
export function einkaufText(F: Lebensmittelliste, liste: readonly Einkaufsposten[]): string {
  const teile = ABTEILUNGEN.map((a) => {
    const l = liste.filter((x) => !x.done && x.s === a);
    return l.length ? `${a}\n${l.map((x) => `- ${x.n}${x.g ? `, ${shopAmt(F, x.essen!, x.g)}` : ''}`).join('\n')}` : '';
  });
  return `Einkaufsliste\n\n${teile.filter(Boolean).join('\n\n')}`;
}

/** Abgehaktes verlässt die Liste. Was davon aus dem Wochenplan war, gilt für diese Woche als gekauft. */
export function einkaufAbschliessen(
  liste: readonly Einkaufsposten[],
  woche: Woche | null,
): { liste: Einkaufsposten[]; woche: Woche | null } {
  const got = { ...woche?.got };
  for (const x of liste) if (x.done && x.w && x.essen) got[x.essen] = (got[x.essen] || 0) + x.w;
  return { liste: liste.filter((x) => !x.done), woche: woche && { ...woche, got } };
}

/**
 * Gekauftes gilt als „zu Hause“. Anders als beim Abschließen merkt sich die Woche nichts:
 * Wird etwas davon später als leer gemeldet, soll es wieder auf die Liste können.
 */
export function gekauftesNachHause(
  liste: readonly Einkaufsposten[],
  zuHause: readonly string[],
): { liste: Einkaufsposten[]; zuHause: string[] } {
  const gekauft = liste.flatMap((x) => (x.done && x.essen ? [x.essen] : []));
  return { liste: liste.filter((x) => !x.done), zuHause: [...new Set([...zuHause, ...gekauft])] };
}

export interface Wocheneinkauf {
  liste: Einkaufsposten[];
  woche: Woche;
  /** Gab es schon Posten aus dem Wochenplan? */
  aktualisiert: boolean;
}

/** Wocheneinkauf ersetzt seine eigenen Mengen (w), statt sie zu verdoppeln. Schon Eingepacktes und Gekauftes zählt mit. */
export function weekShop(
  F: Lebensmittelliste,
  liste: readonly Einkaufsposten[],
  woche: Woche,
  { zuHause, personen, heute }: { zuHause: readonly string[]; personen: number; heute: Date },
): Wocheneinkauf {
  const need: Record<string, number> = {};
  const aktualisiert = liste.some((x) => x.w);
  for (const d of woche.days.slice(Math.max(0, wochenTag(woche, heute)))) {
    for (const b of Object.values(d)) for (const [i, m] of b.z) need[imLaden(i)] = (need[imLaden(i)] || 0) + m * personen;
  }
  for (const [i, m] of Object.entries(woche.got)) if (need[imLaden(i)]) need[imLaden(i)]! -= m;
  const vorrat = new Set(zuHause.map(imLaden));
  // Ältere Listen können gekochte Kartoffeln getrennt führen: zu einem Posten zusammenlegen
  let l: Einkaufsposten[] = [];
  for (const alt of liste) {
    const x = alt.essen ? { ...alt, essen: imLaden(alt.essen) } : { ...alt };
    const gleicher = x.essen && !x.done ? l.find((y) => y.essen === x.essen && !y.done) : undefined;
    if (!gleicher) l.push(x);
    else {
      for (const k of ['g', 'w', 'man'] as const) if (x[k] !== undefined) gleicher[k] = (gleicher[k] || 0) + x[k]!;
      gleicher.n = ladenName(F, x.essen!);
    }
  }
  for (const x of l) {
    if (!x.w || !x.essen) continue;
    if (x.done) need[x.essen] = (need[x.essen] || 0) - x.w;
    else {
      x.g = (x.g || 0) - x.w;
      x.w = 0;
    }
  }
  l = l.filter((x) => x.done || !x.essen || x.man || (x.g || 0) > 0);
  l = addShop(F, l, Object.entries(need).filter((a) => a[1] > 0), zuHause).liste;
  for (const x of l) {
    const n = x.essen ? (need[x.essen] ?? 0) : 0;
    if (!x.done && n > 0 && !vorrat.has(x.essen!)) x.w = n;
  }
  return { liste: l, woche: { ...woche, sig: weekSig(woche, personen) }, aktualisiert };
}
