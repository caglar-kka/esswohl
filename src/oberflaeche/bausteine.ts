// Kleine Bausteine, die auf vielen Seiten vorkommen
import { SYMBOLPFADE, type SymbolName } from '../inhalte/symbolpfade';
import type { Naehrwerte } from '../typen';
import { stand } from '../zustand';
import { html, type Html, type Wert } from './html';

export const ic = (name: SymbolName): Html =>
  html`<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${SYMBOLPFADE[name]}"/></svg>`;

export interface KnopfAngaben {
  /** zusätzliche Klassen: s = schwach, m = Markenfarbe */
  art?: string;
  wert?: string | number;
}

export const btn = (aktion: string, inhalt: Wert, { art = '', wert }: KnopfAngaben = {}): Html =>
  html`<button class="btn ${art}" data-a="${aktion}" ${wert !== undefined && html`data-v="${wert}"`}>${inhalt}</button>`;

export const chip = (aktion: string, wert: string, name: Wert, an: boolean, k = ''): Html =>
  html`<button class="chip" data-a="${aktion}" data-k="${k}" data-v="${wert}" aria-pressed="${String(an)}">${name}</button>`;

/** Große Auswahlkarte */
export const opt = (k: string, wert: string | number, an: boolean, symbol: SymbolName, titel: string, text: string): Html =>
  html`<button class="opt" data-a="set" data-k="${k}" data-v="${wert}" aria-pressed="${String(an)}"><span class="oi">${ic(symbol)}</span><span><b>${titel}</b><span class="mut">${text}</span></span></button>`;

/** Suchfeld mit Vorschlägen; mode sagt, was beim Antippen passiert */
export const finder = (mode: string, label: string, beispiel: string): Html =>
  html`<label>${label}<input id="f-${mode}" data-find="${mode}" type="search" autocomplete="off" placeholder="${beispiel}"></label><div class="hits" id="h-${mode}" aria-live="polite"></div>`;

export const scene = (...zeichen: string[]): Html =>
  html`<div class="scene" aria-hidden="true">${zeichen.map((x) => html`<span>${x}</span>`)}</div>`;

/** Kopf einer Unterseite mit Zurück-Pfeil */
export const head = (titel: string, darunter: Wert = ''): Html =>
  html`<div class="sec"><div class="row"><button class="ib" style="margin-left:-12px" data-a="zur" aria-label="Zurück">${ic('left')}</button><h1 style="font-size:28px">${titel}</h1></div>${darunter}</div>`;

export const planBtn = (stil = 'background:var(--soft);color:var(--vt)'): Html =>
  html`<button class="ib" style="${stil}" data-a="plan" aria-label="Mein Plan">${ic('user')}</button>`;

/** Herz an jedem Gericht und Shake. Nie in einen anderen Knopf setzen. */
export function herz(name: string, klasse = 'ib', text: Wert = ''): Html {
  const an = stand.daten.fav.includes(name);
  return html`<button class="${klasse} herz" data-a="herz" data-v="${name}" aria-pressed="${String(an)}" aria-label="Favorit: ${name}">${ic('heart')}${text}</button>`;
}

/** Oben rechts: alle Favoriten */
export const favBtn = (stil = 'background:var(--soft);color:var(--vt)'): Html =>
  html`<button class="ib" style="${stil}" data-a="favoriten" aria-label="Deine Favoriten">${ic('heart')}</button>`;

/** „Für wie viele kochst du?“ */
export const persWahl = (pers: number): Html =>
  html`<div class="row sp" style="margin:10px 0 12px"><span class="g">Für wie viele kochst du?<br><span class="mut">Eingetragen wird nur deine Portion.</span></span><button class="ib" style="background:var(--soft);color:var(--vt)" data-a="pers" data-v="-1" aria-label="Eine Person weniger" ${pers < 2 && html`disabled`}>${ic('minus')}</button><b class="num" aria-live="polite">${pers}</b><button class="ib" style="background:var(--soft);color:var(--vt)" data-a="pers" data-v="1" aria-label="Eine Person mehr" ${pers > 5 && html`disabled`}>${ic('plus')}</button></div>`;

const MENUE: readonly (readonly [string, SymbolName, string] | null)[] = [
  ['heute', 'home', 'Heute'],
  ['tag', 'cal', 'Tagebuch'],
  null,
  ['ideen', 'cup', 'Vorschläge'],
  ['kauf', 'cart', 'Einkauf'],
];

export const nav = (aktiv: string): Html =>
  html`<nav aria-label="Hauptmenü">${MENUE.map((n) =>
    n
      ? html`<button data-a="go" data-v="${n[0]}" ${aktiv === n[0] && html`aria-current="page"`}>${ic(n[1])}${n[2]}</button>`
      : html`<button class="plus" data-a="add" aria-label="Hinzufügen">${ic('plus')}</button>`,
  )}</nav>`;

type Makros = Pick<Naehrwerte, 'p' | 'c' | 'f'>;

const MAKROS = [
  ['p', 'Eiweiß', 4],
  ['c', 'Kohlenhydr.', 4],
  ['f', 'Fett', 9],
] as const;

export const mline = (s: Makros): Html =>
  html`<span class="ml">${MAKROS.map(([q, n]) => html`<span style="white-space:nowrap"><i class="dot" style="background:var(--${q})"></i>${Math.round(s[q])} g ${n}</span>`)}</span>`;

/** Balken: woraus die Energie kommt */
export function stack(s: Makros): Html {
  const e = s.p * 4 + s.c * 4 + s.f * 9 || 1;
  return html`<div class="stack" aria-hidden="true">${MAKROS.map(([q, , x]) => html`<i style="width:${((s[q] * x) / e) * 100}%;background:var(--${q})"></i>`)}</div>`;
}
