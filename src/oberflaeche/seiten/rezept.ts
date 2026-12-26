// „Rezept ändern“: Zutaten eines Gerichts oder Shakes anpassen und unter eigenem Namen speichern
import { slotName } from '../../inhalte/daten';
import { neueId } from '../../kern/kennung';
import { geaendertesRezept, meinName, nameVergeben } from '../../kern/kochen';
import { entry } from '../../kern/mengen';
import { fuegeEin, type Zuruecknahme } from '../../kern/tagebuch';
import type { EigenesRezept } from '../../typen';
import { aendere, stand } from '../../zustand';
import { bearbeitung, geaendert } from '../bearbeitung';
import { btn, ic, nav } from '../bausteine';
import { nimmMit } from '../favoriten';
import { html, type Html } from '../html';
import { merkeVorschlag } from '../karten';
import { aktionen, ansicht, close, element, go, kontext, neuZeichnen, sheet, toast, zeichne, zurueck, type Modul } from '../steuerung';
import { fuer, schluessel } from '../tagwahl';
import { bearbeiteteZutaten, mengen, sammeln } from './kochen';

type Art = 'neu' | 'eintragen' | 'ersetzen';

/** Das eigene Rezept, das gerade geändert wird */
const eigenes = (): EigenesRezept | undefined =>
  bearbeitung.akt?.original.t.mine ? stand.daten.mine.find((x) => x.t.n === bearbeitung.akt!.original.t.n) : undefined;

function seite(): Html {
  const b = bearbeitung.akt;
  if (!b) return html`<div class="sec"><p class="note" style="margin-bottom:12px">Hier ist gerade nichts zu ändern.</p>${btn('zur', 'Zurück')}</div>${nav('')}`;
  const z = bearbeiteteZutaten();
  return html`<div class="sec" style="padding-bottom:6px"><div class="row"><button class="ib" style="margin-left:-12px" data-a="rzzurueck" aria-label="Zurück">${ic('left')}</button><h1 style="font-size:28px">Rezept ändern</h1></div><p class="mut">Original: ${b.original.t.n}.${!eigenes() && ' Es bleibt, wie es ist.'}</p></div><div class="pad rzende">${stand.daten.u.care.includes('k') && html`<p class="note" style="margin-bottom:10px">Ob dieses Rezept bei deiner Krankheit passt, prüft die App nicht. Frag in deiner Praxis.</p>`}${b.entfernt.length > 0 && html`<p class="note" style="margin-bottom:10px">Nicht übernommen (passt nicht zu deinen Angaben): <b>${b.entfernt.join(', ')}</b></p>`}${b.schritt === 'sammeln' ? sammeln(z) : mengen(z)}</div>${nav('')}`;
}

/** Ungespeicherte Änderungen bleiben liegen: sagen, wie man zurückkommt */
function verlassen(): void {
  if (!bearbeitung.akt || !geaendert(bearbeitung.akt)) return;
  toast('Noch nicht gespeichert', () => go('rezept'), 'Weiter ändern');
}

function zurueckSchritt(): void {
  const b = bearbeitung.akt;
  if (b?.schritt !== 'sammeln') return zurueck();
  b.schritt = 'mengen';
  zeichne();
  scrollTo(0, 0);
}

function nameFenster(art: Art): void {
  const b = bearbeitung.akt;
  if (!b || !bearbeiteteZutaten().length) return;
  const name = art === 'ersetzen' ? b.original.t.n : meinName(stand.daten.mine, b.original.t.n);
  const text = { neu: 'Speichern', eintragen: 'Speichern und eintragen', ersetzen: 'Änderungen speichern' }[art];
  sheet(
    'Wie soll dein Rezept heißen?',
    html`<label>Name<input id="rn" maxlength="40" value="${name}" aria-describedby="rnerr"></label><p id="rnerr" role="alert" style="font-weight:600;margin:8px 0"></p><p class="mut" style="margin-bottom:14px">${art === 'ersetzen' ? 'Schon eingetragene Mahlzeiten bleiben, wie sie waren.' : 'Das Original bleibt unverändert.'}${art === 'eintragen' && ` Eingetragen wird${fuer() || ' für heute'} bei ${slotName(b.slot)}.`} Du findest dein Rezept beim Herz oben unter „Von dir“.</p><button class="btn" data-a="rzfertig" data-v="${art}">${text}</button>`,
  );
}

/** Die Bearbeitung ist fertig: „Zurück“ führt nicht wieder hinein */
function verlasse(): void {
  bearbeitung.akt = null;
  ansicht.hist = ansicht.hist.filter((h) => h[0] !== 'rezept');
}

function speichere(art: Art): void {
  const b = bearbeitung.akt;
  const z = bearbeiteteZutaten();
  if (!b || !z.length) return;
  const name = element<HTMLInputElement>('#rn').value.trim();
  const alt = art === 'ersetzen' ? eigenes() : undefined;
  const andere = stand.daten.mine.filter((x) => x.id !== alt?.id);
  if (!name || nameVergeben(andere, name)) {
    element('#rnerr').textContent = name ? 'Diesen Namen gibt es schon. Bitte nimm einen anderen.' : 'Bitte einen Namen eingeben.';
    return element('#rn').focus();
  }
  const rezept: EigenesRezept = { ...geaendertesRezept(kontext().F, name, b.original, z), id: alt?.id ?? neueId() };
  const vorher = stand.daten.mine;
  const tag = schluessel();
  let weg: Zuruecknahme = () => {};
  aendere((s) => {
    s.mine = alt ? s.mine.map((x) => (x.id === alt.id ? rezept : x)) : [...s.mine, rezept];
    if (art === 'eintragen') weg = fuegeEin(s, tag, b.slot, [entry(rezept)]);
  });
  const umbenannt = alt && alt.t.n !== name ? nimmMit(alt.t.n, name) : () => {};
  const text = art === 'eintragen' ? `${name}${fuer()} bei ${slotName(b.slot)} eingetragen` : 'Rezept gespeichert. Es steht unter „Von dir“.';
  close();
  verlasse();
  if (art === 'eintragen') go(ansicht.day ? 'tag' : 'heute');
  else {
    zurueck();
    neuZeichnen();
    aktionen.open!({ v: merkeVorschlag(rezept), s: b.slot }, document.body);
  }
  toast(text, () => {
    aendere((s) => {
      weg(s);
      s.mine = vorher;
    });
    umbenannt();
    if (art !== 'eintragen') return close();
    // Zurück in die Bearbeitung, wie sie vor dem Speichern war
    bearbeitung.akt = b;
    go('rezept');
  });
}

export const rezeptSeite: Modul = {
  seiten: { rezept: { titel: 'Rezept ändern', zeichne: seite, zurueckTaste: zurueckSchritt, verlassen } },
  aktionen: {
    rzzurueck: zurueckSchritt,
    rzfrage: ({ v }) => nameFenster(v as Art),
    rzfertig: ({ v }) => speichere(v as Art),
  },
};
