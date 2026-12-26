// Gewicht eintragen
import { zielGewicht } from '../../kern/bedarf';
import { trend } from '../../kern/verlauf';
import { tagNummer } from '../../kern/datum';
import { grosserSprung, wiege, type Gewogen } from '../../kern/ziel';
import { de, num } from '../../kern/zahlen';
import { aendere, stand } from '../../zustand';
import { btn } from '../bausteine';
import { html, type Html } from '../html';
import { close, element, neuZeichnen, sheet, toast, type Modul } from '../steuerung';
import { frei, plan } from '../tagwahl';

/** Verlauf: die dicke Linie ist der Trend */
export function verlaufsKurve(): Html | false {
  const a = stand.daten.w;
  if (a.length < 2) return false;
  const w = Math.min(innerWidth, 480) - 70;
  const h = 190;
  const ziel = plan().pace ? [zielGewicht(stand.daten.u)!] : [];
  const tx = (i: number) => tagNummer(a[i]!.d);
  const v = [...a.map((x) => x.kg), ...ziel];
  const lo = Math.min(...v) - 0.6;
  const hi = Math.max(...v) + 0.6;
  const X = (i: number) => 38 + ((tx(i) - tx(0)) * (w - 52)) / (tx(a.length - 1) - tx(0) || 1);
  const Y = (k: number) => 10 + ((hi - k) / (hi - lo)) * (h - 24);
  const linie = (k: number, farbe: string, strich = false) =>
    html`<path d="M38 ${Y(k)}H${w}" stroke="${farbe}" ${strich && html`stroke-dasharray="5 5"`}/><text x="0" y="${Y(k) + 4}" font-size="13" fill="var(--mut)">${de(k, 1)}</text>`;
  return html`<svg style="display:block;max-width:100%;height:auto" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="Gewicht von ${de(a[0]!.kg, 1)} auf ${de(a.at(-1)!.kg, 1)} kg">${linie(Math.max(...a.map((x) => x.kg)), 'var(--line)')}${ziel.map((k) => linie(k, 'var(--mut)', true))}<path d="M${trend(a).map((x, i) => `${X(i)} ${Y(x.t)}`).join('L')}" fill="none" stroke="var(--vt)" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/>${a.map((x, i) => html`<circle cx="${X(i)}" cy="${Y(x.kg)}" r="4" fill="var(--mut)" opacity=".65"><title>${x.d.split('-').reverse().join('.')}: ${de(x.kg, 1)} kg</title></circle>`)}</svg><p class="mut">Die dicke Linie zeigt deine Richtung, die Punkte sind die einzelnen Tage.${ziel.length > 0 && ' Gestrichelt ist dein Wunschgewicht.'}</p>`;
}

function oeffne(): void {
  const letztes = stand.daten.w.at(-1)?.kg ?? stand.daten.u.kg!;
  sheet(
    'Gewicht',
    html`${verlaufsKurve()}<label style="margin-top:14px">Heute (kg)<input id="wkg" inputmode="decimal" value="${de(letztes, 1)}"></label><p class="mut" style="margin-top:8px">${!frei() && 'Deine Woche bleibt, wie sie ist. Ab der nächsten Woche rechnet die App mit deinem neuen Gewicht.'}</p><p id="werr" role="alert" style="font-weight:600;margin:10px 0"></p>${btn('savew', 'Speichern')}`,
  );
}

function speichere(bestaetigt: string | undefined): void {
  const kg = num(element<HTMLInputElement>('#wkg').value);
  const fehler = element('#werr');
  if (!(kg >= 35 && kg <= 300)) {
    fehler.textContent = 'Bitte ein Gewicht von 35 bis 300 kg eingeben.';
    return;
  }
  const letzte = stand.daten.w.at(-1);
  if (bestaetigt !== String(kg) && grosserSprung(letzte, kg, new Date())) {
    fehler.innerHTML = html`Zuletzt waren es ${de(letzte!.kg, 1)} kg. Stimmen ${de(kg, 1)} kg?<br><span style="font-weight:400">Wenn nicht, ändere oben die Zahl.</span><button class="btn s" data-a="savew" data-v="${kg}" style="margin-top:8px">Ja, stimmt</button>`.wert;
    return;
  }
  let ergebnis: Gewogen | null = null;
  aendere((z) => (ergebnis = wiege(z, kg, new Date())));
  const r = ergebnis as Gewogen | null;
  close();
  neuZeichnen();
  if (r) toast(r.meldung, () => aendere(r.rueckgaengig));
}

export const gewicht: Modul = {
  aktionen: {
    weight: oeffne,
    savew: ({ v }) => speichere(v),
  },
};
