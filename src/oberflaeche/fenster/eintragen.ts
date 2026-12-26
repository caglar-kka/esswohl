// Plus-Fenster: suchen, Menge wählen, selbst eintragen
import { DIABETES_SICHTBAR } from '../../app';
import { GERICHTE, SHAKES, SLOTS, slotName, STUECK } from '../../inhalte/daten';
import { portionen } from '../../inhalte/portionen';
import { MEIDE } from '../../inhalte/regeln';
import { ok } from '../../kern/ausschluss';
import { khMax, khOk } from '../../kern/bedarf';
import { iso, tagNummer } from '../../kern/datum';
import type { Produkt } from '../../kern/barcode';
import { loescheEigenes } from '../../kern/eigene';
import { neueId } from '../../kern/kennung';
import { sum } from '../../kern/mengen';
import { findFoods, rank } from '../../kern/suche';
import {
  eintraege, ersetze, fuegeEin, kopie, zuletzt, type Zuruecknahme,
} from '../../kern/tagebuch';
import { anteil, passend } from '../../kern/vorschlaege';
import { de, k5, num, r0 } from '../../kern/zahlen';
import type { Eintrag, Lebensmittel, Rezept, Slot, Vorschlag, Zutat } from '../../typen';
import { aendere, stand } from '../../zustand';
import { btn, chip, ic, mline, stack } from '../bausteine';
import { fth } from '../bilder';
import { html, type Html, type Wert } from '../html';
import { ideen, zuIdeen } from '../ideenStand';
import { eintragBild, gegessen, karte, kh } from '../karten';
import { ansicht, close, element, fenster, go, kontext, neuZeichnen, sheet, toast, type Modul } from '../steuerung';
import { budget, essen, frei, fuer, schluessel, summe, vorgeschlagenerSlot } from '../tagwahl';

interface Auswahl {
  slot: Slot | null;
  food: string;
  /** Eintrag, dessen Menge gerade geändert wird */
  edit?: { e: Eintrag; von: Slot; tag: string };
}
let wahl: Auswahl = { slot: null, food: '' };

/** Der Tag, für den das Fenster geöffnet wurde: über Mitternacht bleibt er derselbe */
let tagBeimOeffnen = '';
function bleibBeimTag(): void {
  if (tagBeimOeffnen) ansicht.day = Math.min(0, tagNummer(tagBeimOeffnen) - tagNummer(iso(new Date())));
}

export const gewaehlterSlot = (): Slot | null => wahl.slot;
/** Menge eines vorhandenen Eintrags ändern */
export function aendereMenge(e: Eintrag, slot: Slot, tag: string): void {
  wahl = { slot, food: e.z[0]![0], edit: { e, von: slot, tag } };
  mengenFenster(e.z[0]![0], r0(e.z[0]![1]));
}

/** Nach dem Eintragen: heute bleibt man, wo man ist; beim Nachtragen geht es ins Tagebuch des Tages */
export function eingetragen(name: string, zurueck: Zuruecknahme, slot?: Slot): void {
  const text = `${name}${slot ? ` bei ${slotName(slot)}` : ''}${fuer()} eingetragen`;
  close();
  wahl = { slot: null, food: '' };
  ansicht.pick = 0;
  if (ansicht.day && ansicht.view !== 'tag') go('tag');
  else neuZeichnen();
  toast(text, () => aendere(zurueck));
}

function trageEin(slot: Slot, neu: Eintrag[], name: string, mitSlot = true): void {
  let zurueck: Zuruecknahme = () => {};
  bleibBeimTag();
  const tag = schluessel();
  aendere((z) => (zurueck = fuegeEin(z, tag, slot, neu)));
  eingetragen(name, zurueck, mitSlot ? slot : undefined);
}

/** Passt zu den Ausschlüssen und enthält nichts Gelöschtes */
const anbietbar = (z: Zutat[]): boolean => {
  const k = kontext();
  return ok(k.F, k.u, z) && !z.some(([id]) => k.F[id]?.weg);
};

const wieAmTagDavor = (s: Slot): Eintrag[] =>
  eintraege(stand.daten.log, schluessel(ansicht.day - 1), s).filter((e) => anbietbar(e.z));

const letzte = (s: Slot | null): Eintrag[] => zuletzt(stand.daten.log, s, anbietbar);

type Wahlknopf = readonly [string, Parameters<typeof ic>[0], string, string];

export function startFenster(): void {
  const s = wahl.slot;
  const schon = s ? gegessen(s) : [];
  const zuvor = letzte(s);
  const davor = s ? wieAmTagDavor(s) : [];
  const vorschlaege: Wahlknopf[] =
    s === 'sn'
      ? [['snackideen', 'plate', 'Kleine Snacks ansehen', 'Süß oder herzhaft'], ['ideas', 'cup', 'Shakes ansehen', 'Passend zu deinen Angaben']]
      : s
        ? [['ideas', 'cup', 'Vorschläge ansehen', 'Passend zu deinen Angaben']]
        : [];
  const knoepfe: Wahlknopf[] = [
    ...vorschlaege,
    ['find', 'search', 'Suchen', 'Lebensmittel, Gerichte und Shakes'],
    ['scan', 'cam', 'Barcode scannen', 'Verpackte Produkte'],
    ['own', 'pen', 'Selbst eintragen', 'Von der Packung, selbst gekocht oder auswärts'],
    ['plusfav', 'heart', 'Deine Favoriten', 'Essen und Shakes mit Herz und eigene Rezepte'],
    ['tomix', 'swap', 'Was kann ich heute kochen?', 'Zutaten antippen, passende Rezepte sehen'],
    ...(s
      ? []
      : ([
          ['sport', 'move', 'Sport oder Bewegung', 'Schwimmen, Fußball, Kampfsport …'],
          ['weight', 'down', 'Gewicht eintragen', 'Einmal pro Woche reicht'],
          ['steps', 'foot', 'Schritte eintragen', 'Wie viele Schritte es heute waren'],
        ] as Wahlknopf[])),
  ];
  sheet(
    (s ? slotName(s) : 'Was möchtest du eintragen?') + (s ? fuer() : ''),
    html`${!s && !!ansicht.day && html`<p class="note">Du trägst${fuer()} ein.</p>`}${schon}${schon.length > 0 && html`<h3 style="margin-top:18px">Noch etwas dazu?</h3>`}${davor.length > 0 && !schon.length && html`<button class="opt" data-a="wiegestern"><span class="oi">${ic('swap')}</span><span><b>Wie am Tag davor</b><span class="mut">${davor.map((e) => e.n).join(', ')}</span></span></button>`}${zuvor.length > 0 && html`<h3 style="margin-top:16px">Zuletzt gegessen</h3>${zuvor.map(
      (e, i) =>
        html`<button class="item" data-a="again" data-v="${i}">${eintragBild(e)}<span class="g"><b>${e.n}</b><br><span class="mut">${de(k5(e.k))} kcal${!e.nm && kh(e)}</span></span>${ic('plus')}</button>`,
    )}<h3 style="margin-top:18px">Etwas Neues</h3>`}${knoepfe.map(
      ([a, symbol, titel, text]) =>
        html`<button class="opt" data-a="${a}"><span class="oi">${ic(symbol)}</span><span><b>${titel}</b><span class="mut">${text}</span></span></button>`,
    )}`,
  );
}

/** Treffer unter dem Suchfeld: zuerst passende Gerichte und Shakes, dann Lebensmittel */
function trefferListe(eingabe: string): Html {
  const q = eingabe.trim();
  const k = kontext();
  const F = k.F;
  let treffer = findFoods(F, q);
  const ungefaehr = !!q && treffer.length > 0 && treffer.every((x) => x[1] >= 6);
  treffer = treffer.filter((x) => !F[x[0]]!.por);
  if (q && !ungefaehr) treffer = treffer.filter((x) => x[1] < 6);
  let ids = treffer.map((x) => x[0]);
  if (!q) {
    const zuvor = [
      ...new Set(
        Object.values(stand.daten.log)
          .flatMap((d) => Object.values(d))
          .flat()
          .filter((e) => e.z.length === 1)
          .map((e) => e.z[0]![0]),
      ),
    ]
      .reverse()
      .filter((i) => !F[i]!.por && !F[i]!.weg);
    const oft = ['banane', 'apfel', 'ei', 'brot', 'skyr-natur', 'haferflocken', 'kartoffeln-gekocht', 'tomaten'];
    ids = [...zuvor, ...oft.filter((i) => !zuvor.includes(i))];
  }
  const gerichte = q.length > 1 ? passendeRezepte(q) : [];
  const n = q ? 25 : 10;
  return html`${gerichte.length > 0 && html`<h3 style="margin-top:12px">Gerichte und Shakes</h3>${gerichte.map((b) => karte(b, undefined, b.type === 'shake' ? 'Shake: ' : ''))}<h3 style="margin-top:16px">Lebensmittel</h3>`}${ungefaehr && html`<p class="mut" style="padding-top:8px">Meintest du …?</p>`}${ids.slice(0, n).map((i) => lebensmittelZeile(i, F[i]!))}${ids.length > n && html`<p class="mut" style="padding:12px 0">${ids.length - n} weitere. Tippe den Namen ins Suchfeld.</p>`}${ungefaehr && html`<p class="note" style="margin-top:10px">Nicht dabei?<button class="link" style="display:block" data-a="own">Werte selbst eintragen</button></p>`}${!ids.length && html`<div class="note" style="margin-top:10px">Nicht gefunden. Such die Teile einzeln, zum Beispiel erst Brot und dann Butter.<button class="link" style="display:block" data-a="own">Werte selbst eintragen</button></div>`}`;
}

function passendeRezepte(q: string): Vorschlag[] {
  const k = kontext();
  type Kandidat = { t: Rezept; shake: boolean; eigenes?: Vorschlag };
  const alle: Kandidat[] = [
    ...stand.daten.mine.map((b) => ({ t: b.t, shake: b.type === 'shake', eigenes: b })),
    ...[...GERICHTE.map((t) => ({ t, shake: false })), ...SHAKES.map((t) => ({ t, shake: true }))].filter((x) => ok(k.F, k.u, x.t.z)),
  ];
  return alle
    .map((x) => ({ x, r: rank([x.t.n], q) }))
    .filter((a) => a.r < 6)
    .sort((a, b) => a.r - b.r || Number(a.x.shake) - Number(b.x.shake))
    .slice(0, 4)
    .map(({ x }) => x.eigenes ?? passend(k, x.t, x.shake, k.P.kcal * anteil(x.t, x.shake)))
    .filter((b) => b.t.mine || khOk(k.u, k.P.kcal, b.s, k.P.kcal * anteil(b.t, b.type === 'shake')));
}

export function lebensmittelZeile(id: string, f: Lebensmittel): Html {
  const F = essen();
  const arten = f.gr ? Object.keys(F).filter((x) => F[x]!.gr === f.gr).length : 0;
  return html`<button class="item" data-a="food" data-v="${id}">${fth(F, id)}<span class="g"><b>${f.n}</b>${f.b ? html` <span class="mut">geschätzt</span>` : f.own ? html` <span class="mut">Von dir</span>` : ''}<br><span class="mut">${arten > 1 ? `${arten} Zubereitungen oder Sorten` : mline(f)}</span></span><span class="je"><b>${r0(f.k)} kcal</b><span class="mut">in 100 g</span></span></button>`;
}

const slotWahl = (): Slot => wahl.slot ?? vorgeschlagenerSlot();

export const KURZ: Record<Slot, string> = { fr: 'Früh', mi: 'Mittag', sn: 'Snack', ab: 'Abend' };

function mengenFenster(id: string, menge?: number): void {
  const F = essen();
  const x = F[id]!;
  const arten = x.gr ? Object.keys(F).filter((i) => F[i]!.gr === x.gr) : [];
  const po = x.own ? null : portionen(id);
  const st = STUECK[id];
  const m = menge ?? (st ? st[0] : po ? po[0]![0] : 100);
  wahl.food = id;
  const knopf = (wert: number, text: Wert) => html`<button class="chip" data-a="amt" data-v="${wert}">${text}</button>`;
  sheet(
    x.gr || x.n,
    html`${arten.length > 1 && html`<p class="mut" style="margin-bottom:8px">Welche Art?</p><div class="chips" style="margin-bottom:16px">${arten.map((i) => chip('variant', i, F[i]!.v, i === id))}</div>`}<label>Menge in ${x.u === 'ml' ? 'Milliliter' : 'Gramm'}<input id="amt" inputmode="numeric" value="${m}"></label><div class="chips" style="margin-top:10px">${st && [1, 2, 3].map((n) => knopf(st[0] * n, `${n} ${n > 1 ? st[3] : st[2]}`))}${po?.map(([g, n]) => knopf(g, `${n} (${g} ${x.u})`))}${!po && [50, 100, 200, 300].map((g) => knopf(g, `${g} ${x.u}`))}</div><div id="live" aria-live="polite" style="margin:18px 0"></div><p class="mut" style="margin-bottom:8px">Wohin?</p><div class="seg">${SLOTS.map(([s]) => html`<button data-a="slot" data-v="${s}" aria-pressed="${String(s === slotWahl())}">${KURZ[s]}</button>`)}</div><button class="btn" data-a="logfood" style="margin-top:16px">${wahl.edit ? 'Änderung speichern' : `Eintragen${fuer()}`}</button>${x.own && !wahl.edit && html`<button class="link" style="display:block" data-a="ownedit" data-v="${id}">Lebensmittel ändern oder löschen</button>`}`,
  );
  rechne();
}

/** Werte zur eingetippten Menge */
function rechne(): void {
  const m = num(element<HTMLInputElement>('#amt').value);
  const knopf = fenster().querySelector<HTMLButtonElement>('[data-a=logfood]')!;
  const anzeige = element('#live');
  knopf.disabled = !(m >= 1 && m <= 2000);
  if (knopf.disabled) {
    anzeige.innerHTML = html`<p>Bitte eine Menge von 1 bis 2000 eingeben.</p>`.wert;
    return;
  }
  const s = sum(essen(), [[wahl.food, m]]);
  const rest = budget() - summe().k - s.k + (wahl.edit?.e.k ?? 0);
  const u = stand.daten.u;
  const warnung =
    u.dia && MEIDE.has(wahl.food)
      ? html`<p class="note" style="margin-top:10px">Das kann den Blutzucker schnell steigen lassen. Eine kleine Menge zu einer Mahlzeit ist besser als viel auf einmal. Bei Unterzucker gilt das nicht.${DIABETES_SICHTBAR && ' Was dann hilft, steht im Diabetes-Bereich unter „Unterzucker: Was tun?“.'}</p>`
      : !!u.dia && !frei() && s.c > khMax(kontext().P.kcal, slotWahl() === 'sn')
        ? html`<p class="note" style="margin-top:10px">Das sind ${r0(s.c)} g Kohlenhydrate, ziemlich viel auf einmal. Vielleicht reicht eine kleinere Menge.</p>`
        : '';
  anzeige.innerHTML = html`<p class="num" style="font-size:36px">${de(k5(s.k))} <span style="font-size:17px">kcal</span></p><div style="margin:10px 0 8px">${stack(s)}</div><p class="sm">${mline(s)}</p>${warnung}<p class="mut" style="margin-top:8px">${frei() ? '' : rest >= 0 ? `Danach sind noch ${de(k5(rest))} kcal übrig.` : `Das sind ${de(k5(-rest))} kcal mehr als dein Tagesziel.`}</p>`.wert;
}

function speichereMenge(): void {
  const m = num(element<HTMLInputElement>('#amt').value);
  if (!(m >= 1 && m <= 2000)) return;
  const x = essen()[wahl.food]!;
  const neu: Eintrag = { id: neueId(), n: x.n, ...sum(essen(), [[wahl.food, m]]), z: [[wahl.food, m]] };
  const alt = wahl.edit;
  if (!alt) return trageEin(slotWahl(), [neu], x.n, false);
  const nach = slotWahl();
  let zurueck: Zuruecknahme | null = null;
  aendere((z) => (zurueck = ersetze(z, alt.tag, alt.von, { ...neu, id: alt.e.id }, nach)));
  close();
  wahl = { slot: null, food: '' };
  neuZeichnen();
  const rueck = zurueck as Zuruecknahme | null;
  if (!rueck) return toast('Nicht geändert: Den Eintrag gibt es nicht mehr.');
  toast('Geändert', () => aendere(rueck));
}

const FELDER = [
  ['n', 'Name'],
  ['k', 'Kalorien (kcal)'],
  ['p', 'Eiweiß (g)'],
  ['c', 'Kohlenhydrate (g)'],
  ['f', 'Fett (g)'],
] as const;

/** „Stimmt das so?“ wurde schon gefragt */
let nachgefragt = false;

/** Kennung des Lebensmittels, das gerade geändert wird; null = neu anlegen */
let bearbeitet: string | null = null;

const meine = (): [string, Lebensmittel][] => Object.entries(stand.daten.eigene).filter(([, f]) => !f.weg);

/** Vorausgefüllte Werte, wenn das Fenster nach einem Barcode aufgeht */
let barcode: { nummer: string; produkt: Produkt | null } | null = null;

/** Schon einmal gescannt: gleich zur Menge, ohne nachzuschlagen */
export function zeigeBekanntes(nummer: string): boolean {
  const treffer = meine().find(([, f]) => f.ean === nummer);
  if (treffer) mengenFenster(treffer[0]);
  return !!treffer;
}

/** Werte zeigen, damit sie vor dem Speichern mit der Packung verglichen werden */
export function ausBarcode(nummer: string, produkt: Produkt | null): void {
  selbstFenster('pack', produkt?.name.slice(0, 40) ?? '', null, { nummer, produkt });
}

function barcodeHinweis(produkt: Produkt | null): Html {
  if (!produkt) return html`<p class="note" style="margin-bottom:12px">Zu diesem Barcode gibt es keinen Eintrag. Schreib die Werte von der Packung ab.</p>`;
  return html`<p class="note" style="margin-bottom:12px">Von <a href="https://world.openfoodfacts.org" target="_blank" rel="noopener" style="color:inherit">Open Food Facts</a> (Lizenz ODbL), eingetragen von Freiwilligen. Vergleiche die Werte mit der Packung und ergänze, was fehlt. <b>Allergene prüft die App hier nicht.</b></p>`;
}

function selbstFenster(art: 'pack' | 'por' = 'pack', name = '', id: string | null = null, scan: typeof barcode = null): void {
  const pk = art === 'pack';
  bearbeitet = id;
  barcode = scan;
  const alt = id ? stand.daten.eigene[id] : undefined;
  const vorher = (k: (typeof FELDER)[number][0]): string => {
    if (k === 'n') return alt?.n ?? name;
    return String(alt?.[k] ?? scan?.produkt?.[k] ?? '').replace('.', ',');
  };
  sheet(
    alt ? 'Lebensmittel ändern' : 'Selbst eintragen',
    html`${scan && barcodeHinweis(scan.produkt)}${!alt && !scan && html`<div class="seg" style="margin-bottom:14px">${(
      [
        ['pack', 'Von der Packung'],
        ['por', 'Selbst gekocht oder auswärts'],
      ] as const
    ).map(([a, n]) => html`<button data-a="ownart" data-v="${a}" aria-pressed="${String(a === art)}">${n}</button>`)}</div>`}<p class="mut" style="margin-bottom:12px">${pk ? `Die Werte stehen auf der Packung in der Spalte „je 100 ${scan?.produkt?.u ?? 'g'}“.` : 'Name und Kalorien für deine Portion reichen. Schätzen ist in Ordnung.'}</p><div style="display:grid;gap:12px">${FELDER.map(([k, n], i) => html`<label>${n}${!pk && i > 1 && html` <span class="mut">freiwillig</span>`}<input id="o-${k}" value="${vorher(k)}" ${k === 'n' ? html`maxlength="40"` : html`inputmode="decimal"`}></label>`)}</div><p id="oerr" role="alert" style="font-weight:600;margin:12px 0"></p>${alt ? btn(pk ? 'saveown' : 'savepor', 'Änderung speichern') : pk ? btn('saveown', 'Weiter zur Menge') : btn('savepor', `Eintragen${fuer()}`)}${alt && html`<button class="link" style="display:block" data-a="owndel">Lebensmittel löschen</button>`}${!alt && !scan && meine().length > 0 && html`<button class="link" style="display:block" data-a="ownlist">Meine Lebensmittel ändern oder löschen</button>`}`,
  );
}

function listenFenster(): void {
  sheet(
    'Meine Lebensmittel',
    html`${meine().map(
      ([id, f]) =>
        html`<button class="item" data-a="ownedit" data-v="${id}"><span class="g"><b>${f.n}</b><br><span class="mut">${r0(f.k)} kcal ${f.por ? 'je Portion' : 'in 100 g'}</span></span>${ic('pen')}</button>`,
    )}`,
  );
}

function speichereAenderung(id: string, werte: Pick<Lebensmittel, 'n' | 'k' | 'p' | 'c' | 'f'>): void {
  aendere((z) => Object.assign(z.eigene[id]!, werte));
  close();
  neuZeichnen();
  toast('Geändert. Frühere Einträge bleiben, wie sie waren.');
}

function loescheBearbeitetes(): void {
  const id = bearbeitet;
  if (!id) return;
  const name = stand.daten.eigene[id]?.n;
  let zurueck: Zuruecknahme | null = null;
  aendere((z) => (zurueck = loescheEigenes(z, id)));
  close();
  neuZeichnen();
  const rueck = zurueck as Zuruecknahme | null;
  if (rueck) toast(`„${name}“ gelöscht`, () => aendere(rueck));
}

const feld = (k: string): HTMLInputElement => element<HTMLInputElement>('#o-' + k);

function meldeFehler(k: string, text: string): void {
  element('#oerr').textContent = text;
  feld(k).focus();
}

const neuesLebensmittel = (werte: Pick<Lebensmittel, 'n' | 'k' | 'p' | 'c' | 'f'>, por?: 1): Lebensmittel => ({
  ...werte,
  a: [],
  col: '#b79ad0',
  u: 'g',
  own: 1,
  s: 'Sonstiges',
  ...(por ? { por } : {}),
});

function speicherePortion(): void {
  const n = feld('n').value.trim();
  if (!n) return meldeFehler('n', 'Bitte einen Namen eingeben.');
  const k = num(feld('k').value);
  if (!(k >= 1 && k <= 5000)) return meldeFehler('k', 'Kalorien: bitte eine Zahl von 1 bis 5.000 eingeben.');
  const o = { k, p: 0, c: 0, f: 0 };
  for (const q of ['p', 'c', 'f'] as const) {
    const v = feld(q).value.trim();
    o[q] = v ? num(v) : 0;
    if (!(o[q] >= 0 && o[q] <= 500)) return meldeFehler(q, 'Bitte eine Zahl von 0 bis 500 eingeben oder leer lassen.');
  }
  if (bearbeitet) return speichereAenderung(bearbeitet, { n, ...o });
  const id = 'own' + neueId();
  const ohne = !feld('p').value.trim() && !feld('c').value.trim() && !feld('f').value.trim();
  const e: Eintrag = { id: neueId(), n, ...o, z: [[id, 100]], q: 1, nm: ohne };
  const slot = slotWahl();
  aendere((z) => (z.eigene[id] = neuesLebensmittel({ n, ...o }, 1)));
  trageEin(slot, [e], n);
}

function speichereEigenes(): void {
  const n = feld('n').value.trim();
  if (!n) return meldeFehler('n', 'Bitte einen Namen eingeben.');
  const o = { n, k: 0, p: 0, c: 0, f: 0 };
  for (const [k, name] of FELDER) {
    if (k === 'n') continue;
    const max = k === 'k' ? 900 : 100;
    o[k] = num(feld(k).value);
    if (!(o[k] >= 0 && o[k] <= max)) return meldeFehler(k, `${name}: bitte eine Zahl von 0 bis ${max} eingeben.`);
  }
  if (o.p + o.c + o.f > 100) {
    element('#oerr').textContent = 'Eiweiß, Kohlenhydrate und Fett sind zusammen mehr als 100 g. Bitte prüfen.';
    return;
  }
  const e = o.p * 4 + o.c * 4 + o.f * 9;
  if (Math.abs(e - o.k) > Math.max(40, o.k * 0.25) && !nachgefragt) {
    nachgefragt = true;
    element('#oerr').textContent = `Die Werte ergeben zusammen etwa ${k5(e)} kcal, nicht ${de(o.k)}. Stimmt das so? Dann noch einmal tippen.`;
    return;
  }
  if (bearbeitet) return speichereAenderung(bearbeitet, o);
  const id = 'own' + neueId();
  const ausScan = barcode && { ean: barcode.nummer, u: barcode.produkt?.u ?? 'g' };
  aendere((z) => (z.eigene[id] = { ...neuesLebensmittel(o), ...ausScan }));
  mengenFenster(id);
}

/** Aus dem Plus-Fenster zu den Vorschlägen */
function vomPlus(tab: string, anders: Parameters<typeof zuIdeen>[1] = {}): void {
  close();
  zuIdeen(tab, anders);
}

export const eintragen: Modul = {
  aktionen: {
    add({ s }) {
      wahl = { slot: (s as Slot | undefined) ?? null, food: '' };
      startFenster();
    },
    again({ v }) {
      const e = letzte(wahl.slot)[Number(v)];
      if (e) trageEin(slotWahl(), [kopie(e)], e.n);
    },
    wiegestern() {
      const s = wahl.slot;
      bleibBeimTag();
      if (s) trageEin(s, wieAmTagDavor(s).map(kopie), slotName(s), false);
    },
    find() {
      sheet(
        'Suchen',
        html`<label>Lebensmittel, Gericht oder Shake<input id="q2" type="search" autocomplete="off" placeholder="zum Beispiel Kartoffeln"></label><div id="fr" style="margin-top:8px">${trefferListe('')}</div>`,
      );
    },
    food({ v = '' }) {
      // Von „Ess-Wissen“ aus gilt keine früher gewählte Mahlzeit
      if (!fenster().open) wahl = { slot: null, food: '' };
      wahl.edit = undefined;
      const F = essen();
      const f = F[v]!;
      // Bei „roh oder gekocht“ zuerst gekocht anbieten, so wird gegessen
      const gekocht =
        f.gr && /^(roh|trocken)$/i.test(f.v ?? '')
          ? Object.keys(F).find((i) => F[i]!.gr === f.gr && /^gekocht$/i.test(F[i]!.v ?? ''))
          : undefined;
      mengenFenster(gekocht ?? v);
    },
    variant: ({ v = '' }) => mengenFenster(v),
    amt({ v = '' }) {
      element<HTMLInputElement>('#amt').value = v;
      rechne();
    },
    slot({ v }) {
      wahl.slot = v as Slot;
      fenster()
        .querySelectorAll<HTMLElement>('[data-a=slot]')
        .forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === v)));
      rechne();
    },
    logfood: speichereMenge,
    own() {
      if (!fenster().open) wahl = { slot: null, food: '' };
      selbstFenster();
    },
    ownart: ({ v }) => selbstFenster(v === 'por' ? 'por' : 'pack', feld('n').value),
    ownlist: listenFenster,
    ownedit({ v = '' }) {
      const f = stand.daten.eigene[v];
      if (f) selbstFenster(f.por ? 'por' : 'pack', '', v);
    },
    owndel: loescheBearbeitetes,
    saveown: speichereEigenes,
    savepor: speicherePortion,
    plusfav() {
      close();
      ideen.slotVonPlus = wahl.slot;
      go('fav');
    },
    ideas: () => (wahl.slot === 'sn' ? vomPlus('shake', { size: 'sn' }) : vomPlus('essen', { slot: wahl.slot! })),
    snackideen: () => vomPlus('essen', { slot: 'sn' }),
    tomix: () => vomPlus('mix', { mk: wahl.slot === 'sn' ? 'shake' : 'teller', slotVonPlus: wahl.slot }),
  },
  eingabe(f) {
    if (f.id === 'amt') rechne();
    if (f.id === 'q2') element('#fr').innerHTML = trefferListe(f.value).wert;
  },
  vorKlick(aktion) {
    if (!fenster().open) tagBeimOeffnen = schluessel();
    if (aktion !== 'saveown') nachgefragt = false;
    return false;
  },
};
