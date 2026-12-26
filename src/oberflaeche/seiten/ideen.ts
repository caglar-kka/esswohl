// „Vorschläge“: Kopf mit den vier Ansichten, Shakes und Essen
import { DIABETES_SICHTBAR } from '../../app';
import { slotAnteil, slotName } from '../../inhalte/daten';
import { GESCHMACK, KUECHE } from '../../inhalte/regeln';
import { meals, shakes } from '../../kern/vorschlaege';
import { k5 } from '../../kern/zahlen';
import type { Slot, Vorschlag } from '../../typen';
import { stand } from '../../zustand';
import { btn, chip, favBtn, herz, ic, mline, nav, planBtn } from '../bausteine';
import { html, type Html, type Wert } from '../html';
import { ideen, shSlot } from '../ideenStand';
import { bild, karte, merkeVorschlag } from '../karten';
import { ansicht, element, kontext, neuZeichnen, zeichne, type Modul } from '../steuerung';
import { frei, fuer } from '../tagwahl';
import { kochenAnsicht } from './kochen';
import { wochenAnsicht } from './wochenplan';

const ANSICHTEN = [
  ['shake', 'Shakes'],
  ['essen', 'Essen'],
  ['woche', 'Woche'],
  ['mix', 'Kochen'],
] as const;

const gefiltert = (b: Vorschlag): boolean =>
  !ideen.flt || (ideen.flt === 'fav' ? stand.daten.fav.includes(b.t.n) : b.t.r === ideen.flt);

const mehr = (alle: number, gezeigt: number): Wert =>
  alle > gezeigt
    ? html`<div style="margin-top:14px">${btn('more', `Mehr zeigen (${alle - gezeigt})`, { art: 's' })}</div>`
    : !alle && html`<p class="note">${ideen.flt === 'fav' ? 'Hier hast du keinen passenden Favoriten. Alle Favoriten findest du oben beim Herz.' : 'Hier passt nichts zu allen Angaben. Wähle „Alle“ oder ändere deine Ausschlüsse in „Mein Plan“.'}</p>`;

function vonDir(typ: 'meal' | 'shake'): Wert {
  const l = stand.daten.mine.filter((b) => b.type === typ);
  return l.length > 0 && html`<h2>Von dir</h2>${l.map((b) => karte(b))}<h2 style="margin:20px 0 12px">Für dich ausgesucht</h2>`;
}

const filterChips = (werte: readonly (readonly [string, string])[]): Html =>
  html`<div class="tabs out">${chip('flt', '', 'Alle', !ideen.flt)}${stand.daten.fav.length > 0 && chip('flt', 'fav', '❤️ Favoriten', ideen.flt === 'fav')}${werte.map(([k, n]) => chip('flt', k, n, ideen.flt === k))}</div>`;

/** Die große Karte oben bei den Shakes */
function grosseKarte(b: Vorschlag): Html {
  const id = merkeVorschlag(b);
  const slot = shSlot();
  const symbolbild = !!b.t.img && !b.t.rez && !stand.fotos[b.t.n] && html`<small>Symbolbild</small>`;
  return html`<div class="hero"><button style="display:block;width:100%" data-a="open" data-v="${id}" data-s="${slot}"><div class="pic">${bild(b)}${symbolbild}</div><div style="padding:16px 16px 0"><span class="tag">Passt am besten</span><h2 style="margin:10px 0 4px">${b.t.n}</h2><p class="sm">${k5(b.s.k)} kcal</p><p class="mut" style="margin-top:4px">${mline(b.s)}</p></div></button><div class="row" style="padding:14px 16px 16px"><button class="btn g" data-a="log" data-v="${id}" data-s="${slot}">${ic('plus')}Eintragen</button>${herz(b.t.n)}</div></div>`;
}

function shakeAnsicht(): Html {
  const k = kontext();
  const ziel = k.P.kcal * (ideen.size === 'sn' ? 0.15 : 0.27);
  const alle = shakes(k, ziel).filter(gefiltert);
  const n = 8 + ideen.more * 10;
  return html`${vonDir('shake')}<div class="seg" style="margin-bottom:12px"><button data-a="size" data-v="sn" aria-pressed="${String(ideen.size === 'sn')}">Als Snack</button><button data-a="size" data-v="fr" aria-pressed="${String(ideen.size === 'fr')}">Als Mahlzeit</button></div>${filterChips(Object.entries(GESCHMACK))}<p class="mut" style="margin:12px 0">${alle.length} ${alle.length === 1 ? 'Shake' : 'Shakes'} mit etwa ${k5(ziel)} kcal, passend zu ${k.u.dia || frei() ? 'deinen Angaben' : 'deinem Ziel'}</p>${ideen.size === 'sn' && html`<button class="link" data-a="snacks" style="display:block;margin:-4px 0 12px">Lieber kein Shake? Kleine Snacks ansehen</button>`}${alle.slice(0, n).map((b, i) => (i ? karte(b) : grosseKarte(b)))}${mehr(alle.length, n)}`;
}

function essenAnsicht(): Html {
  const k = kontext();
  const ziel = k.P.kcal * slotAnteil(ideen.slot);
  const passende = meals(k, ideen.slot, ziel);
  const alle = passende.filter(gefiltert);
  const n = 10 + ideen.more * 15;
  const arten = [...new Set(passende.map((b) => b.t.r))];
  const artName = (a: string) => (ideen.slot === 'sn' && ({ s: 'Süß', h: 'Herzhaft' } as Record<string, string>)[a]) || KUECHE[a]!;
  const reihenfolge = k.P.ziel === 'ab' ? ', zuerst große Portionen mit wenig Kalorien' : k.P.ziel === 'zu' ? ', zuerst Gerichte mit viel Energie' : '';
  return html`${vonDir('meal')}<div class="seg" style="margin-bottom:12px">${(['fr', 'mi', 'sn', 'ab'] as Slot[]).map((s) => html`<button data-a="mslot" data-v="${s}" aria-pressed="${String(ideen.slot === s)}">${s === 'sn' ? 'Snack' : slotName(s).replace('essen', '')}</button>`)}</div>${filterChips(arten.map((a) => [a, artName(a)] as const))}${DIABETES_SICHTBAR && !k.u.dia && html`<button class="link" style="display:block;margin-top:6px;text-align:left" data-a="go" data-v="dia">Du kochst für jemanden mit Diabetes? Passende Ideen ansehen</button>`}<p class="mut" style="margin:12px 0">${alle.length} ${alle.length === 1 ? 'Gericht' : 'Gerichte'} mit etwa ${k5(ziel)} kcal${reihenfolge}</p>${alle.slice(0, n).map((b) => karte(b))}${mehr(alle.length, n)}<p class="note" style="margin-top:16px">Die Nährwerte der Gerichte sind aus den Zutaten berechnet und gerundet.</p>`;
}

const INHALT: Record<string, () => Wert> = {
  shake: shakeAnsicht,
  essen: essenAnsicht,
  woche: wochenAnsicht,
  mix: kochenAnsicht,
};

function seite(): Html {
  const imRezept = ansicht.tab === 'mix' && ansicht.mixStep !== 'sammeln';
  const kopf = imRezept
    ? html`<div class="row"><button class="ib" style="margin-left:-12px" data-a="zutaten" aria-label="Zurück zu den Zutaten">${ic('left')}</button><h1 style="font-size:28px">${ansicht.mixStep === 'rezepte' ? 'Passende Rezepte' : 'Dein Rezept'}</h1></div>`
    : html`<div class="row sp"><h1 style="font-size:28px">Vorschläge</h1><span class="row" style="gap:6px">${favBtn()}${planBtn()}</span></div>`;
  const nachtrag =
    ansicht.day < 0 &&
    ansicht.tab !== 'woche' &&
    html`<div class="pad" style="padding-top:14px"><p class="note">Du trägst${fuer()} ein.<button class="link" style="display:block" data-a="heut">Zu heute wechseln</button></p></div>`;
  return html`<div class="sec" style="padding-bottom:14px">${kopf}</div><div class="four">${ANSICHTEN.map(([v, n]) => chip('tab', v, n, ansicht.tab === v))}</div>${nachtrag}<div class="pad" style="padding-top:18px">${INHALT[ansicht.tab]!()}</div>${nav('ideen')}`;
}

function nachOben(): void {
  zeichne();
  scrollTo(0, 0);
}

export const ideenSeite: Modul = {
  seiten: { ideen: { titel: 'Vorschläge', zeichne: seite } },
  aktionen: {
    tab({ v = 'shake' }) {
      ansicht.tab = v;
      ansicht.mixStep = 'sammeln';
      ideen.flt = '';
      ideen.more = 0;
      nachOben();
    },
    size({ v }) {
      ideen.size = v === 'fr' ? 'fr' : 'sn';
      ideen.more = 0;
      neuZeichnen();
    },
    mslot({ v }) {
      ideen.slot = v as Slot;
      ideen.flt = '';
      ideen.more = 0;
      neuZeichnen();
    },
    flt({ v = '' }) {
      ideen.flt = v;
      ideen.more = 0;
      const links = element('.tabs').scrollLeft;
      neuZeichnen();
      element('.tabs').scrollLeft = links;
    },
    more() {
      ideen.more++;
      neuZeichnen();
    },
    snacks() {
      ansicht.tab = 'essen';
      ideen.slot = 'sn';
      ideen.flt = '';
      ideen.more = 0;
      nachOben();
    },
    heut() {
      ansicht.day = 0;
      zeichne();
    },
  },
};
