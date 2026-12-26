// Zeilen und Kacheln, die auf Start, Tagebuch und in Fenstern vorkommen
import { DIABETES_SICHTBAR } from '../app';
import { ok } from '../kern/ausschluss';
import { khOk } from '../kern/bedarf';
import { warumNicht } from '../kern/kochen';
import { fmt } from '../kern/mengen';
import { eintraege } from '../kern/tagebuch';
import { zeit } from '../kern/zeit';
import { stundeVon, trinkZeiten, uhr } from '../kern/trinken';
import { de, k5, r0 } from '../kern/zahlen';
import type { Eintrag, Slot, Vorschlag } from '../typen';
import { stand } from '../zustand';
import { herz, ic } from './bausteine';
import { fth, pic } from './bilder';
import { html, type Html, type Wert } from './html';
import { ansicht, kontext } from './steuerung';
import { datum, essen,frei, plan, schluessel, summe, tagesText } from './tagwahl';

// Knöpfe verweisen über eine feste Kennung auf den angezeigten Vorschlag
const gezeigt = new Map<string, Vorschlag>();
export function merkeVorschlag(b: Vorschlag): string {
  const id = `${b.type} ${b.t.n} ${JSON.stringify(b.z)}`;
  gezeigt.set(id, b);
  return id;
}
export const vorschlagZu = (id: string): Vorschlag | undefined => gezeigt.get(id);

export const kh = (s: { c: number }): Html | false =>
  (!!stand.daten.u.dia || ansicht.view === 'dia') && html`<br><span class="nw">${r0(s.c)} g Kohlenhydrate</span>`;

export const bild = (b: Vorschlag): Html => pic(essen(), stand.fotos, b);

const werte = (b: Vorschlag): Html =>
  html`${b.type === 'meal' && !b.t.mine && `${zeit(b.t)} Min., `}${k5(b.s.k)} kcal, <span class="nw">${r0(b.s.p)} g Eiweiß</span>${kh(b.s)}`;

/** Deutlicher Hinweis, wenn etwas nicht (mehr) zu den Angaben passt; sonst null */
export function passtHinweis(b: Vorschlag): string | null {
  const k = kontext();
  const favorit = stand.daten.fav.includes(b.t.n);
  const passt = ok(k.F, k.u, b.z);
  const gruende = passt ? [] : warumNicht(k.F, k.u, b.z);
  if ((favorit || !!b.t.mine) && !khOk(k.u, k.P.kcal, b.s, b.s.k)) gruende.push('viele Kohlenhydrate auf einmal');
  if (!gruende.length) return passt ? null : 'Passt nicht zu deinen Angaben.';
  return `Passt ${favorit ? 'nicht mehr' : 'nicht'} zu deinen Angaben: ${gruende.join(', ')}`;
}

export function karte(b: Vorschlag, slot?: Slot, vor = '', woche?: { tag: number; knopf: Html }): Html {
  const hinweis = passtHinweis(b);
  const warnung = !!hinweis && html`<br><b style="color:var(--vt)">${hinweis}</b>`;
  return html`<div class="item"><button class="row g" data-a="open" data-v="${merkeVorschlag(b)}" ${slot && html`data-s="${slot}"`} ${woche && html`data-w="${woche.tag}"`}><span class="th">${bild(b)}</span><span class="g"><b>${vor}${b.t.n}</b><br><span class="mut">${werte(b)}${warnung}</span></span></button>${herz(b.t.n)}${woche?.knopf}</div>`;
}

/** Flache Karte: Name und Knopf sind ohne Scrollen sichtbar */
export function flacheKarte(b: Vorschlag, marke: string, slot: Slot): Html {
  const id = merkeVorschlag(b);
  const hinweis = passtHinweis(b);
  return html`<div class="tile"><div class="row" style="gap:6px"><button class="row g" data-a="open" data-v="${id}" data-s="${slot}"><span class="th fl">${bild(b)}</span><span class="g"><span class="tag">${marke}</span><b style="display:block;font:700 18px/1.25 Poppins,sans-serif;margin:7px 0 2px">${b.t.n}</b><span class="mut">${werte(b)}</span></span></button>${herz(b.t.n)}</div>${!!hinweis && html`<p class="note" style="margin-top:10px">${hinweis}</p>`}<div class="two" style="margin-top:12px"><button class="btn" data-a="log" data-v="${id}" data-s="${slot}">${ic('plus')}Eintragen</button><button class="btn s" data-a="next" style="padding:0 8px">${ic('swap')}Etwas anderes</button></div></div>`;
}

export function eintragBild(e: Eintrag): Html {
  const foto = stand.fotos[e.n];
  if (foto) return html`<span class="th"><img src="${foto}" alt=""></span>`;
  return e.b ? html`<span class="th">${bild(e.b)}</span>` : fth(essen(), e.z[0]![0]);
}

export function gegessen(slot: Slot): Html[] {
  const F = essen();
  return eintraege(stand.daten.log, schluessel(), slot).map((e) => {
    const einzeln = !e.b && e.z.length === 1 && !F[e.z[0]![0]]!.por;
    return html`<div class="item"><button class="row g" data-a="eopen" data-s="${slot}" data-v="${e.id}">${eintragBild(e)}<span class="g"><b>${e.n}</b><br><span class="mut">${einzeln && `${fmt(F, e.z[0]![0], r0(e.z[0]![1]))}, `}${de(k5(e.k))} kcal${!e.nm && `, ${r0(e.p)} g Eiweiß`}${!e.nm && kh(e)}</span></span><span class="stift" aria-hidden="true">${ic('pen')}</span></button><button class="ib" data-a="del" data-s="${slot}" data-v="${e.id}" aria-label="${e.n} löschen">${ic('trash')}</button></div>`;
  });
}

export const sportZeilen = (): Html[] =>
  (stand.daten.act[schluessel()] ?? []).map(
    (e) =>
      html`<div class="item"><span class="th em" aria-hidden="true">${e.e}</span><span class="g"><b>${e.n}</b><br><span class="mut">${e.min} Minuten, etwa ${k5(e.kc)} kcal</span></span><button class="ib" data-a="actdel" data-v="${e.id}" aria-label="${e.n} löschen">${ic('trash')}</button></div>`,
  );

export function trinkKachel(): Html {
  const { u, water, rem } = stand.daten;
  const n = water[schluessel()] ?? 0;
  const ohneZiel = frei();
  const soll = ohneZiel ? 8 : plan().water;
  const naechstes = !ansicht.day && rem.on ? trinkZeiten(rem, plan().water).find((t) => t > stundeVon(new Date())) : undefined;
  const text = ohneZiel
    ? `${n} ${n === 1 ? 'Glas' : 'Gläser'} getrunken, je 250 ml`
    : n >= soll
      ? 'Geschafft, super!'
      : `${n} von ${soll} Gläsern, ${naechstes ? `nächstes um ${uhr(naechstes)}` : 'je 250 ml'}`;
  const glaeser = Array.from({ length: soll }, (_, i) =>
    html`<button data-a="glass" data-v="${i}" aria-label="Glas ${i + 1}" aria-pressed="${String(i < n)}"><svg viewBox="0 0 24 30" aria-hidden="true"><path d="M3 2h18l-2.500 25a2 2 0 0 1-2 1.500h-9a2 2 0 0 1-2-1.500z" fill="none" stroke="currentColor" stroke-width="2"/>${i < n && html`<path d="M4.600 9h14.800l-1.700 17H6.300z" fill="currentColor"/>`}</svg></button>`,
  );
  const diabetes: Wert =
    DIABETES_SICHTBAR &&
    !!u.dia &&
    html`<p class="mut" style="margin-top:10px"><b>Gut für dich:</b> Wasser und Tee ohne Zucker. Saft, Limo und Cola nur bei Unterzucker.</p><button class="link" data-a="diatr">Getränke für dich ansehen</button>`;
  return html`<div class="tile"><div class="row sp"><div><h2>Trinken</h2><p class="mut">${text}</p></div>${!ansicht.day && !ohneZiel && html`<button class="ib" style="background:var(--soft);color:var(--vt)" data-a="rem" aria-label="Ans Trinken erinnern">${ic('bell')}</button>`}</div><div class="glasses">${glaeser}</div>${diabetes}</div>`;
}

/** Balken der letzten 7 Tage, die Linie ist das Ziel */
export function wochenBalken(): Html {
  const d = [-6, -5, -4, -3, -2, -1, 0].map((o) => ({ o, k: summe(schluessel(o)).k }));
  const ziel = plan().kcal;
  const max = Math.max(ziel * 1.15, ...d.map((x) => x.k));
  return html`<div style="position:relative;display:flex;gap:10px;height:170px;align-items:flex-end;margin-top:14px;padding-bottom:26px"><span ${frei() && html`hidden`} style="position:absolute;left:0;right:0;bottom:${26 + (ziel / max) * 144}px;border-top:2px dashed var(--mut)"></span>${d.map(
    (x) =>
      html`<button class="g" data-a="gday" data-v="${x.o}" aria-label="${tagesText(datum(x.o), { weekday: 'long' })}: ${k5(x.k)} kcal" title="${de(k5(x.k))} kcal" style="height:144px;display:flex;align-items:flex-end;position:relative"><i style="display:block;width:100%;height:${(x.k / max) * 100}%;border-radius:6px 6px 0 0;background:${x.o === ansicht.day ? 'var(--vt)' : 'color-mix(in srgb,var(--vt) 38%,var(--bg))'}"></i><span class="mut" style="position:absolute;bottom:-25px;left:0;right:0;text-align:center">${tagesText(datum(x.o), { weekday: 'short' }).replace('.', '')}</span></button>`,
  )}</div>`;
}

export const unterzuckerKnopf = (): Html =>
  html`<button class="uz" data-a="uz">${ic('heart')}<span class="g">Unterzucker? Das jetzt tun</span>${ic('right')}</button>`;
