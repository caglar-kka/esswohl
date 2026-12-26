// „Woche“: Wochenplan ansehen, tauschen, eintragen, teilen, einkaufen
import { DIABETES_SICHTBAR } from '../../app';
import { SLOTS } from '../../inhalte/daten';
import { KH_PRAXIS, SCHWANGER_KH } from './planAnsicht';
import { planung } from '../../kern/anpassen';
import { weekShop } from '../../kern/einkauf';
import { entry, sum } from '../../kern/mengen';
import { eintraege, fuegeEin, type Zuruecknahme } from '../../kern/tagebuch';
import { grams, isFish, isRest, makeWeek, tausche, weekSig, wochenTag } from '../../kern/woche';
import { de, k5, r0 } from '../../kern/zahlen';
import type { Slot, Woche } from '../../typen';
import { aendere, stand, type Zustand } from '../../zustand';
import { btn, ic, mline, persWahl, stack } from '../bausteine';
import { teileText } from '../fenster/teilen';
import { html, type Html } from '../html';
import { ideen } from '../ideenStand';
import { karte } from '../karten';
import { ansicht, go, kontext, neuZeichnen, toast, zeichne, type Modul } from '../steuerung';
import { datum, frei, schluessel, tagesText } from '../tagwahl';

/** Ersetzt die Woche mit frisch gerechnetem Ziel; das festgehaltene Ziel der alten Woche gilt nicht mehr */
function neuPlanen(z: Zustand): void {
  const sig = z.week?.sig;
  z.week = null;
  const woche = makeWeek(kontext(), planung(z, new Date()));
  if (sig) woche.sig = 'alt';
  z.week = woche;
}

function aktuelleWoche(): Woche {
  if (!stand.daten.week) aendere(neuPlanen);
  return stand.daten.week!;
}

const wochenDatum = (i: number): Date => datum(i - wochenTag(stand.daten.week, new Date()));

export function wochenAnsicht(): Html {
  const W = aktuelleWoche();
  const off = wochenTag(W, new Date());
  if (off > 6)
    return html`<p class="note"><b>Deine Woche ist zu Ende.</b> Möchtest du eine neue planen?</p><div style="margin-top:14px">${btn('reweek', html`${ic('cal')}Neue Woche planen`)}</div>`;
  ideen.wd = Math.min(6, Math.max(ideen.wd, off));
  const { F, P } = kontext();
  const i0 = ideen.wd;
  const d = W.days[i0]!;
  const { pers, cook2 } = stand.daten;
  const s = sum(F, Object.values(d).flatMap((b) => b.z));
  const alle = W.days.flatMap((x) => Object.values(x));
  const auf = W.sig === weekSig(W, pers);
  const anderesZiel = Math.abs(W.k - P.kcal) >= 50 && !frei();
  const tage = W.days.map(
    (_, i) =>
      i >= off &&
      html`<button data-a="wd" data-v="${i}" aria-pressed="${String(i0 === i)}"><span>${tagesText(wochenDatum(i), { weekday: 'short' }).replace('.', '')}</span><b>${wochenDatum(i).getDate()}</b></button>`,
  );
  const mahlzeiten = SLOTS.map(([slot, name]) => {
    const b = d[slot];
    if (!b)
      return html`<p class="note" style="margin-top:14px">${name}: Dafür gibt es nichts Passendes. Nimm einen Ausschluss zurück oder trag selbst etwas ein.</p>`;
    const doppelt = slot === 'ab' && i0 < 6 && isRest(W.days, i0 + 1, 'mi');
    const zusatz = isRest(W.days, i0, slot)
      ? html` <b style="color:var(--vt)">Rest vom Vortag, gut durcherhitzen</b>`
      : doppelt && html` <b style="color:var(--vt)">Doppelt kochen, der Rest ist fürs nächste Mittagessen. Rest schnell abkühlen lassen und in den Kühlschrank stellen.</b>`;
    const knopf = html`<button class="ib" style="background:var(--soft);color:var(--vt)" data-a="swap" data-v="${slot}" aria-label="${name} tauschen">${ic('swap')}</button>`;
    return html`<p class="mut" style="margin-top:14px">${name}${zusatz}</p>${karte(b, slot, '', { tag: i0, knopf })}`;
  });
  return html`<div class="wk">${tage}</div>${DIABETES_SICHTBAR && stand.daten.u.dia === 'ss' && html`<p class="note" style="margin-bottom:12px">${SCHWANGER_KH}</p>`}${DIABETES_SICHTBAR && !!stand.daten.u.dia && frei() && html`<p class="note" style="margin-bottom:12px">${KH_PRAXIS}</p>`}${anderesZiel && html`<p class="note" style="margin-bottom:12px">Dein Tagesziel ist jetzt ${de(P.kcal)} kcal. Diese Woche ist noch mit ${de(W.k)} geplant. Du kannst sie so lassen.<button class="link" style="display:block" data-a="reweek">Woche neu planen</button></p>`}<div class="note"><b>${de(k5(s.k))} kcal</b>${!frei() && ` an diesem Tag, geplant sind etwa ${de(W.k)}`}<div style="margin:10px 0">${stack(s)}</div>${mline(s)}</div>
  ${mahlzeiten}
  ${i0 === off && html`<div style="margin-top:14px">${btn('logday', html`${ic('check')}Alles für heute eintragen`, { art: 's' })}</div>`}
  <div class="tile" style="margin-top:18px"><h2>Für die ganze Woche einkaufen</h2>${persWahl(pers)}${!auf && !!W.sig && html`<p class="mut" style="margin-bottom:8px">Dein Wochenplan hat sich geändert.</p>`}${auf ? btn('go', html`${ic('check')}Steht auf der Einkaufsliste`, { art: 's', wert: 'kauf' }) : btn('shopweek', html`${ic('cart')}${W.sig ? 'Einkaufsliste anpassen' : 'Alles auf die Einkaufsliste'}`)}</div>
  <label class="row sw"><input type="checkbox" id="cook2" ${cook2 && html`checked`}><span class="g">Einmal kochen, zweimal essen<br><span class="mut" style="font-weight:400">Dreimal pro Woche gibt es das Abendessen am nächsten Mittag noch einmal. Beim Umschalten wird die Woche neu geplant.</span></span></label><div class="two" style="margin-top:16px"><button class="btn s" data-a="reweek" style="padding:0 8px">${ic('swap')}Neu planen</button><button class="btn s" data-a="sharewk" style="padding:0 8px">${ic('share')}Woche teilen</button></div><p class="mut" style="margin-top:16px">Diese Woche: ${r0(alle.reduce((a, b) => a + grams(F, b, 'fleisch'), 0))} g Fleisch, ${alle.filter((b) => isFish(F, b)).length}-mal Fisch oder Meeresfrüchte. Die Deutsche Gesellschaft für Ernährung empfiehlt höchstens 300 g Fleisch, ein- bis zweimal Fisch und mindestens einmal Hülsenfrüchte, also Linsen, Bohnen oder Erbsen.</p>`;
}

function wochenText(W: Woche): string {
  const off = wochenTag(W, new Date());
  const tage = W.days.map((d, i) =>
    i < off
      ? ''
      : `${tagesText(wochenDatum(i), { weekday: 'long', day: 'numeric', month: 'long' })}\n${SLOTS.filter(([s]) => d[s])
          .map(([s, name]) => `- ${name}: ${d[s]!.t.n}`)
          .join('\n')}`,
  );
  return `Mein Wochenplan\n\n${tage.filter(Boolean).join('\n\n')}`;
}

function tauschen(slot: Slot): void {
  const vorher = stand.daten.week!;
  const r = tausche(kontext(), planung(stand.daten, new Date()), vorher.days, ideen.wd, slot);
  aendere((z) => (z.week = { ...vorher, days: r.days }));
  neuZeichnen();
  if (r.getauscht) toast('Getauscht', () => aendere((z) => (z.week = vorher)));
  else toast('Dafür gibt es nichts anderes');
}

function allesEintragen(): void {
  ansicht.day = 0;
  const tag = stand.daten.week!.days[wochenTag(stand.daten.week, new Date())] ?? {};
  const heute = schluessel(0);
  const zurueck: Zuruecknahme[] = [];
  aendere((z) => {
    for (const [s] of SLOTS) {
      const b = tag[s];
      if (b && !eintraege(z.log, heute, s).length) zurueck.push(fuegeEin(z, heute, s, [entry(b)]));
    }
  });
  go('heute');
  if (zurueck.length) toast('Für heute eingetragen', () => aendere((z) => zurueck.forEach((f) => f(z))));
  else toast('Heute ist schon alles eingetragen');
}

function wocheAufListe(): void {
  const { shop, week, home, pers } = stand.daten;
  const r = weekShop(kontext().F, shop, week!, { zuHause: home, personen: pers, heute: new Date() });
  const sig = week!.sig;
  aendere((z) => {
    z.shop = r.liste;
    z.week = r.woche;
  });
  go('kauf');
  toast(r.aktualisiert ? 'Mengen für deine Woche aktualisiert' : 'Deine Woche steht auf der Liste', () =>
    aendere((z) => {
      z.shop = shop;
      z.week = { ...z.week!, sig };
    }),
  );
}

export const wochenplan: Modul = {
  aktionen: {
    wd({ v }) {
      ideen.wd = Number(v);
      neuZeichnen();
    },
    swap: ({ v }) => tauschen(v as Slot),
    logday: allesEintragen,
    shopweek: wocheAufListe,
    sharewk: () => teileText('Mein Wochenplan', wochenText(stand.daten.week!)),
    reweek() {
      const vorher = stand.daten.week;
      const wd = ideen.wd;
      aendere(neuPlanen);
      zeichne();
      scrollTo(0, 0);
      toast('Neue Woche geplant', () => {
        ideen.wd = wd;
        aendere((z) => (z.week = vorher));
      });
    },
  },
  aenderung(feld) {
    if (feld.id !== 'cook2') return;
    aendere((z) => {
      z.cook2 = feld.checked;
      neuPlanen(z);
    });
    neuZeichnen();
  },
};
