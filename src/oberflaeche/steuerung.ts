// Zeichnen, Seitenwechsel, Zurück, Fenster, Kurzmeldung und Registrierung der Seiten
import { APP_NAME } from '../app';
import { plan } from '../kern/bedarf';
import { erstelleKontext, type Kontext } from '../kern/kontext';
import { gueltigerPlan } from '../kern/ziel';
import type { Nutzer } from '../typen';
import { stand } from '../zustand';
import { ic } from './bausteine';
import { html, type Html, type Wert } from './html';

export interface Seite {
  titel: string;
  zeichne(): Html;
  /** Was die Zurück-Taste des Geräts hier tut, falls nicht „eine Ansicht zurück“ */
  zurueckTaste?(): void;
  /** Wird gerufen, nachdem die Seite verlassen wurde */
  verlassen?(): void;
}

export type Aktion = (daten: DOMStringMap, knopf: HTMLElement) => void;

/** Was eine Datei unter seiten/ oder fenster/ liefert */
export interface Modul {
  seiten?: Record<string, Seite>;
  aktionen?: Record<string, Aktion>;
  /** Treffer für ein Suchfeld: finder(mode) */
  suchen?: Record<string, (q: string) => Html>;
  eingabe?(feld: HTMLInputElement): void;
  aenderung?(feld: HTMLInputElement): void;
  /** Vor jedem Klick. true = Klick verwerfen */
  vorKlick?(aktion: string): boolean;
}

export const seiten: Record<string, Seite> = {};
export const aktionen: Record<string, Aktion> = {};
export const suchen: Record<string, (q: string) => Html> = {};
export const module: Modul[] = [];

function trageEin<T>(ziel: Record<string, T>, neu: Record<string, T> = {}): void {
  for (const [name, wert] of Object.entries(neu)) {
    if (ziel[name]) throw new Error(`Doppelt registriert: ${name}`);
    ziel[name] = wert;
  }
}

export function registriere(...neu: Modul[]): void {
  for (const m of neu) {
    trageEin(seiten, m.seiten);
    trageEin(aktionen, m.aktionen);
    trageEin(suchen, m.suchen);
    module.push(m);
  }
}

export interface Ansicht {
  view: string;
  tab: string;
  mixStep: string;
  /** Angezeigter Tag: 0 = heute, -1 = gestern */
  day: number;
  /** Wie oft „Etwas anderes“ und „anderer Spruch“ angetippt wurden */
  pick: number;
  sp: number;
  hist: [string, string, string][];
  /** Woher „Angaben ändern“ aufgerufen wurde */
  von: { s: [string, string, string]; plan: boolean } | null;
}

export const ansicht: Ansicht = { view: 'wel', tab: 'shake', mixStep: 'sammeln', day: 0, pick: 0, sp: 0, hist: [], von: null };

const $ = <T extends HTMLElement = HTMLElement>(s: string): T => document.querySelector<T>(s)!;
export const fenster = (): HTMLDialogElement => $<HTMLDialogElement>('#dlg');
export const element = $;

let zwischenKontext: { schluessel: string; k: Kontext } | null = null;

/** Kontext für Vorschläge zu den aktuellen (oder gerade bearbeiteten) Angaben */
export function kontext(u: Nutzer = stand.daten.u): Kontext {
  // Für die gespeicherten Angaben gilt das Ziel der laufenden Woche, für Entwürfe die frische Rechnung
  const p = u === stand.daten.u ? gueltigerPlan(stand.daten, new Date()) : plan(u);
  const schluessel = JSON.stringify([u, stand.daten.eigene, p.kcal, p.p, p.water]);
  if (zwischenKontext?.schluessel !== schluessel)
    zwischenKontext = { schluessel, k: erstelleKontext(u, stand.daten.eigene, p) };
  return zwischenKontext.k;
}

// Nach dem Neuzeichnen steht der Tastaturfokus wieder auf demselben Knopf
function fokusSelektor(): string {
  const e = document.activeElement as HTMLElement | null;
  if (!e || e === document.body) return '';
  if (e.id) return '#' + CSS.escape(e.id);
  if (!e.dataset.a) return '';
  const zusatz = (['v', 'k', 's'] as const)
    .map((k) => (e.dataset[k] !== undefined ? `[data-${k}="${CSS.escape(e.dataset[k]!)}"]` : ''))
    .join('');
  return `[data-a="${CSS.escape(e.dataset.a)}"]${zusatz}`;
}

function setzeFokus(selektor: string, wurzel: HTMLElement): void {
  const frei = !document.activeElement || document.activeElement === document.body || document.activeElement === wurzel;
  if (selektor && frei) wurzel.querySelector<HTMLElement>(selektor)?.focus({ preventScroll: true });
}

/** Gibt es den Knopf nicht mehr, steht der Fokus auf der Überschrift statt im Nichts */
function fokusUeberschrift(): void {
  const h = $('#app').querySelector('h1');
  if (!h) return;
  h.tabIndex = -1;
  h.focus({ preventScroll: true });
}

/** Der gewählte Filter soll in seiner Leiste zu sehen sein; die Seite selbst bleibt stehen */
function zeigeGewaehlte(): void {
  for (const chip of document.querySelectorAll<HTMLElement>('.tabs [aria-pressed=true]')) {
    const leiste = chip.parentElement!;
    const rand = leiste.getBoundingClientRect();
    const c = chip.getBoundingClientRect();
    const abstand = 18;
    if (c.right > rand.right - abstand) leiste.scrollLeft += c.right - rand.right + abstand;
    else if (c.left < rand.left + abstand) leiste.scrollLeft += c.left - rand.left - abstand;
  }
}

export function zeichne(): void {
  const fokus = fokusSelektor();
  $('#app').innerHTML = seiten[ansicht.view]!.zeichne().wert;
  zeigeGewaehlte();
  setzeFokus(fokus, $('#app'));
  if (fokus && document.activeElement === document.body) fokusUeberschrift();
}

/** Womit das Fenster geöffnet wurde */
let oeffner = '';

export function fokusNachSchliessen(): void {
  if (fenster().open || document.activeElement !== document.body) return;
  setzeFokus(oeffner, $('#app'));
  if (document.activeElement === document.body) fokusUeberschrift();
}

/** Neu zeichnen, ohne die Scrollposition zu verlieren */
export function neuZeichnen(): void {
  const y = scrollY;
  zeichne();
  scrollTo(0, y);
}

// Die Zurück-Taste von Handy und Browser führt eine Ansicht zurück statt aus der App
const markiere = (): void => {
  try {
    history.pushState({ app: 1 }, '');
  } catch {
    // Manche Browser begrenzen die Zahl der Einträge
  }
};

export function merk(): void {
  if (ansicht.view !== 'wel' && ansicht.view !== 'on') {
    ansicht.hist.push([ansicht.view, ansicht.tab, ansicht.mixStep]);
    if (ansicht.hist.length > 30) ansicht.hist.shift();
  }
  markiere();
}

/** Zuletzt gezeigte Seite: „zurueck“ setzt ansicht.view schon vor dem Zeichnen um */
let gezeigt = '';

export function go(view: string, ohneMerken = false): void {
  versteckeMeldung();
  if (!ohneMerken) merk();
  ansicht.view = view;
  // „Bewegung“ zeigt und speichert immer den heutigen Tag
  if (view === 'heute' || view === 'fit') ansicht.day = 0;
  zeichne();
  scrollTo(0, 0);
  document.title = `${seiten[view]!.titel} – ${APP_NAME}`;
  fokusUeberschrift();
  const vorige = gezeigt;
  gezeigt = view;
  if (vorige !== view) seiten[vorige]?.verlassen?.();
}

export function zurueck(): void {
  const h = ansicht.hist.pop();
  if (!h) return go('heute', true);
  [ansicht.view, ansicht.tab, ansicht.mixStep] = h;
  go(ansicht.view, true);
}

/** Nach „Angaben ändern“ dorthin zurück, wo man herkam */
export function heim(): void {
  const v = ansicht.von;
  ansicht.von = null;
  if (!v) return go('heute', true);
  ansicht.hist.pop();
  [ansicht.view, ansicht.tab, ansicht.mixStep] = v.s;
  go(ansicht.view, true);
  if (v.plan) aktionen.plan!({}, document.body);
}

export function startZurueckTaste(): void {
  addEventListener('popstate', () => {
    if (fenster().open) {
      fenster().close();
      return markiere();
    }
    const eigene = seiten[ansicht.view]?.zurueckTaste;
    if (eigene) {
      eigene();
      return markiere();
    }
    if (ansicht.view !== 'wel' && (ansicht.hist.length || ansicht.view !== 'heute')) zurueck();
  });
}

/** Fenster von unten. gleicheStelle: nach einer Änderung im Fenster nicht nach oben springen. */
export function sheet(titel: string, inhalt: Wert, gleicheStelle = false): void {
  const d = fenster();
  const y = d.scrollTop;
  const fokus = fokusSelektor();
  const toast = $('#toast');
  // Eine alte Meldung würde im neu geöffneten Fenster Felder verdecken
  const mitnehmen = d.open && toast.style.display === 'flex';
  if (!d.open) versteckeMeldung();
  document.body.append(toast);
  d.innerHTML = html`<div class="sh"><div class="head"><h2>${titel}</h2><button class="ib" data-a="close" aria-label="Schließen">${ic('x')}</button></div>${inhalt}</div>`.wert;
  d.setAttribute('aria-label', titel);
  if (!d.open) {
    oeffner = fokus;
    // Direkt nach dem Start gibt es noch keinen Eintrag: „Zurück“ würde die App verlassen
    if (!history.state) markiere();
    d.showModal();
  } else {
    setzeFokus(fokus, d);
    if (document.activeElement === document.body || document.activeElement === d) {
      const h = d.querySelector('h2')!;
      h.tabIndex = -1;
      h.focus({ preventScroll: true });
    }
  }
  if (mitnehmen) d.append(toast);
  d.scrollTop = gleicheStelle ? y : 0;
}

export function close(): void {
  if (fenster().open) fenster().close();
}

let meldungUhr: ReturnType<typeof setTimeout> | undefined;
export const versteckeMeldung = (): void => {
  $('#toast').style.display = 'none';
};

/** Nach einer neuen Änderung würde ein altes „Rückgängig“ diese mit verwerfen */
export const versteckeRueckgaengig = (): void => {
  if ($('#toast').querySelector('button')) versteckeMeldung();
};

/** Der Knopf der Meldung ist jetzt unsichtbar: der Fokus darf nicht im Nichts landen */
function fokusNachMeldung(meldung: HTMLElement): void {
  const aktiv = document.activeElement;
  if (aktiv && aktiv !== document.body && !meldung.contains(aktiv)) return;
  if (!fenster().open) return fokusUeberschrift();
  const h = fenster().querySelector('h2');
  if (!h) return;
  h.tabIndex = -1;
  h.focus({ preventScroll: true });
}

/** Kurze Meldung unten, auf Wunsch mit „Rückgängig“ */
export function toast(text: string, rueckgaengig?: () => void, knopf = 'Rückgängig'): void {
  const o = $('#toast');
  o.innerHTML = html`<span>${text}</span>${rueckgaengig && html`<button>${knopf}</button>`}`.wert;
  (fenster().open ? fenster() : document.body).append(o);
  o.style.display = 'flex';
  if (rueckgaengig) {
    o.querySelector('button')!.onclick = () => {
      rueckgaengig();
      versteckeMeldung();
      zeichne();
      fokusNachMeldung(o);
    };
  }
  clearTimeout(meldungUhr);
  meldungUhr = setTimeout(versteckeMeldung, rueckgaengig ? 10_000 : 5000);
}

const hinweise = new Map<string, Html>();

/** Bleibender Hinweis oben. text = null entfernt ihn. */
export function hinweis(id: string, text: string | null, knopf?: { a: string; text: string }): void {
  if (text === null) hinweise.delete(id);
  else
    hinweise.set(
      id,
      html`<div class="hw"><span class="g">${text}</span>${knopf && html`<button class="btn s" data-a="${knopf.a}">${knopf.text}</button>`}</div>`,
    );
  $('#hinweis').innerHTML = html`${[...hinweise.values()]}`.wert;
}
