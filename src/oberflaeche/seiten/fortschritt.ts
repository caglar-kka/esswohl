// „Dein Fortschritt“: der Trend zählt, nicht der einzelne Tag
import { goalOf, zielGewicht } from '../../kern/bedarf';
import { verlaufStand, wochenBlick } from '../../kern/verlauf';
import { de, k5, r0 } from '../../kern/zahlen';
import { stand } from '../../zustand';
import { head, ic, nav } from '../bausteine';
import { verlaufsKurve } from '../fenster/gewicht';
import { html, type Html, type Wert } from '../html';
import type { Modul } from '../steuerung';
import { datum, frei, plan, tagesText } from '../tagwahl';

const WOCHEN = ['Letzte 7 Tage', 'Die Woche davor', 'Vor 2 Wochen', 'Vor 3 Wochen'];

function woche(w: number): Html | false {
  const b = wochenBlick(stand.daten, new Date(), w);
  if (b.leer && w) return false;
  // Bei früheren Wochen nur zeigen, wozu es etwas gibt
  const zelle = (name: string, wert: string, da: boolean): Wert =>
    (!w || da) && html`<div><span class="mut">${name}</span><b>${wert}</b></div>`;
  const inhalt = b.leer
    ? html`<p class="mut">Noch zu wenig eingetragen. Heute zählt erst morgen mit.</p>`
    : html`<div class="wog">${zelle('Gewicht', b.gewicht === null ? '–' : `${de(b.gewicht, 1)} kg`, b.gewicht !== null)}${zelle('Essen am Tag', b.essen === null ? 'noch zu wenig Einträge' : `${de(k5(b.essen))} kcal`, b.essen !== null)}${zelle('Bewegung', `${b.minuten} Minuten`, b.minuten > 0)}${zelle('Trinken am Tag', b.glaeser === null ? '–' : `${de(b.glaeser, 1)} Gläser`, b.glaeser !== null)}</div>${b.essen !== null && html`<p class="mut" style="margin-top:6px">Essen an ${b.essenTage} Tagen eingetragen${!w && '. Heute zählt erst morgen mit'}</p>`}`;
  return html`<div class="tile wo"><h3>${WOCHEN[w]!}</h3>${inhalt}</div>`;
}

function zeichne(): Html {
  const { u, w, st } = stand.daten;
  const P = plan();
  const v = verlaufStand(u, w, st?.kg ?? null, goalOf(u)[0], frei(), new Date());
  const bis = (wochen: number): string => tagesText(datum(wochen * 7), { month: 'long', year: 'numeric' });
  const z = zielGewicht(u)!;
  const ziel =
    v.mitZiel &&
    html`<div class="tile"><h2>Dein Ziel</h2><p class="num" style="font-size:36px;color:var(--vt);margin-top:8px">${v.rest <= 0 ? 'Geschafft!' : `${de(Math.max(0, v.weg), 1)} von ${de(v.ganz, 1)} kg`}</p><div class="bar" style="height:14px;border-radius:7px;color:var(--vt)" role="img" aria-label="${r0(v.anteil * 100)} Prozent des Weges geschafft"><i style="width:${v.anteil * 100}%;background:var(--vt)"></i></div><div class="row sp mut" style="margin-top:6px"><span>Start ${de(v.start, 1)} kg</span><span>Ziel ${de(z, z % 1 ? 1 : 0)} kg</span></div>${v.rest > 0 && P.pace && html`<p style="margin-top:10px">Noch ${de(v.rest, 1)} kg. Mit dem geplanten Tempo etwa bis ${bis(Math.ceil(v.rest / P.pace.rate))}.</p>`}${w.length > 1 && html`<p class="mut" style="margin-top:6px">Gerechnet mit dem Durchschnitt der letzten 2 Wochen.</p>`}</div>`;
  const frueher = [1, 2, 3].map(woche).filter((x): x is Html => x !== false);
  return html`${head('Dein Fortschritt')}<section class="sec" style="padding-top:14px">${ziel}<div class="tile" style="margin-top:14px"><h2>Gewicht</h2><p style="margin:8px 0 12px">${v.satz}</p>${verlaufsKurve()}<div style="margin-top:12px"><button class="btn s" data-a="weight">${ic('plus')}Gewicht eintragen</button></div></div><h2 style="margin:24px 0 4px">Woche für Woche</h2><p class="mut" style="margin-bottom:10px">Durchschnitt aus dem, was du eingetragen hast.</p>${woche(0)}${frueher.length > 0 && html`<details class="know" style="margin-top:10px"><summary><b>Frühere Wochen</b></summary>${frueher}</details>`}<p class="note" style="margin-top:14px">Ein bis zwei Kilo rauf und runter sind von Tag zu Tag normal. Darum bewertet die App keinen einzelnen Tag, sondern nur längere Zeiträume.</p></section>${nav('')}`;
}

export const fortschritt: Modul = {
  seiten: { weg: { titel: 'Dein Fortschritt', zeichne } },
};
