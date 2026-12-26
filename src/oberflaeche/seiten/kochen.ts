// „Kochen“: Zutaten antippen, passende Rezepte sehen oder ein eigenes mischen
import { DIABETES_SICHTBAR } from '../../app';
import { slotName } from '../../inhalte/daten';
import { MEIDE } from '../../inhalte/regeln';
import { clash, okFood, partner } from '../../kern/ausschluss';
import { khOk } from '../../kern/bedarf';
import { anZielAnpassen, eigenesRezept, freierName, kochtreffer, mengeAendern, nameVergeben, passung, rezepteZum, startMenge, unterschied, vorrat } from '../../kern/kochen';
import { anteil } from '../../kern/vorschlaege';
import { neueId } from '../../kern/kennung';
import { iso } from '../../kern/datum';
import { entry, fmt, sum } from '../../kern/mengen';
import { findFoods, gleich, kurz, rank } from '../../kern/suche';
import { eintraege, fuegeEin, type Zuruecknahme } from '../../kern/tagebuch';
import { zeit } from '../../kern/zeit';
import { k5, r0 } from '../../kern/zahlen';
import type { Zutat } from '../../typen';
import { aendere, stand } from '../../zustand';
import { bearbeitung, geaendert, type Bearbeitung } from '../bearbeitung';
import { btn, chip, finder, herz, ic, mline, stack } from '../bausteine';
import { fth, glasBild, tellerBild } from '../bilder';
import { html, type Html, type Wert } from '../html';
import { ideen } from '../ideenStand';
import { bild, merkeVorschlag } from '../karten';
import { ansicht, close, element, go, kontext, merk, neuZeichnen, sheet, toast, versteckeMeldung, versteckeRueckgaengig, zeichne, zurueck, type Modul } from '../steuerung';
import { frei, fuer, schluessel } from '../tagwahl';

const KATEGORIEN = {
  shake: [['obst', 'Obst'], ['joghurt', 'Quark und Joghurt'], ['fluessig', 'Milch und Saft'], ['nuesse', 'Nüsse'], ['getreide', 'Flocken'], ['gemuese', 'Gemüse'], ['suesse', 'Extras']],
  teller: [['k', 'Sattmacher'], ['e', 'Eiweiß'], ['g', 'Gemüse'], ['x', 'Extras']],
} as const;

/** Auf der Seite „Rezept ändern“ gelten alle Schritte für die Bearbeitung, sonst für die eigene Mischung */
const inArbeit = (): Bearbeitung | null => (ansicht.view === 'rezept' ? bearbeitung.akt : null);

const istShake = (): boolean => {
  const b = inArbeit();
  return b ? b.original.type === 'shake' : ideen.mk === 'shake';
};

/** Die angetippten Zutaten, ohne alles, was inzwischen nicht mehr zu den Angaben passt */
function mischung(): Zutat[] {
  const k = kontext();
  return (inArbeit()?.z ?? stand.daten.mix[ideen.mk]).filter(([i]) => okFood(k.F, k.u, i));
}
export const bearbeiteteZutaten = mischung;

/** Schreibt dorthin, wo gerade gelesen wird; ein späteres „Rückgängig“ trifft dieselbe Stelle */
function schreiber(): (z: Zutat[]) => void {
  const b = inArbeit();
  if (b)
    return (z) => {
      // Ein altes „Rückgängig“ würde diese Änderung wieder verwerfen
      versteckeRueckgaengig();
      b.z = z;
      const s = sum(kontext().F, z);
      element('#ansage').textContent = `${k5(s.k)} kcal, ${r0(s.p)} g Eiweiß`;
    };
  const mix = ideen.mk;
  return (z) =>
    aendere((s) => {
      s.mix[mix] = z;
      s.mixTag = iso(new Date());
    });
}

const setzeMischung = (z: Zutat[]): void => schreiber()(z);

/** Anteil am Tagesziel; beim Ändern zählt, was das Original ist (reine Snacks klein) */
const zielAnteil = (): number => {
  const b = inArbeit();
  return b ? anteil(b.original.t, istShake()) : istShake() ? 0.15 : 0.3;
};

const urteil = (kcal: number): string => {
  const shake = istShake();
  return passung(kcal, kontext().P.kcal, shake, !shake && !!inArbeit() && zielAnteil() < 0.3);
};

const zuVieleKh = (z: Zutat[]): boolean => {
  const { F, u, P } = kontext();
  return !!u.dia && !khOk(u, P.kcal, sum(F, z), P.kcal * zielAnteil());
};

/** Beim Ändern eines Rezepts: Werte und Passung bleiben oben stehen */
function werteLeiste(z: Zutat[], b: Bearbeitung): Html {
  const { F } = kontext();
  const s = sum(F, z);
  return html`<div class="werte"><p><b class="num">${k5(s.k)} kcal</b> ${!frei() && z.length > 0 && html`<span class="sm">${urteil(s.k)}</span>`}</p><p class="sm">${mline(s)}</p><p class="sm"><b>${unterschied(F, b.original.z, z)}</b></p>${zuVieleKh(z) && html`<p class="sm warn">Ziemlich viele Kohlenhydrate auf einmal.</p>`}</div>`;
}

export function sammeln(z: Zutat[]): Html {
  const b = inArbeit();
  const k = kontext();
  const { F, u } = k;
  const shake = istShake();
  const sel = z.map((a) => a[0]);
  const kategorien = KATEGORIEN[shake ? 'shake' : 'teller'];
  const cat = kategorien.find((c) => c[0] === ideen.cat)?.[0] ?? kategorien[0][0];
  const quelle = rezepteZum(shake);
  const passt = new Set(z.length ? partner(F, u, sel, quelle, shake).slice(0, 14) : []);
  const haeufig: Record<string, number> = {};
  for (const t of quelle) for (const [i] of t.z) haeufig[i] = (haeufig[i] || 0) + 1;
  const gesehen = new Set<string>();
  const liste = Object.keys(F)
    .filter((i) => okFood(F, u, i) && haeufig[i] && (shake ? F[i]!.mg === cat : F[i]!.r === cat))
    .sort((a, b) => haeufig[b]! - haeufig[a]!)
    .filter((i) => {
      const g = F[i]!.gr || i;
      return !gesehen.has(g) && !!gesehen.add(g);
    });
  const n = ideen.more * 99 + 12;
  const daheim = vorrat(k, stand.daten.home, shake);
  const ablage =
    !b &&
    z.length > 0 &&
    html`<div class="tray">${ideen.tray && html`<div class="chips">${sel.map((i) => html`<button class="chip" data-a="mixadd" data-v="${i}" aria-label="${kurz(F, i)} entfernen">${kurz(F, i)} ×</button>`)}</div><div style="margin-bottom:10px">${btn('step', 'Eigenes Rezept', { art: 's', wert: 'mengen' })}</div>`}<div class="row sp"><button class="link" data-a="tray" aria-expanded="${String(ideen.tray)}"><b>${z.length} ${z.length === 1 ? 'Zutat' : 'Zutaten'}</b> ${ideen.tray ? 'zuklappen' : 'ansehen'}</button><button class="btn" data-a="step" data-v="rezepte" style="width:auto">Rezepte finden</button></div></div>`;
  const kopf = b
    ? html`${werteLeiste(z, b)}<h2 style="margin-top:12px">Zutat hinzufügen</h2><p class="mut" style="margin:4px 0 12px">Antippen nimmt sie dazu, noch einmal antippen wieder weg.</p>`
    : html`<div class="seg" style="margin-bottom:16px"><button data-a="mk" data-v="shake" aria-pressed="${String(shake)}">Shake</button><button data-a="mk" data-v="teller" aria-pressed="${String(!shake)}">Essen</button></div><div class="row sp" style="flex-wrap:wrap;gap:8px"><h2>Was hast du zu Hause?</h2>${z.length > 0 && html`<button class="btn s" data-a="clear" style="width:auto;min-height:44px">Alle entfernen</button>`}</div><p class="mut" style="margin:4px 0 12px">Tippe so viele an, wie du willst. Danach siehst du passende Rezepte.</p>`;
  return html`${kopf}${!b && !z.length && daheim.length > 0 && html`<button class="btn s" data-a="vorrat" style="margin-bottom:14px">${ic('home')}Alles von zu Hause nehmen (${daheim.length})</button>`}${finder('mix', 'Zutat suchen', shake ? 'zum Beispiel Mango' : 'zum Beispiel Zucchini')}
  <div class="chips" style="margin:16px 0 12px">${kategorien.map(([v, name]) => chip('cat', v, name, v === cat))}</div><div class="pick">${liste.slice(0, n).map((i) => {
    const an = sel.some((x) => gleich(F, x, i));
    return html`<button data-a="mixadd" data-v="${i}" aria-pressed="${String(an)}">${fth(F, i)}<span>${kurz(F, i)}</span>${an ? html`<i class="ok">${ic('check')}</i>` : passt.has(i) && html`<i class="fits">passt</i>`}</button>`;
  })}</div>${liste.length > n && html`<button class="btn s" data-a="more" style="margin-top:12px">Alle ${liste.length} zeigen</button>`}
  ${ablage}${!!b && html`<div style="margin-top:16px">${btn('step', 'Fertig', { wert: 'mengen' })}</div>`}`;
}

function rezepte(sel: string[]): Html {
  const k = kontext();
  const { F, u } = k;
  const shake = istShake();
  const alle = kochtreffer(k, { shake, auswahl: sel, zuHause: stand.daten.home, fehlen: ideen.mf, dauer: ideen.mz });
  const l = alle.slice(0, 8 + ideen.more * 10);
  const meiste = l[0]?.n ?? 0;
  const wahl = (aktion: string, gewaehlt: number, werte: readonly (readonly [number, string])[]): Html =>
    html`<div class="seg klein">${werte.map(([v, n]) => html`<button data-a="${aktion}" data-v="${v}" aria-pressed="${String(gewaehlt === v)}">${n}</button>`)}</div>`;
  const leer = !l.length
    ? html`<p class="note" style="margin:10px 0">${ideen.mf < 9 || ideen.mz ? 'Damit gibt es kein Rezept. Stell oben „Egal“ ein.' : 'Dafür gibt es noch kein Rezept. Mit „Eigenes Rezept“ kannst du trotzdem etwas daraus machen.'}</p>`
    : meiste < sel.length && html`<p class="note" style="margin:8px 0">Kein Rezept enthält alle ${sel.length} Zutaten zusammen. Diese Rezepte passen am besten:</p>`;
  const zeilen = l.map(({ t, n, fehlt, b }, i) => {
    const ueberschrift =
      sel.length > 1 && n !== l[i - 1]?.n && html`<h3 style="margin:16px 0 2px">Mit ${n === sel.length ? 'allen' : n} deiner Zutaten</h3>`;
    const dauer = !shake && `${zeit(t)} Min.${/über Nacht/.test(t.how || '') ? ' und über Nacht' : ''}, `;
    return html`${ueberschrift}<div class="item"><button class="row g" data-a="open" data-v="${merkeVorschlag(b)}"><span class="th">${bild(b)}</span><span class="g"><b>${t.n}</b><span class="rz">${dauer}${k5(b.s.k)} kcal${!!u.dia && html`, <span class="nw">${r0(b.s.c)} g Kohlenhydrate</span>`}</span><span class="rz" style="color:var(--ink)">${fehlt.length ? `Es fehlt: ${fehlt.map((x) => kurz(F, x)).join(', ')}` : 'Alles da'}</span></span></button>${herz(t.n)}</div>`;
  });
  const mehr = alle.length > l.length && html`<div style="margin-top:14px">${btn('more', `Mehr zeigen (${alle.length - l.length})`, { art: 's' })}</div>`;
  return html`<p class="sm" style="margin-bottom:6px">Mit: <b>${sel.map((i) => kurz(F, i)).join(', ')}</b></p><p class="mut" style="margin:10px 0 5px">So viele Zutaten dürfen fehlen:</p>${wahl('mf', ideen.mf, [[0, 'Keine'], [1, '1'], [3, 'Bis 3'], [9, 'Egal']])}${!shake && html`<p class="mut" style="margin:10px 0 5px">So lange darf es dauern:</p>${wahl('mz', ideen.mz, [[15, '15 Min.'], [30, '30 Min.'], [0, 'Egal']])}`}${leer}${l.length > 0 && !shake && html`<p class="mut" style="margin-top:8px">Öl und Gewürze bitte selbst prüfen.</p>`}${zeilen}${mehr}<button class="btn s" data-a="step" data-v="mengen" style="margin-top:16px">Lieber eigenes Rezept</button>`;
}

export function mengen(z: Zutat[]): Html {
  const bearbeitet = inArbeit();
  const k = kontext();
  const { F, P } = k;
  const shake = istShake();
  const s = sum(F, z);
  const [a, b, c] = shake ? [0.1, 0.27, 0.45] : [0.22, 0.36, 0.6];
  const lo = P.kcal * a;
  const hi = P.kcal * b;
  const max = P.kcal * c;
  const wort = urteil(s.k);
  const sel = z.map((x) => x[0]);
  const bitter = shake && sel.some((i) => clash(F, sel.filter((x) => x !== i), i));
  const hinweise = html`${zuVieleKh(z) && html`<p class="note" style="margin-top:12px">Das sind ziemlich viele Kohlenhydrate auf einmal. Nimm weniger Obst oder Sattmacher und mehr Gemüse oder Eiweiß.</p>`}${bitter && html`<p class="note" style="margin-top:12px">Ananas, Kiwi und Papaya werden mit Milch oder Soja schnell bitter. Gleich trinken oder tauschen.</p>`}`;
  const knopf = (i: number, richtung: number, symbol: 'minus' | 'plus', name: string): Html =>
    html`<button class="ib" style="background:var(--soft)" data-a="mixm" data-k="${z[i]![0]}" data-v="${richtung}" aria-label="${name}">${ic(symbol)}</button>`;
  if (bearbeitet) {
    const eigen = !!bearbeitet.original.t.mine && stand.daten.mine.some((x) => x.t.n === bearbeitet.original.t.n);
    const aus = !z.length && html`disabled`;
    const zeilen = z.map(
      ([id, m], i) =>
        html`<div class="zt"><div class="row">${fth(F, id)}<span class="g"><b>${F[id]!.n}</b><br><span class="mut">${fmt(F, id, m)}</span></span></div><div class="row" style="margin-top:6px;gap:8px">${knopf(i, -1, 'minus', `${F[id]!.n} weniger`)}${knopf(i, 1, 'plus', `${F[id]!.n} mehr`)}<span class="g"></span><button class="btn s weg" data-a="mixweg" data-v="${id}" aria-label="${F[id]!.n} entfernen">${ic('trash')}Entfernen</button></div></div>`,
    );
    const vielLein = z.some(([i, m]) => i === 'leinsamen-geschrotet' && m > 15);
    return html`${werteLeiste(z, bearbeitet)}${hinweise}${vielLein && html`<p class="note" style="margin-top:12px">Höchstens 15 g geschroteter Leinsamen am Tag. Trink genug dazu.</p>`}<h2 class="gh">Zutaten</h2>${stand.daten.pers > 1 && html`<p class="mut">Die Mengen hier sind für 1 Person.</p>`}${!z.length&& html`<p class="note">Keine Zutat mehr da. Füge etwas hinzu.</p>`}${zeilen}<div style="display:grid;gap:10px;margin-top:16px">${btn('step', html`${ic('plus')}Zutat hinzufügen`, { art: 's', wert: 'sammeln' })}${!frei() && z.length > 0 && btn('finish', 'Mengen an mein Ziel anpassen', { art: 's' })}${geaendert(bearbeitet) && btn('rzoriginal', 'Zurück zum Original', { art: 's' })}${eigen && html`<button class="btn s" data-a="rzfrage" data-v="ersetzen" ${aus}>Änderungen speichern</button>`}<button class="btn ${bearbeitet.geplant ? '' : 's'}" data-a="rzfrage" data-v="neu" ${aus}>Nur speichern</button>${!bearbeitet.geplant && html`<button class="btn" data-a="rzfrage" data-v="eintragen" ${aus}>${ic('check')}Speichern und eintragen</button>`}</div>`;
  }
  return html`<div class="row"><span class="th" style="width:104px;height:104px">${shake ? glasBild(F, z) : tellerBild(F, z, 't')}</span><div class="g"><p class="num" style="font-size:34px">${k5(s.k)} <span style="font-size:17px">kcal</span></p><p class="sm" aria-live="polite">${frei() ? 'Dein eigenes Rezept' : wort}</p></div></div><div ${frei() && html`hidden`}><div class="zone"><u style="left:${(lo / max) * 100}%;width:${((hi - lo) / max) * 100}%"></u><s style="left:${Math.min(100, (s.k / max) * 100)}%"></s></div><p class="mut">Der dunkle Bereich passt zu dir: ${k5(lo)} bis ${k5(hi)} kcal</p></div><div style="margin:14px 0 8px">${stack(s)}</div><p class="sm">${mline(s)}</p>${hinweise}<h2 class="gh">Mengen</h2>${z.map(([id, m], i) => html`<div class="item">${fth(F, id)}<span class="g"><b>${F[id]!.n}</b><br><span class="mut">${fmt(F, id, m)}</span></span>${knopf(i, -1, 'minus', `${F[id]!.n} weniger`)}${knopf(i, 1, 'plus', `${F[id]!.n} mehr`)}</div>`)}<div style="display:grid;gap:10px;margin-top:16px">${!frei() && btn('finish', 'Mengen an mein Ziel anpassen', { art: 's' })}${btn('step', html`${ic('plus')}Zutat hinzufügen`, { art: 's', wert: 'sammeln' })}${btn('logmix', html`${ic('check')}Speichern und eintragen`)}</div>`;
}

export function kochenAnsicht(): Wert {
  const z = mischung();
  if (ansicht.mixStep === 'rezepte') return rezepte(z.map((a) => a[0]));
  return ansicht.mixStep === 'mengen' && z.length ? mengen(z) : sammeln(z);
}

/** Wer etwas Ausgeschlossenes sucht, erfährt warum, statt „Nichts gefunden“ */
function gesperrt(q: string): Html | null {
  const { F, u } = kontext();
  const aus = (i: string) => !okFood(F, u, i);
  const l = findFoods(F, q, aus).filter((a) => a[1] < 6);
  if (!l.length) return null;
  const g = Object.keys(F)
    .filter((i) => aus(i) && rank([F[i]!.n, ...(F[i]!.y || [])], q) < 6)
    .sort((a, b) => rank([kurz(F, a)], q) - rank([kurz(F, b)], q) || kurz(F, a).length - kurz(F, b).length);
  const i = g[0] ?? l[0]![0];
  return u.dia && MEIDE.has(i)
    ? html`<p class="note" style="margin-top:8px">„${kurz(F, i)}“ schlägt die App bei Diabetes nicht vor. Verboten ist das nicht.${DIABETES_SICHTBAR && html`<button class="link" style="display:block" data-a="go" data-v="dia">Passende Ideen ansehen</button>`}</p>`
    : html`<p class="note" style="margin-top:8px">„${kurz(F, i)}“ passt nicht zu dem, was du bei „Was nicht geht“ eingestellt hast.<button class="link" style="display:block" data-a="edit" data-v="nicht">Einstellung ändern</button></p>`;
}

function zutatTreffer(q: string): Html {
  if (q.trim().length < 2) return html``;
  const { F, u } = kontext();
  const shake = istShake();
  const a = findFoods(F, q, (i) => okFood(F, u, i) && (shake ? !!F[i]!.bls : !!F[i]!.r && F[i]!.r !== '-'));
  const echte = a.filter((x) => x[1] < 6);
  const l = (echte.length ? echte : a).slice(0, 5);
  if (!echte.length || (!echte.some((x) => x[1] < 1) && Object.keys(F).some((i) => !okFood(F, u, i) && rank([kurz(F, i)], q) < 1))) {
    const hinweis = gesperrt(q);
    if (hinweis) return hinweis;
  }
  return html`${l.length > 0 && !echte.length && html`<p class="mut" style="padding-top:8px">Meintest du …?</p>`}${l.map(([i]) => html`<button class="item" data-a="mixpick" data-v="${i}">${fth(F, i)}<b class="g">${F[i]!.gr || F[i]!.n}</b>${ic('plus')}</button>`)}${!l.length && html`<p class="mut" style="padding-top:8px">Nichts gefunden. Prüfe die Schreibweise.</p>`}`;
}

/** Antippen nimmt eine Zutat dazu oder wieder weg */
function umschalten(id: string): void {
  const { F } = kontext();
  const z = mischung();
  const da = z.findIndex((a) => gleich(F, a[0], id));
  // Eine wieder dazugenommene Zutat bekommt die Menge aus dem Original
  const menge = () => inArbeit()?.original.z.find((a) => a[0] === id)?.[1] ?? startMenge(F, istShake(), id);
  setzeMischung(da >= 0 ? z.filter((_, i) => i !== da) : [...z, [id, menge()]]);
  neuZeichnen();
}

function nameFenster(): void {
  sheet(
    'Wie soll dein Rezept heißen?',
    html`<label>Name<input id="mn" maxlength="40" value="${freierName(stand.daten.mine, istShake())}"></label><p class="mut" style="margin:10px 0 14px">Dein Rezept wird${fuer() || ' für heute'} eingetragen. Danach findest du es bei den Vorschlägen unter „Von dir“. Dort kannst du es fotografieren und teilen.</p>${btn('savemix', 'Speichern und eintragen')}`,
  );
}

function speichereRezept(): void {
  const feld = element<HTMLInputElement>('#mn');
  const name = feld.value.trim();
  if (!name) return feld.focus();
  if (nameVergeben(stand.daten.mine, name)) return toast('Diesen Namen gibt es schon');
  const shake = istShake();
  const mix = ideen.mk;
  const tag = schluessel();
  const slot = ideen.slotVonPlus ?? (shake ? 'sn' : eintraege(stand.daten.log, tag, 'mi').length ? 'ab' : 'mi');
  const rezept = { ...eigenesRezept(kontext().F, name, mischung(), shake), id: neueId() };
  const zutaten = stand.daten.mix[mix];
  let weg: Zuruecknahme = () => {};
  aendere((z) => {
    z.mine.push(rezept);
    weg = fuegeEin(z, tag, slot, [entry(rezept)]);
    z.mix[mix] = [];
  });
  ansicht.mixStep = 'sammeln';
  ideen.tray = false;
  ideen.slotVonPlus = null;
  const text = `${name}${fuer()} bei ${slotName(slot)} eingetragen`;
  close();
  go(ansicht.day ? 'tag' : 'heute');
  toast(text, () =>
    aendere((z) => {
      weg(z);
      z.mine = z.mine.filter((x) => x.id !== rezept.id);
      z.mix[mix] = zutaten;
    }),
  );
}

export const kochen: Modul = {
  suchen: { mix: zutatTreffer },
  aktionen: {
    mk({ v }) {
      ideen.mk = v === 'teller' ? 'teller' : 'shake';
      ideen.cat = '';
      ideen.more = 0;
      neuZeichnen();
    },
    cat({ v = '' }) {
      ideen.cat = v;
      ideen.more = 0;
      neuZeichnen();
    },
    mixadd: ({ v = '' }) => umschalten(v),
    mixpick({ v = '' }) {
      const { F } = kontext();
      if (mischung().some((a) => gleich(F, a[0], v))) toast('Ist schon dabei');
      else umschalten(v);
    },
    vorrat() {
      const k = kontext();
      const z = mischung();
      for (const i of vorrat(k, stand.daten.home, istShake()))
        if (!z.some((a) => gleich(k.F, a[0], i))) z.push([i, startMenge(k.F, istShake(), i)]);
      setzeMischung(z);
      neuZeichnen();
    },
    tray() {
      ideen.tray = !ideen.tray;
      neuZeichnen();
    },
    clear() {
      const mix = ideen.mk;
      const vorher = stand.daten.mix[mix];
      setzeMischung([]);
      neuZeichnen();
      toast('Alle Zutaten entfernt', () => aendere((z) => (z.mix[mix] = vorher)));
    },
    step({ v = 'sammeln' }) {
      // Sonst verdeckt die Meldung die Knöpfe unten
      versteckeMeldung();
      if (!inArbeit()) merk();
      ideen.more = 0;
      const b = inArbeit();
      if (b) b.schritt = v === 'mengen' ? 'mengen' : 'sammeln';
      else ansicht.mixStep = v;
      zeichne();
      scrollTo(0, 0);
    },
    // Der Pfeil bei den Rezepten führt immer zu den Zutaten
    zutaten() {
      const h = ansicht.hist.at(-1);
      if (h && h[0] === 'ideen' && h[1] === 'mix' && h[2] === 'sammeln') return zurueck();
      ansicht.mixStep = 'sammeln';
      ideen.more = 0;
      zeichne();
      scrollTo(0, 0);
    },
    mf({ v }) {
      ideen.mf = Number(v);
      neuZeichnen();
    },
    mz({ v }) {
      ideen.mz = Number(v);
      neuZeichnen();
    },
    mixm({ v, k }) {
      const { F } = kontext();
      const b = inArbeit();
      const z = mischung()
        // Beim Ändern eines Rezepts fällt nur über „Entfernen“ etwas weg
        .map(([i, m]): Zutat => [i, i === k ? mengeAendern(F, [i, m], Number(v)) || (b ? m : 0) : m])
        .filter((a) => a[1] > 0);
      if (!b && !z.length) ansicht.mixStep = 'sammeln';
      setzeMischung(z);
      neuZeichnen();
    },
    mixweg({ v = '' }) {
      const vorher = mischung();
      const setze = schreiber();
      setze(vorher.filter((a) => a[0] !== v));
      neuZeichnen();
      toast(`${kurz(kontext().F, v)} entfernt`, () => setze(vorher));
    },
    finish() {
      const vorher = mischung();
      const setze = schreiber();
      const z = anZielAnpassen(kontext(), mischung(), istShake(), zielAnteil());
      if (!z) return toast('Nur mit diesen Zutaten klappt das nicht. Nimm noch einen Sattmacher oder etwas mit Eiweiß dazu.');
      if (JSON.stringify(z) === JSON.stringify(vorher)) return toast('Die Mengen passen schon.');
      setzeMischung(z);
      neuZeichnen();
      toast(`Angepasst auf ${k5(sum(kontext().F, z).k)} kcal`, () => setze(vorher));
    },
    rzoriginal() {
      const b = inArbeit();
      if (!b) return;
      const vorher = b.z;
      const setze = schreiber();
      setze(b.start);
      neuZeichnen();
      toast('Wieder wie im Original', () => setze(vorher));
    },
    logmix: nameFenster,
    savemix: speichereRezept,
  },
};
