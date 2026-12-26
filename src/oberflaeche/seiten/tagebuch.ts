// Tagebuch: ein Tag, Kalender und die letzten 7 Tage
import { SLOTS } from '../../inhalte/daten';
import { iso, tagNummer } from '../../kern/datum';
import { eintraege, hatEintraege } from '../../kern/tagebuch';
import { de, k5, r0 } from '../../kern/zahlen';
import { stand } from '../../zustand';
import { btn, ic, nav } from '../bausteine';
import { html, type Html } from '../html';
import { gegessen, sportZeilen, trinkKachel, wochenBalken } from '../karten';
import { ansicht, close, element, neuZeichnen, sheet, toast, zeichne as neuMalen, type Modul } from '../steuerung';
import { budget, datum, frei, schluessel, summe, tagesText } from '../tagwahl';

function zeichne(): Html {
  const t = summe();
  const d = datum();
  const tag = schluessel();
  const name = ansicht.day === 0 ? 'Heute' : ansicht.day === -1 ? 'Gestern' : tagesText(d, { weekday: 'long' });
  const jahr = d.getFullYear() === new Date().getFullYear() ? undefined : 'numeric';
  const plus = (aktion: string, label: string, slot?: string) =>
    html`<button class="ib" style="background:var(--soft);color:var(--vt)" data-a="${aktion}" ${slot && html`data-s="${slot}"`} aria-label="${label}">${ic('plus')}</button>`;
  return html`<div class="top"><div class="row sp"><button class="ib" data-a="day" data-v="-1" aria-label="Tag zurück">${ic('left')}</button><button data-a="cal" aria-label="Kalender öffnen, Tag auswählen" class="daybtn"><h1 style="font-size:21px;text-align:center">${name}<br><span class="mut" style="font:400 14px Inter,sans-serif">${tagesText(d, { day: 'numeric', month: 'long', year: jahr })}</span></h1><span class="calhint">${ic('cal')}Kalender</span></button><button class="ib" data-a="day" data-v="1" aria-label="Tag vor" ${ansicht.day >= 0 && html`disabled style="opacity:.3"`}>${ic('right')}</button></div><p class="num" style="font-size:36px;text-align:center;margin-top:14px">${de(k5(t.k))} <span style="font-size:18px">${frei() ? 'kcal' : `von ${de(budget())} kcal`}</span></p>${!frei() && html`<div class="bar" style="height:12px;border-radius:6px"><i style="width:${Math.min(100, (t.k / budget()) * 100)}%;background:var(--m)"></i></div>`}</div>
  ${SLOTS.map(([s, n]) => {
    const l = eintraege(stand.daten.log, tag, s);
    return html`<section class="sec"><div class="row sp"><h2>${n}${!!stand.daten.u.dia && l.length > 0 && html`<br><span class="mut" style="font:400 15px Inter,sans-serif">${r0(l.reduce((a, e) => a + e.c, 0))} g Kohlenhydrate</span>`}</h2>${plus('add', `${n} ergänzen`, s)}</div>${l.length ? gegessen(s) : html`<p class="mut" style="padding:8px 0">Noch nichts eingetragen</p>`}</section>`;
  })}
  <section class="sec"><div class="row sp"><h2>Bewegung</h2>${plus('sport', 'Sport eintragen')}</div>${stand.daten.act[tag]?.length ? sportZeilen() : html`<p class="mut" style="padding:8px 0">Noch nichts eingetragen</p>`}</section>
  <section class="sec">${trinkKachel()}</section>
  <section class="sec"><h2>${ansicht.day ? 'Die letzten 7 Tage' : 'Deine Woche'}</h2><p class="mut">Gegessene kcal${!frei() && ', die Linie ist dein Ziel'}</p>${wochenBalken()}</section>${nav('tag')}`;
}

function kalender(jahr: number, monat: number): void {
  const erster = new Date(jahr, monat, 1);
  const leer = (erster.getDay() + 6) % 7;
  const tage = new Date(jahr, monat + 1, 0).getDate();
  const heute = iso(new Date());
  const jetzt = new Date();
  const letzter = erster.getFullYear() === jetzt.getFullYear() && erster.getMonth() === jetzt.getMonth();
  const felder = Array.from({ length: tage }, (_, i) => {
    const k = iso(new Date(jahr, monat, i + 1));
    return html`<button data-a="today" data-v="${k}" ${k > heute && html`disabled`} aria-pressed="${String(k === schluessel())}" ${k === heute && html`aria-current="date"`}>${i + 1}${hatEintraege(stand.daten.log, k) && html`<i></i>`}</button>`;
  });
  sheet(
    'Tag auswählen',
    html`<div class="row sp"><button class="ib" data-a="calm" data-v="${jahr} ${monat - 1}" aria-label="Monat zurück">${ic('left')}</button><h3>${tagesText(erster, { month: 'long', year: 'numeric' })}</h3><button class="ib" data-a="calm" data-v="${jahr} ${monat + 1}" aria-label="Monat vor" ${letzter && html`disabled style="opacity:.3"`}>${ic('right')}</button></div><div class="calg">${['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'].map((d) => html`<span class="mut">${d}</span>`)}${Array.from({ length: leer }, () => html`<span></span>`)}${felder}</div><p class="mut" style="margin:10px 0">Ein Punkt heißt: Da hast du etwas eingetragen.</p><label>Oder Datum eingeben<input id="cald" type="date" max="${heute}" value="${schluessel()}"></label><div class="two" style="margin-top:14px">${btn('today', 'Heute', { art: 's', wert: heute })}${btn('calgo', 'Anzeigen')}</div>`,
  );
}

function zeigeTag(datumText: string): void {
  ansicht.day = Math.min(0, tagNummer(datumText) - tagNummer(iso(new Date())));
  close();
  neuMalen();
  scrollTo(0, 0);
}

export const tagebuch: Modul = {
  seiten: { tag: { titel: 'Tagebuch', zeichne } },
  aktionen: {
    day({ v }) {
      ansicht.day = Math.min(0, ansicht.day + Number(v));
      neuZeichnen();
    },
    gday({ v }) {
      ansicht.day = Number(v);
      neuMalen();
      scrollTo(0, 0);
    },
    cal: () => kalender(datum().getFullYear(), datum().getMonth()),
    calm({ v = '' }) {
      const [y = 0, m = 0] = v.split(' ').map(Number);
      const d = new Date(y, m, 1);
      kalender(d.getFullYear(), d.getMonth());
    },
    today: ({ v = '' }) => zeigeTag(v),
    calgo() {
      const v = element<HTMLInputElement>('#cald').value;
      if (!v || v > iso(new Date()) || v < '2000') return toast('Bitte ein Datum bis heute wählen');
      zeigeTag(v);
    },
  },
};
