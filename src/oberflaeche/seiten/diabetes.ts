// Diabetes-Bereich: Essen, Snacks, Getränke und Wissen. Ist der Schalter aus, gibt es ihn nicht.
import { DIABETES_SICHTBAR } from '../../app';
import { GERICHTE, slotAnteil } from '../../inhalte/daten';
import getraenke from '../../inhalte/getraenke.json';
import { TIPS } from '../../inhalte/wissen';
import { ok } from '../../kern/ausschluss';
import { khOk } from '../../kern/bedarf';
import { passend } from '../../kern/vorschlaege';
import { k5 } from '../../kern/zahlen';
import type { Slot } from '../../typen';
import { stand } from '../../zustand';
import { artikel, DIABETES_GRUPPE } from '../artikel';
import { btn, chip, head, ic, nav } from '../bausteine';
import { html, type Html, type Wert } from '../html';
import { ideen } from '../ideenStand';
import { karte, unterzuckerKnopf } from '../karten';
import { go, kontext, neuZeichnen, type Modul } from '../steuerung';
import { frei } from '../tagwahl';

const REITER = [
  ['essen', 'Essen'],
  ['snack', 'Snacks'],
  ['trinken', 'Trinken'],
  ['wissen', 'Wissen'],
] as const;

const MILCH = /Ayran|milch|Soja/i;

const zustand = { reiter: 'essen', mahlzeit: 'fr' as 'fr' | 'mi' };

function zeigeReiter(reiter: string): void {
  zustand.reiter = reiter;
  ideen.more = 0;
}

export function zeigeDiabetesWissen(): void {
  zeigeReiter('wissen');
  go('dia');
}

function liste(s: Slot): Html {
  const k = kontext();
  const eingestellt = !!k.u.dia;
  const beispiel = s === 'fr' ? 400 : s === 'sn' ? 200 : 500;
  const ziel = k.P.kcal * slotAnteil(s);
  const alle = GERICHTE.filter((m) => m.d && m.s!.includes(s) && ok(k.F, k.u, m.z))
    .map((m) => passend(k, m, false, eingestellt ? ziel : beispiel))
    .filter((b) => khOk(k.u, k.P.kcal, b.s, ziel));
  const n = 10 + ideen.more * 15;
  const portion = !eingestellt
    ? `Die Portionen sind Beispiele mit etwa ${beispiel} kcal. Wie viel passt, hängt von der Person ab.`
    : frei()
      ? 'Die Portionen sind nur Beispiele.'
      : `Für dich auf etwa ${k5(ziel)} kcal gerechnet.`;
  const mehr: Wert =
    alle.length > n
      ? html`<div style="margin-top:14px">${btn('more', `Mehr zeigen (${alle.length - n})`, { art: 's' })}</div>`
      : !alle.length && html`<p class="note">Hier passt nichts zu allen Angaben. Ändere deine Ausschlüsse in „Mein Plan“.</p>`;
  return html`<p class="mut" style="margin:12px 0 4px">${alle.length} ${alle.length === 1 ? 'Idee' : 'Ideen'}. ${portion}</p>${alle.slice(0, n).map((b) => karte(b, s))}${mehr}`;
}

function getraenkeListe(): Html {
  const zeichen = (n: string): string => (/tee/i.test(n) ? '🍵' : /Kaffee/.test(n) ? '☕' : MILCH.test(n) ? '🥛' : '💧');
  const gruppen: readonly (readonly [string, boolean])[] = [
    ['Gegen den Durst', false],
    ['Zählt als kleiner Snack', true],
  ];
  return html`${gruppen.map(
    ([titel, snack], i) =>
      html`<h2 ${i > 0 && html`style="margin-top:22px"`}>${titel}</h2>${(getraenke as string[][])
        .filter(([n]) => MILCH.test(n!) === snack)
        .map(([n, t]) => html`<div class="item"><span class="th em" aria-hidden="true">${zeichen(n!)}</span><span class="g"><b>${n!}</b><br><span class="mut">${t!}</span></span></div>`)}`,
  )}<h2 style="margin:22px 0 8px">Besser selten</h2><p class="tick1">${ic('x')}<span><b>Saft, Smoothies, Limo, Cola, Energydrinks und gezuckerter Eistee.</b> Flüssiger Zucker kommt sehr schnell ins Blut. Auch „100 % Frucht“ hat viel Zucker.</span></p><p class="tick1">${ic('x')}<span><b>Alkohol.</b> Mit Insulin oder manchen Diabetes-Tabletten kann er noch Stunden später zu Unterzucker führen, auch nachts. In der Schwangerschaft gar keinen Alkohol.</span></p><p class="note" style="margin-top:14px"><b>Light und Zero:</b> ab und zu in Ordnung, Wasser ist besser. Bei Unterzucker helfen sie nicht.</p>`;
}

function hinweis(eingestellt: boolean): Wert {
  if (!eingestellt)
    return html`<p class="note" style="margin-bottom:14px">Kochst du für jemanden mit Diabetes? Diese Ideen schmecken allen. Hast du selbst Diabetes, stell es hier ein.<button class="link" style="display:block" data-a="edit" data-v="diab">Diabetes einstellen</button></p>`;
  if (frei())
    return html`<p class="note" style="margin-bottom:14px">${stand.daten.u.dia !== 't2' && html`<b>Diese Ideen sind vor allem für Typ 2 gedacht.</b> `}Für dich gilt der Plan deiner Praxis. Ändere dein Essen bitte nicht stark, ohne das zu besprechen.</p>`;
  return zustand.reiter === 'essen' && html`<p class="mut" style="margin-bottom:12px">Die ganze App ist auf Diabetes eingestellt, auch Vorschläge und Wochenplan.</p>`;
}

function inhalt(): Html {
  if (zustand.reiter === 'trinken') return getraenkeListe();
  if (zustand.reiter === 'wissen') return html`${TIPS.map((t, i) => t[0] === DIABETES_GRUPPE && artikel(i))}`;
  if (zustand.reiter === 'snack') return liste('sn');
  const wahl = (v: 'fr' | 'mi', name: string): Html =>
    html`<button data-a="dsl" data-v="${v}" aria-pressed="${String(zustand.mahlzeit === v)}">${name}</button>`;
  return html`<div class="seg">${wahl('fr', 'Frühstück')}${wahl('mi', 'Mittag und Abend')}</div>${liste(zustand.mahlzeit)}`;
}

function zeichne(): Html {
  const eingestellt = !!stand.daten.u.dia;
  return html`${head('Diabetes', html`<div class="four" style="margin-top:12px;padding:0">${REITER.map(([v, n]) => chip('dt', v, n, zustand.reiter === v))}</div>`)}<div class="pad" style="padding-top:16px">${(!eingestellt || frei()) && html`<div style="margin-bottom:12px">${unterzuckerKnopf()}</div>`}${hinweis(eingestellt)}${inhalt()}<p class="mut" style="margin-top:18px">Die Kohlenhydrate sind Näherungswerte. <b>Berechne damit kein Insulin.</b> Grundlage: Empfehlung der Deutschen Diabetes Gesellschaft zur Ernährung bei Typ 2 (2025), diabinfo.de und Techniker Krankenkasse. Kein Ersatz für ärztlichen Rat.</p></div>${nav('')}`;
}

export const diabetes: Modul = DIABETES_SICHTBAR
  ? {
      seiten: { dia: { titel: 'Diabetes', zeichne } },
      aktionen: {
        dt({ v = 'essen' }) {
          zeigeReiter(v);
          neuZeichnen();
        },
        dsl({ v }) {
          zustand.mahlzeit = v === 'mi' ? 'mi' : 'fr';
          ideen.more = 0;
          neuZeichnen();
        },
        diatr() {
          zeigeReiter('trinken');
          go('dia');
        },
      },
    }
  : {};
