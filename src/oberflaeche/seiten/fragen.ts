// Die einzelnen Fragen der Einrichtung
import { GERICHTE, SHAKES, SLOTS } from '../../inhalte/daten';
import { ALLERGIEN, ALLTAG, GESCHMACK, KUECHE } from '../../inhalte/regeln';
import { ok, okFood } from '../../kern/ausschluss';
import { body, pace, plan } from '../../kern/bedarf';
import { findFoods } from '../../kern/suche';
import { options } from '../../kern/vorschlaege';
import { de } from '../../kern/zahlen';
import type { Nutzer } from '../../typen';
import { chip, finder, ic, opt, scene } from '../bausteine';
import { emojiUrl, fth } from '../bilder';
import { html, type Html, type Wert } from '../html';
import { kontext } from '../steuerung';
import { diaFragen, endDate, planHtml } from './planAnsicht';

const CARE = [
  ['s', 'Ich bin schwanger oder stille.'],
  ['k', 'Ich habe eine andere Krankheit, bei der ich auf Essen oder Trinken achten muss, zum Beispiel an Nieren oder Herz.'],
  ['e', 'Ich habe oder hatte eine Essstörung.'],
] as const;

const KUECHE_BILD: Record<string, string> = { d: '🥘', m: '🍝', o: '🧆', a: '🍜', x: '🌮', s: '🥣', h: '🍳' };
const GESCHMACK_BILD: Record<string, string> = {
  schokoladig: '🍫', beerig: '🍓', fruchtig: '🍑', tropisch: '🥭', nussig: '🥜', cremig: '🍌', frisch: '🍋',
  kaffee: '☕', gruen: '🥬',
};

/** Ausgewählte Lebensmittel zum Entfernen */
function ausgewaehlt(u: Nutzer, k: 'like' | 'hide'): Wert {
  const { F } = kontext(u);
  if (!u[k].length) return '';
  return html`<div class="chips" style="margin-top:10px">${u[k].map((i) => {
    const name = F[i]!.gr || F[i]!.n;
    return html`<button class="chip" aria-pressed="true" data-a="unpick" data-k="${k}" data-v="${i}" aria-label="${name} entfernen">${name} ×</button>`;
  })}</div>`;
}

/** Treffer im Suchfeld „Mag ich“ / „Mag ich nicht“ */
export function treffer(u: Nutzer, mode: 'like' | 'hide', q: string): Html {
  if (q.trim().length < 2) return html``;
  const { F } = kontext(u);
  const a = findFoods(F, q, mode === 'like' ? (i) => okFood(F, u, i) : () => true);
  const echte = a.filter((x) => x[1] < 6);
  const l = (echte.length ? echte : a).slice(0, 5);
  return html`${l.length && !echte.length ? html`<p class="mut" style="padding-top:8px">Meintest du …?</p>` : ''}${l.map(
    ([i]) => html`<button class="item" data-a="pick" data-k="${mode}" data-v="${i}">${fth(F, i)}<b class="g">${F[i]!.gr || F[i]!.n}</b>${ic('plus')}</button>`,
  )}${!l.length && html`<p class="mut" style="padding-top:8px">Nichts gefunden. Prüfe die Schreibweise.</p>`}`;
}

function wegBild(u: Nutzer, wochen: number): Html {
  const ab = u.goal === 'ab';
  const a = ab ? 34 : 104;
  const b = ab ? 104 : 34;
  const y = (t: number) => a + (b - a) * (t * t * (3 - 2 * t));
  const punkte = Array.from({ length: 21 }, (_, i) => `${30 + i * 14} ${y(i / 20)}`).join('L');
  const kg = u.kg!;
  const ziel = u.target!;
  return html`<svg class="way" viewBox="0 0 340 158" role="img" aria-label="Dein Weg von ${de(kg, 1)} auf ${de(ziel, 1)} kg"><path d="M${punkte}V134H30z" fill="var(--m)" opacity=".28"/><path d="M${punkte}" fill="none" stroke="var(--vt)" stroke-width="5" stroke-linecap="round"/>${[0.25, 0.5, 0.75].map((t) => html`<circle cx="${30 + t * 280}" cy="${y(t)}" r="5" fill="var(--card)" stroke="var(--vt)" stroke-width="3"/>`)}<circle cx="30" cy="${a}" r="9" fill="var(--vt)"/><image href="${emojiUrl('🏁')}" x="294" y="${b - 30}" width="32" height="32"/><g fill="var(--ink)" font-size="15" font-weight="600"><text x="18" y="${a - 18}">${de(kg, kg % 1 ? 1 : 0)} kg</text><text x="322" y="${b - 32}" text-anchor="end">${de(ziel, ziel % 1 ? 1 : 0)} kg</text></g><g fill="var(--mut)" font-size="14"><text x="18" y="153">Heute</text><text x="322" y="153" text-anchor="end">${endDate(wochen)}</text></g></svg>`;
}

/** Tempo-Kasten unter dem Wunschgewicht */
export function paceHtml(u: Nutzer): Html {
  const p = pace(u);
  if (!p) return html``;
  const x = plan(u);
  const ab = u.goal === 'ab';
  const schnell = ab && p.rate > 0.55;
  const grenze = !ab
    ? 'Mehr als 0,5 kg pro Woche wären vor allem Fett statt Muskeln.'
    : p.hi >= 0.9
      ? 'Bis 0,9 kg pro Woche gelten als gesundes Tempo. Schneller rechnet die App nicht.'
      : u.age! >= 65
        ? 'Ab 65 rechnet die App höchstens 0,5 kg pro Woche, damit Muskeln bleiben.'
        : `Für deinen Körper sind höchstens ${de(p.hi, 1)} kg pro Woche sinnvoll. Sonst wäre es zu wenig Essen.`;
  return html`<div class="note" style="margin-top:14px"><div class="row sp"><p class="num" style="font-size:25px">${de(p.rate, 1)} kg pro Woche</p>${
    p.rate === p.std ? html`<span class="tag">Unser Vorschlag</span>` : schnell && html`<span class="tag">Zügig</span>`
  }</div><p style="margin-top:4px">${p.weeks} ${p.weeks === 1 ? 'Woche' : 'Wochen'} mit ${de(x.kcal)} kcal am Tag</p></div><div class="tile" style="margin-top:12px;padding:10px 6px 6px">${wegBild(u, p.weeks)}</div>${
    schnell &&
    html`<p class="note" style="margin-top:12px"><b>Das ist anstrengender.</b> Du hast mehr Hunger und kannst Muskeln verlieren. Iss genug Eiweiß und mach zweimal pro Woche Kraftübungen. Fühlst du dich schlapp, stell es langsamer.</p>`
  }<p class="mut" style="margin-top:12px">${grenze}</p>`;
}

export const FRAGEN: Record<string, (u: Nutzer) => Html> = {
  diab: (u) =>
    html`<h1 class="q">Diabetes</h1><p style="margin:8px 0 12px">Einmal einstellen, dann passt sich die ganze App an: Essen, Shakes, Snacks, Trinken, Bewegung, Wochenplan und Wissen. Deine anderen Angaben bleiben erhalten.</p>${diaFragen(u)}`,

  ziel: (u) =>
    html`${scene('🥗', '🥤', '🏃')}<h1 class="q">Was möchtest du?</h1>${opt('goal', 'ab', u.goal === 'ab', 'down', 'Abnehmen', 'Langsam und ohne Hungern')}${opt('goal', 'halt', u.goal === 'halt', 'flat', 'Gewicht halten', 'Ausgewogen essen')}${opt('goal', 'zu', u.goal === 'zu', 'up', 'Zunehmen', 'Mehr Energie und Eiweiß, auch für Muskeln')}<p style="font-weight:600;margin:22px 0 4px">Trifft etwas davon auf dich zu?</p>${diaFragen(u)}${CARE.map(
      ([k, t]) =>
        html`<label class="row" style="min-height:48px;font-weight:400"><input type="checkbox" id="care-${k}" data-care="${k}" ${u.care.includes(k) && html`checked`} style="width:24px;height:24px;flex:none"><span>${t}</span></label>`,
    )}`,

  du: (u) => {
    const feld = (k: 'age' | 'cm' | 'kg', name: string, einheit: string) => {
      const w = u[k];
      return html`<label>${name}<input id="in-${k}" inputmode="decimal" value="${w === null ? '' : de(w, w % 1 ? 1 : 0)}" aria-describedby="err"><span class="mut">${einheit}</span></label>`;
    };
    const geschlecht = [['w', 'Frau'], ['m', 'Mann'], ['x', 'Keine Angabe']] as const;
    return html`${scene('📏', '👋', '⚖️')}<h1 class="q" style="margin-bottom:18px">Kurz zu dir</h1><div class="seg">${geschlecht.map(
      ([v, n]) => html`<button data-a="set" data-k="sex" data-v="${v}" aria-pressed="${String(u.sex === v)}">${n}</button>`,
    )}</div><div style="display:grid;gap:16px;margin-top:20px">${feld('age', 'Alter', 'Jahre')}${feld('cm', 'Größe', 'Zentimeter')}${feld('kg', 'Gewicht', 'Kilogramm')}</div>`;
  },

  alltag: (u) =>
    html`${scene('🛋️', '🚶', '🧰')}<h1 class="q">Wie sieht dein Alltag aus?</h1>${ALLTAG.map((p, i) => opt('pal', i, u.pal === i, p[1] as 'home', p[2], p[3]))}`,

  wunsch: (u) => {
    const b = body(u);
    const ziel = u.target!;
    const p = pace(u);
    return html`<h1 class="q">Dein Wunschgewicht</h1><p class="mut" style="margin:6px 0 18px">Normalbereich bei ${de(u.cm!)} cm: ${b.lo} bis ${b.hi} kg</p><div class="row sp"><button class="ib big" data-a="tgt" data-v="-1" aria-label="1 kg weniger">${ic('minus')}</button><p class="num" style="font-size:52px;color:var(--vt)">${de(ziel, ziel % 1 ? 1 : 0)}<span style="font-size:22px"> kg</span></p><button class="ib big" data-a="tgt" data-v="1" aria-label="1 kg mehr">${ic('plus')}</button></div>${
      p && p.hi > p.lo
        ? html`<label style="margin-top:26px">Wie schnell möchtest du ${u.goal === 'ab' ? 'abnehmen' : 'zunehmen'}?<input type="range" id="wk" step="0.1" min="${p.lo}" max="${p.hi}" value="${p.rate}"></label><div class="row sp mut"><span>${de(p.lo, 1)} kg pro Woche</span><span>${de(p.hi, 1)} kg pro Woche</span></div>`
        : ''
    }<div id="pc" aria-live="polite">${paceHtml(u)}</div>`;
  },

  mag: (u) =>
    html`<h1 class="q">Was schmeckt dir?</h1><p class="mut" style="margin:6px 0 16px">Tippe an, was du magst. Du kannst es auch leer lassen und später ändern.</p><h3 style="margin-bottom:10px">Essen</h3><div class="chips">${Object.entries(KUECHE).map(([k, n]) => chip('tog', k, `${KUECHE_BILD[k]} ${n}`, u.eat.includes(k), 'eat'))}</div><h3 style="margin:22px 0 10px">Shakes</h3><div class="chips">${Object.entries(GESCHMACK).map(([k, n]) => chip('tog', k, `${GESCHMACK_BILD[k]} ${n}`, u.taste.includes(k), 'taste'))}</div><div style="margin-top:24px">${finder('like', 'Das esse ich besonders gern (so viele du willst)', 'zum Beispiel Lachs')}${ausgewaehlt(u, 'like')}</div>`,

  nicht: (u) => {
    const k = kontext(u);
    const essart = [['alles', 'Ich esse alles'], ['vegetarisch', 'Vegetarisch'], ['vegan', 'Vegan']] as const;
    const leer = u.pal === null ? [] : SLOTS.filter(([s, , q]) => !options(k, s, k.P.kcal * q).length);
    return html`<h1 class="q" style="margin-bottom:16px">Was geht gar nicht?</h1><div class="seg">${essart.map(
      ([v, n]) => html`<button data-a="set" data-k="diet" data-v="${v}" aria-pressed="${String(u.diet === v)}">${n}</button>`,
    )}</div><div class="chips" style="margin-top:12px">${chip('pork', '', 'Kein Schweinefleisch', u.pork)}</div><h3 style="margin:22px 0 10px">Allergien und Unverträglichkeiten</h3><div class="chips">${Object.keys(ALLERGIEN).map((a) => chip('tog', a, a, u.no.includes(a), 'no'))}</div>${u.no.includes('Nüsse') && html`<p class="note" style="margin-top:8px">Mit „Nüsse“ fallen auch Erdnüsse weg. Verträgst du nur Erdnüsse nicht, tippe nur „Erdnüsse“ an.</p>`}<p class="mut" style="margin-top:8px">Du verträgst keine Laktose? Mit „Milch“ fallen alle Milchprodukte weg, auch laktosefreie. Ohne „Milch“ kannst du selbst laktosefreie Produkte nehmen.</p><div style="margin-top:24px">${finder('hide', 'Das mag ich nicht (so viele du willst)', 'zum Beispiel Pilze')}${ausgewaehlt(u, 'hide')}</div><p class="note" style="margin-top:16px">Für dich bleiben <b>${GERICHTE.filter((m) => ok(k.F, u, m.z)).length} Gerichte</b> und <b>${SHAKES.filter((t) => ok(k.F, u, t.z)).length} Shakes</b>.</p>${leer.map(
      (a) => html`<p class="note" style="margin-top:10px">Für ${a[1]} bleibt nichts übrig. Nimm einen Ausschluss zurück oder trag diese Mahlzeit später selbst ein.</p>`,
    )}<p class="mut" style="margin-top:16px">Prüfe bei Allergien trotzdem immer die Packung. Senf, Lupine, Weichtiere (zum Beispiel Muscheln) und Schwefel prüft die App nicht.</p>`;
  },

  plan: (u) => planHtml(u, { inEinrichtung: true }),
};
