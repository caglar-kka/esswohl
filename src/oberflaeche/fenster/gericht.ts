// Gericht oder Shake ansehen; ein Eintrag aus dem Tagebuch ansehen und ändern
import { SLOTS, slotName } from '../../inhalte/daten';
import { okFood, schwanger } from '../../kern/ausschluss';
import { addShop } from '../../kern/einkauf';
import { entry, fmt, mal } from '../../kern/mengen';
import { tippsZu, wuerze } from '../../kern/rezeptHinweise';
import {
  eintraege, entferne, ersetze, fuegeEin, type Zuruecknahme,
} from '../../kern/tagebuch';
import { gleich, kurz } from '../../kern/suche';
import { wochenTag } from '../../kern/woche';
import { zeitText } from '../../kern/zeit';
import { k5, r0 } from '../../kern/zahlen';
import type { Eintrag, Slot, Vorschlag, Zutat } from '../../typen';
import { aendere, stand } from '../../zustand';
import { bearbeitung, geaendert } from '../bearbeitung';
import { btn, herz, ic, mline, persWahl, stack } from '../bausteine';
import { nimmMit } from '../favoriten';
import { ideen, shSlot } from '../ideenStand';
import { fth, tellerBild } from '../bilder';
import { html, type Html, type Wert } from '../html';
import { bild, passtHinweis, vorschlagZu } from '../karten';
import { ansicht, close, fenster, go, neuZeichnen, sheet, toast, type Modul } from '../steuerung';
import { datum, essen, fuer, schluessel, tagesText } from '../tagwahl';
import { aendereMenge, eingetragen, gewaehlterSlot, KURZ, startFenster } from './eintragen';
import { macheFoto } from './foto';
import { teile } from './teilen';

const MIXEN = 'Feste Zutaten mit der Flüssigkeit 45 Sekunden mixen. Früchte dazugeben, noch 30 Sekunden mixen und gleich trinken.';
const BOHNE = /^(kichererbsen|kidneybohnen|weisse-bohnen|linsen-gekocht)$/;
const PORTIONEN = [
  [0.5, 'Halbe'],
  [1, 'Ganze'],
  [1.5, '1½'],
  [2, 'Doppelte'],
] as const;

const offen: {
  b: Vorschlag | null;
  s: Slot;
  q: number;
  /** Tag im Wochenplan, aus dem das Gericht geöffnet wurde */
  w: number | null;
  /** Beim Kochen angetippte Zutaten gelten als „Da“ */
  mx: string[];
} = { b: null, s: 'sn', q: 1, w: null, mx: [] };

const da = (x: string): boolean => stand.daten.home.includes(x) || offen.mx.some((i) => gleich(essen(), i, x));
/** Kennung des gezeigten Vorschlags für den Eintragen-Knopf */
let ansichtsId = '';
/** Der offene Tagebuch-Eintrag und sein Tag: um Mitternacht darf er nicht verloren gehen */
let eintrag: { s: Slot; id: string; tag: string } | null = null;

const portionWahl = (aktion: string, q: number): Html =>
  html`<p style="font-weight:600;margin:18px 0 8px">Welche Portion hast du gegessen?</p><div class="seg">${PORTIONEN.map(([w, n]) => html`<button data-a="${aktion}" data-v="${w}" aria-pressed="${String(q === w)}">${n}</button>`)}</div>`;
const mahlzeitWahl = (aktion: string, s: Slot): Html =>
  html`<p style="font-weight:600;margin:14px 0 8px">Welche Mahlzeit?</p><div class="seg">${SLOTS.map(([w]) => html`<button data-a="${aktion}" data-v="${w}" aria-pressed="${String(s === w)}">${KURZ[w]}</button>`)}</div>`;

const fotoKnoepfe = (name: string): Wert =>
  html`<button class="btn s" data-a="foto" data-v="${name}" aria-label="Eigenes Foto machen">${ic('cam')}${stand.fotos[name] ? 'Neues Foto' : 'Foto'}</button>`;
const fotoWeg = (name: string): Wert =>
  !!stand.fotos[name] && html`<button class="link" data-a="fotoweg" data-v="${name}">Mein Foto entfernen</button>`;

const symbolbild = (b: Vorschlag): Wert => !!b.t.img && !b.t.rez && !stand.fotos[b.t.n] && html`<small>Symbolbild</small>`;

const istGeplant = (): boolean => offen.w !== null && offen.w > wochenTag(stand.daten.week, new Date());

/** Was in der Schwangerschaft durchgegart sein muss; '' = nichts davon ist im Gericht */
function garHinweis(b: Vorschlag): string {
  const F = essen();
  // Eis, Cornflakes & Co. tragen vorsichtshalber alle Allergene: Fisch und Krebstiere zugleich sind nie wirklich drin
  const hat = (merkmal: string) =>
    b.z.some(([i]) => {
      const a = F[i]!.a;
      return a.includes(merkmal) && !(a.includes('fische') && a.includes('krebstiere'));
    });
  const teile = [
    b.z.some(([i]) => /^(ei|spiegelei|ruehrei)$/.test(i)) && 'Ei',
    hat('fleisch') && 'Fleisch',
    hat('fische') && 'Fisch',
    hat('krebstiere') && 'Garnelen',
  ].filter((x): x is string => Boolean(x));
  if (teile.join() === 'Ei') return 'Das Ei muss ganz durchgegart sein, auch das Eigelb.';
  const letzter = teile.pop();
  if (!letzter) return '';
  return `${teile.length ? `${teile.join(', ')} und ` : ''}${letzter} immer ganz durchgaren.`;
}

function gerichtFenster(gleicheStelle = false): void {
  const b = offen.b!;
  const { s, q } = offen;
  const { u, pers, week } = stand.daten;
  const geplant = istGeplant();
  const F = essen();
  const hinweis = passtHinweis(b);
  const beispiel = ansicht.view === 'dia' && !u.dia;
  const gewuerze = wuerze(b);
  const durchgaren = schwanger(u) && garHinweis(b);
  sheet(
    b.t.n,
    html`<div class="pic" style="border-radius:20px">${bild(b)}${symbolbild(b)}</div><div class="three">${fotoKnoepfe(b.t.n)}<button class="btn s" data-a="sharedish">${ic('share')}Teilen</button>${herz(b.t.n, 'btn s', 'Favorit')}</div><button class="btn s" data-a="aendern" style="margin-top:8px">${ic('pen')}Rezept ändern</button>${fotoWeg(b.t.n)}<p class="num" style="font-size:36px;margin:16px 0 8px">${k5(b.s.k)} <span style="font-size:17px">kcal ${beispiel ? 'als Beispielportion' : 'für deine Portion'}</span></p>${beispiel && html`<p class="mut" style="margin-bottom:8px">Wie viel passt, hängt von der Person ab.</p>`}${stack(b.s)}<p class="sm" style="margin-top:8px">${mline(b.s)}</p>${!!b.boost && html`<p class="note" style="margin-top:14px">Mit 100 g Magerquark extra für mehr Eiweiß. Diese Mischung ist noch nicht probiert.</p>`}${!!hinweis && html`<p class="note" style="margin-top:14px"><b>Achtung:</b> ${hinweis}</p>`}<h3 style="margin:20px 0 2px">Zutaten${pers > 1 && ` für ${pers} Personen`}</h3><p class="mut">Tippe an, was du schon zu Hause hast.</p>${b.z.some((a) => BOHNE.test(a[0])) && html`<p class="mut">Gekochte Bohnen, Linsen und Kichererbsen gibt es fertig in Dose oder Glas.</p>`}${gewuerze && html`<p class="mut">Außerdem brauchst du: ${gewuerze}. Das kommt nicht automatisch auf die Einkaufsliste.</p>`}${b.z.map(([x, m]) => {
      const hat = da(x);
      return html`<button class="item" data-a="have" data-v="${x}" aria-pressed="${String(hat)}">${fth(F, x)}<span class="g"><b>${F[x]!.n}</b><br><span class="mut">${fmt(F, x, m * pers)}</span></span><span class="hv ${hat ? 'on' : ''}">${hat ? html`${ic('check')}Da` : 'Fehlt'}</span></button>`;
    })}${persWahl(pers)}<button class="btn s" data-a="shopone">${ic('cart')}Fehlendes auf die Einkaufsliste</button><h3 style="margin:18px 0 6px">So geht’s</h3>${!b.t.mine && html`<p class="mut" style="margin-bottom:6px">Dauert ${zeitText(b.t)}</p>`}${b.t.mine === 2 && html`<p class="note" style="margin-bottom:8px">Diese Anleitung gehört zum Original. Pass sie an deine Zutaten an.</p>`}<p>${b.t.mine === 1 ? 'Dein eigenes Rezept.' : b.type === 'shake' ? MIXEN : (b.t.how ?? '')}</p>${tippsZu(b, u).map((t) => html`<p class="mut" style="margin-top:8px">${t}</p>`)}${!!durchgaren && html`<p class="note" style="margin-top:12px"><b>Schwanger?</b> ${durchgaren}</p>`}<p class="mut" style="margin:14px 0">Bei Allergien bitte immer die Packung prüfen.</p>${geplant ? html`<p class="note">Geplant für ${tagesText(datum(offen.w! - wochenTag(week, new Date())), { weekday: 'long' })}, ${slotName(s)}. Eintragen kannst du es an dem Tag.</p>` : html`${portionWahl('dq', q)}${mahlzeitWahl('ds', s)}<button class="btn" data-a="log" data-v="${ansichtsId}" data-s="${s}" data-q="${q}" style="margin-top:16px">${ic('plus')}Eintragen${fuer()}, ${k5(b.s.k * q)} kcal</button>`}${!!b.t.mine && html`<button class="link" style="margin-top:12px" data-a="minedel">Dieses Rezept löschen</button>`}`,
    gleicheStelle,
  );
}

function oeffne(id: string, slot?: Slot, tag?: number): void {
  const b = vorschlagZu(id);
  if (!b) return;
  const s = b.t.s ?? [];
  const ausShakes = ansicht.view === 'ideen' && ansicht.tab === 'shake';
  ansichtsId = id;
  offen.b = b;
  offen.q = 1;
  offen.w = tag ?? null;
  if (tag !== undefined) ansicht.day = 0;
  const imKochen = ansicht.view === 'ideen' && ansicht.tab === 'mix' && !fenster().open;
  offen.mx = imKochen ? stand.daten.mix[ideen.mk].map((a) => a[0]) : [];
  offen.s =
    slot ??
    gewaehlterSlotImFenster() ??
    (imKochen ? ideen.slotVonPlus : null) ??
    (b.type === 'shake' ? (ausShakes ? shSlot() : 'sn') : s.includes(ideen.slot) ? ideen.slot : (s[0] ?? 'mi'));
  eintrag = null;
  gerichtFenster();
}

/** Aus dem Plus-Fenster heraus gilt dessen Mahlzeit */
const gewaehlterSlotImFenster = (): Slot | null => (fenster().open ? gewaehlterSlot() : null);

function trageEin(id: string, slot: Slot, q: number): void {
  const b = vorschlagZu(id);
  if (!b) return;
  const tag = schluessel();
  let zurueck: Zuruecknahme = () => {};
  aendere((z) => (zurueck = fuegeEin(z, tag, slot, [entry(b, q)])));
  eingetragen(b.t.n, zurueck, slot);
}

const offenerEintrag = (): Eintrag | undefined =>
  eintrag ? eintraege(stand.daten.log, eintrag.tag, eintrag.s).find((e) => e.id === eintrag!.id) : undefined;

const alsVorschlag = (e: Eintrag): Vorschlag => e.b ?? { t: { n: e.n, z: e.z, r: '', how: '', mine: 1 }, z: e.z, s: e, type: 'meal' };

function eintragFenster(gleicheStelle = false): void {
  const e = offenerEintrag();
  if (!e || !eintrag) return close();
  const F = essen();
  const einzeln = !e.b && e.z.length === 1 && !F[e.z[0]![0]]!.por;
  const foto = stand.fotos[e.n];
  sheet(
    e.n,
    html`<div class="pic" style="border-radius:20px">${foto ? html`<img src="${foto}" alt="Dein Foto">` : e.b ? bild(e.b) : tellerBild(F, e.z, 't')}</div>${!!e.b && (!e.b.t.mine || stand.daten.mine.some((x) => x.t.n === e.b!.t.n)) && html`<div style="margin-top:12px">${herz(e.b.t.n, 'btn s', 'Favorit')}</div>`}<p class="num" style="font-size:36px;margin:16px 0 8px">${k5(e.k)} <span style="font-size:17px">kcal</span></p>${!e.nm && html`${stack(e)}<p class="sm" style="margin:8px 0 6px">${mline(e)}</p>`}${einzeln ? html`<div class="row sp" style="margin-top:14px"><span>${fmt(F, e.z[0]![0], r0(e.z[0]![1]))}</span><button class="btn s" data-a="emenge" style="width:auto">${ic('pen')}Menge ändern</button></div>` : portionWahl('eq', e.q || 1)}${mahlzeitWahl('es', eintrag.s)}${!einzeln && html`<h3 style="margin:18px 0 2px">Das war drin</h3>${e.z.map(([x, m]) => html`<div class="item">${fth(F, x)}<b class="g">${F[x]!.n}</b><span class="mut">${fmt(F, x, r0(m))}</span></div>`)}`}<div class="three" style="margin-top:16px">${fotoKnoepfe(e.n)}<button class="btn s" data-a="shareentry">${ic('share')}Teilen</button>${btn('edel', html`${ic('trash')}Löschen`, { art: 's' })}</div>${fotoWeg(e.n)}`,
    gleicheStelle,
  );
}

/** Menge oder Mahlzeit eines Eintrags ändern, mit Rückgängig */
function aendereEintrag(neu: Eintrag, nach: Slot, meldung: string): void {
  const von = eintrag!.s;
  const tag = eintrag!.tag;
  let zurueck: Zuruecknahme | null = null;
  aendere((z) => (zurueck = ersetze(z, tag, von, neu, nach)));
  const rueck = zurueck as Zuruecknahme | null;
  if (!rueck) return;
  eintrag = { s: nach, id: neu.id, tag };
  neuZeichnen();
  eintragFenster(true);
  toast(meldung, () => {
    aendere(rueck);
    eintrag = { s: von, id: neu.id, tag };
    if (fenster().open) eintragFenster(true);
  });
}

function loesche(slot: Slot, id: string, ausFenster: boolean, tag = schluessel()): void {
  const e = eintraege(stand.daten.log, tag, slot).find((x) => x.id === id);
  if (!e) return;
  let zurueck: Zuruecknahme | null = null;
  aendere((z) => (zurueck = entferne(z, tag, slot, id)));
  const rueck = zurueck as Zuruecknahme | null;
  // Aus dem Plus-Fenster gelöscht, bleibt es offen und zeigt den neuen Stand
  const imPlus = !ausFenster && fenster().open;
  if (ausFenster) close();
  neuZeichnen();
  if (imPlus) startFenster();
  toast(`${e.n} gelöscht`, () => {
    if (rueck) aendere(rueck);
    if (imPlus && fenster().open) startFenster();
  });
}

function aufListe(): void {
  const b = offen.b!;
  const { home, pers, shop } = stand.daten;
  const zutaten = b.z.filter((a) => !da(a[0])).map(([i, m]): [string, number] => [i, m * pers]);
  const r = addShop(essen(), shop, zutaten, home);
  aendere((z) => (z.shop = r.liste));
  close();
  neuZeichnen();
  toast(
    r.neu ? 'Auf der Liste' : zutaten.length ? 'Mengen auf der Liste ergänzt' : 'Du hast alles zu Hause',
    () => aendere((z) => (z.shop = shop)),
  );
}

/** Nach einem neuen oder entfernten Foto Seite und Fenster neu zeigen */
function nachFoto(name: string): void {
  neuZeichnen();
  // Ein inzwischen anderes Fenster (etwa beim „Rückgängig“) bleibt, wie es ist
  if (!fenster().open || !fenster().querySelector(`[data-a=foto][data-v="${CSS.escape(name)}"]`)) return;
  if (eintrag) eintragFenster(true);
  else if (offen.b) gerichtFenster(true);
}

export const gericht: Modul = {
  aktionen: {
    open: ({ v = '', s, w }) => oeffne(v, s as Slot | undefined, w === undefined ? undefined : Number(w)),
    dq({ v }) {
      offen.q = Number(v);
      gerichtFenster(true);
    },
    ds({ v }) {
      offen.s = v as Slot;
      gerichtFenster(true);
    },
    log: ({ v = '', s, q }) => trageEin(v, s as Slot, Number(q) || 1),
    aendern() {
      const b = offen.b!;
      const F = essen();
      const passt = (i: string) => okFood(F, stand.daten.u, i);
      const alt = bearbeitung.akt;
      // Nicht gespeicherte Änderungen am selben Gericht gehen weiter
      if (alt && alt.original.t === b.t && geaendert(alt)) Object.assign(alt, { slot: offen.s, geplant: istGeplant() });
      else {
        const start = b.z.filter((a) => passt(a[0])).map(([i, m]): Zutat => [i, m]);
        bearbeitung.akt = {
          original: b,
          z: start,
          start,
          entfernt: b.z.filter((a) => !passt(a[0])).map((a) => kurz(F, a[0])),
          slot: offen.s,
          schritt: 'mengen',
          geplant: istGeplant(),
        };
      }
      close();
      go('rezept');
    },
    minedel() {
      const n = offen.b!.t.n;
      const vorher = stand.daten.mine;
      aendere((z) => (z.mine = z.mine.filter((x) => x.t.n !== n)));
      const zurueck = nimmMit(n, null);
      close();
      neuZeichnen();
      toast('Rezept gelöscht', () => {
        aendere((z) => (z.mine = vorher));
        zurueck();
      });
    },
    pers({ v }) {
      aendere((z) => (z.pers = Math.min(6, Math.max(1, z.pers + Number(v)))));
      // „pers“ gibt es auch im Wochenplan, dann ist kein Fenster offen
      neuZeichnen();
      if (fenster().open) gerichtFenster(true);
    },
    have({ v = '' }) {
      if (!stand.daten.home.includes(v) && da(v)) offen.mx = offen.mx.filter((i) => !gleich(essen(), i, v));
      else aendere((z) => (z.home = z.home.includes(v) ? z.home.filter((x) => x !== v) : [...z.home, v]));
      gerichtFenster(true);
    },
    shopone: aufListe,
    sharedish: () => teile(offen.b!, stand.fotos[offen.b!.t.n]),
    foto: ({ v = '' }) => macheFoto(v, () => nachFoto(v)),
    fotoweg: ({ v = '' }) => macheFoto(v, () => nachFoto(v), true),
    eopen({ v = '', s }) {
      eintrag = { s: s as Slot, id: v, tag: schluessel() };
      eintragFenster();
    },
    eq({ v }) {
      const e = offenerEintrag();
      if (!e) return;
      const q = Number(v);
      aendereEintrag({ ...mal({ ...e }, q / (e.q || 1)), q }, eintrag!.s, 'Portion geändert');
    },
    es({ v }) {
      const e = offenerEintrag();
      const nach = v as Slot;
      if (e && nach !== eintrag!.s) aendereEintrag(e, nach, `Verschoben zu ${slotName(nach)}`);
    },
    emenge() {
      const e = offenerEintrag();
      if (e) aendereMenge(e, eintrag!.s, eintrag!.tag);
    },
    edel() {
      if (eintrag) loesche(eintrag.s, eintrag.id, true, eintrag.tag);
    },
    del: ({ v = '', s }) => loesche(s as Slot, v, false),
    shareentry() {
      const e = offenerEintrag();
      if (e) teile(alsVorschlag(e), stand.fotos[e.n]);
    },
  },
};
