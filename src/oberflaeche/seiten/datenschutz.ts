// „Datenschutz“: was gespeichert wird, wo es liegt und wer es sehen kann
import { VERANTWORTLICH } from '../../app';
import { stand } from '../../zustand';
import { ic, nav } from '../bausteine';
import { html, type Html } from '../html';
import { close, go, zurueck, type Modul } from '../steuerung';

const abschnitt = (titel: string, inhalt: Html): Html => html`<h2 class="gh">${titel}</h2>${inhalt}`;

/** Vor der Einrichtung gibt es keinen Verlauf, dann geht es zum Start zurück */
const zurueckVonHier = (): void => (stand.daten.eingerichtet ? zurueck() : go('wel', true));

function seite(): Html {
  return html`<div class="sec" style="padding-bottom:6px"><div class="row"><button class="ib" style="margin-left:-12px" data-a="dszur" aria-label="Zurück">${ic('left')}</button><h1 style="font-size:28px">Datenschutz</h1></div></div><div class="pad" style="padding-top:0"><p class="note"><b>Kurz gesagt:</b> Was du eingibst, bleibt auf deinem Gerät. Wir bekommen es nicht und können es nicht sehen.</p>${abschnitt(
    'Was auf deinem Gerät liegt',
    html`<p>Deine Angaben (zum Beispiel Alter, Gewicht, Allergien, Diabetes), dein Tagebuch, deine Rezepte, Fotos und Einstellungen. Die App braucht sie, um für dich zu rechnen. Sie liegen im Speicher deines Browsers. Wer dein entsperrtes Gerät benutzt, kann sie lesen.</p><p style="margin-top:8px">Es gibt kein Konto, keine Werbung, keine Cookies und keine Auswertung deines Verhaltens.</p>`,
  )}${abschnitt(
    'Was beim Öffnen übertragen wird',
    html`<p>Die App wird aus dem Internet geladen. Dabei bekommt der technische Dienstleister, der sie bereitstellt, dieselben Daten wie bei jeder Internetseite: deine IP-Adresse, Datum und Uhrzeit, die aufgerufene Datei und den Browser. Das ist nötig, damit die Seite bei dir ankommt und vor Angriffen geschützt ist. Diese Daten können auch außerhalb der EU verarbeitet werden. Deine Eingaben sind nicht dabei.</p>`,
  )}${abschnitt(
    'Wann etwas dein Gerät verlässt',
    html`<p>Nur, wenn du es selbst tust: wenn du ein Rezept oder eine Liste teilst oder eine Sicherung speicherst.</p><p style="margin-top:8px">Wenn du ein Produkt über den Barcode suchst, gehen die Nummer und deine IP-Adresse an Open Food Facts, eine gemeinnützige Organisation in Frankreich. Deine Angaben und das Kamerabild werden nicht mitgeschickt. Was du gesucht hast, speichert die App nur auf deinem Gerät, und erst, wenn du das Produkt übernimmst.</p><p class="note" style="margin-top:8px"><b>Achtung:</b> In der Sicherung stehen alle deine Angaben, auch zur Gesundheit. Sie ist nicht mit einem Passwort geschützt. Bewahre sie sicher auf und schick sie niemandem.</p>`,
  )}${abschnitt(
    'Ansehen, mitnehmen, löschen',
    html`<p>Unter „Mein Plan“ bei „Meine Daten und Sicherung“ kannst du alles als Datei speichern oder löschen. Bis du sie löschst, bleiben sie auf deinem Gerät.</p><p style="margin-top:8px">Bei Daten, die beim Öffnen übertragen werden, hast du ein Recht auf Auskunft, Berichtigung, Löschung, Einschränkung und Widerspruch. Du kannst dich auch bei einer Datenschutz-Aufsichtsbehörde beschweren.</p>`,
  )}${abschnitt(
    'Wer verantwortlich ist',
    html`<p>${VERANTWORTLICH || 'Diese Fassung ist nur zum Testen. Name und Kontakt stehen hier, bevor die App veröffentlicht wird. Bis dahin frag die Person, von der du den Link hast.'}</p>`,
  )}</div>${stand.daten.eingerichtet && nav('')}`;
}

export const datenschutz: Modul = {
  seiten: { datenschutz: { titel: 'Datenschutz', zeichne: seite, zurueckTaste: zurueckVonHier } },
  aktionen: {
    dszur: zurueckVonHier,
    datenschutz() {
      close();
      go('datenschutz');
    },
  },
};
