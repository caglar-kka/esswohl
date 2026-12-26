// Gläser abhaken und ans Trinken erinnern, solange die App offen ist
import { iso } from '../../kern/datum';
import { faellig, stundeVon, trinkZeiten, uhr } from '../../kern/trinken';
import { de } from '../../kern/zahlen';
import { aendere, stand } from '../../zustand';
import { btn, ic } from '../bausteine';
import { html } from '../html';
import { ansicht, close, element, neuZeichnen, sheet, toast, type Modul } from '../steuerung';
import { frei, plan, schluessel } from '../tagwahl';

let probe = false;
let gesagt = '';

function zeigeNachricht(nurProbe = false): void {
  const n = stand.daten.water[iso(new Date())] ?? 0;
  probe = nurProbe;
  const b = element('#ban');
  b.innerHTML = html`${ic('drop')}<span class="g">${nurProbe && html`<span class="sm">Nur zur Probe</span><br>`}<b>Zeit für ein Glas Wasser</b><br><span class="sm">${n} von ${plan().water} Gläsern geschafft</span></span><button data-a="drink">${nurProbe ? 'Alles klar' : 'Getrunken'}</button><button class="ib" data-a="later" aria-label="Später">${ic('x')}</button>`.wert;
  b.style.display = 'flex';
}

const verstecke = (): void => {
  element('#ban').style.display = 'none';
};

function erinnere(): void {
  const { eingerichtet, rem, water } = stand.daten;
  if (!eingerichtet || !rem.on || frei() || ansicht.view === 'on' || ansicht.view === 'wel') return;
  const jetzt = new Date();
  const tag = iso(jetzt);
  const dran = faellig(rem, plan().water, water[tag] ?? 0, stundeVon(jetzt));
  if (dran === null || gesagt === tag + dran) return;
  gesagt = tag + dran;
  zeigeNachricht();
}

function fensterOeffnen(): void {
  const r = stand.daten.rem;
  const glaeser = plan().water;
  const auswahl = (k: 'a' | 'b', name: string) =>
    html`<label class="g">${name}<select id="r-${k}">${Array.from({ length: k === 'a' ? 8 : 10 }, (_, i) => i + (k === 'a' ? 5 : 14)).map(
      (x) => html`<option value="${x}" ${x === r[k] && html`selected`}>${x}:00 Uhr</option>`,
    )}</select></label>`;
  sheet(
    'Ans Trinken erinnern',
    html`<p>Die App meldet sich, wenn es Zeit für das nächste Glas ist. Für dich sind <b>${glaeser} Gläser</b> am Tag gut, je 250 ml. Das ist aus Alter und Gewicht berechnet.</p><p style="font-weight:600;margin-top:16px">Wann soll die App dich erinnern?</p><div class="row" style="margin:8px 0 16px">${auswahl('a', 'Von')}${auswahl('b', 'Bis')}</div><p class="note">Etwa alle ${de((r.b - r.a) / (glaeser - 1), 1)} Stunden ein Glas:<br><b>${trinkZeiten(r, glaeser).map((t) => uhr(t).replace(' Uhr', '')).join(', ')} Uhr</b></p><p class="mut" style="margin:14px 0">Trinke über den Tag verteilt und hole nichts auf einmal nach. In der Web-App kommt die Erinnerung nur, solange die App offen ist. Bei Hitze und Sport brauchst du mehr.</p><div style="display:grid;gap:10px">${btn('remon', r.on ? 'Erinnerung ausschalten' : 'Erinnerung einschalten')}${btn('remdemo', 'Nachricht einmal zur Probe zeigen', { art: 's' })}</div>`,
  );
}

export function starteErinnerung(): void {
  setInterval(erinnere, 30_000);
}

export const trinken: Modul = {
  aktionen: {
    glass({ v }) {
      const tag = schluessel();
      const i = Number(v);
      aendere((z) => (z.water[tag] = i < (z.water[tag] ?? 0) ? i : i + 1));
      neuZeichnen();
    },
    drink() {
      verstecke();
      if (probe) return;
      const tag = iso(new Date());
      aendere((z) => (z.water[tag] = Math.min(8, (z.water[tag] ?? 0) + 1)));
      neuZeichnen();
    },
    later: verstecke,
    rem: fensterOeffnen,
    remon() {
      aendere((z) => (z.rem.on = !z.rem.on));
      close();
      neuZeichnen();
      toast(stand.daten.rem.on ? 'Erinnerung ist an' : 'Erinnerung ist aus');
      erinnere();
    },
    remdemo() {
      close();
      zeigeNachricht(true);
    },
  },
  aenderung(feld) {
    if (feld.id !== 'r-a' && feld.id !== 'r-b') return;
    const von = feld.id === 'r-a';
    aendere((z) => {
      const r = z.rem;
      if (von) r.a = Number(feld.value);
      else r.b = Number(feld.value);
      // Mindestens 8 Stunden Abstand
      if (r.b - r.a < 8) {
        if (von) r.b = r.a + 8;
        else r.a = r.b - 8;
      }
    });
    fensterOeffnen();
  },
};
