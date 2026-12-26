// „Mein Plan“: Ergebnis, Angaben ändern, Farben, Daten und Sicherung
import { DIABETES_SICHTBAR } from '../../app';
import { aendere, stand, type Farbwelt } from '../../zustand';
import { btn, ic } from '../bausteine';
import { wendeFarbenAn } from '../dienste';
import { html } from '../html';
import { ideen } from '../ideenStand';
import { diaPlan, planHtml } from '../seiten/planAnsicht';
import { seitenFolge } from '../seiten/einrichtung';
import { ansicht, close, fenster, go, sheet, type Modul } from '../steuerung';

const FARBWELTEN: readonly (readonly [Farbwelt, string, string])[] = [
  ['beere', 'Beere', '#8c2a5a'],
  ['sonne', 'Sonne', '#d9730d'],
  ['garten', 'Garten', '#2f6a3f'],
  ['meer', 'Meer', '#0f6f86'],
];

const BEREICHE = [
  ['weg', 'down', 'Fortschritt'],
  ['fit', 'move', 'Bewegung'],
  ['wissen', 'book', 'Ess-Wissen'],
  ['dia', 'heart', 'Diabetes'],
] as const;

const AENDERN: readonly (readonly [string, string])[] = [
  ['ziel', 'Ziel und Gesundheit'],
  ['du', 'Alter, Größe, Gewicht'],
  ['alltag', 'Alltag'],
  ['wunsch', 'Wunschgewicht und Tempo'],
  ['mag', 'Was dir schmeckt'],
  ['nicht', 'Was nicht geht'],
];

export const istInstalliert = (): boolean =>
  matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;

const startbildschirm = html`<h3 style="margin-top:16px">Auf den Startbildschirm legen</h3><p>Dann öffnest du die App wie jede andere, und dein Gerät löscht deine Einträge nicht so leicht.</p><p><b>Android (Chrome):</b> Tippe oben rechts auf die drei Punkte, dann auf „Zum Startbildschirm hinzufügen“ oder „App installieren“.</p><p><b>iPhone (Safari):</b> Tippe auf den Teilen-Knopf, dann auf „Zum Home-Bildschirm“.</p><p class="note"><b>iPhone:</b> Die App vom Home-Bildschirm hat einen eigenen Speicher. Deine Einträge aus Safari sind dort nicht. Speichere vorher eine Sicherung und lade sie dann in der neuen App.</p>`;

function oeffne(): void {
  const { u, farben } = stand.daten;
  const diabetes = !DIABETES_SICHTBAR
    ? ''
    : u.dia
      ? diaPlan(u, false, 'margin-bottom:16px')
      : html`<button class="opt" style="margin-bottom:16px" data-a="edit" data-v="diab"><span class="oi">${ic('heart')}</span><span><b>Ich habe Diabetes</b><span class="mut">Einmal einstellen, dann passt sich die ganze App an</span></span></button>`;
  const folge = seitenFolge(u);
  sheet(
    'Mein Plan',
    html`${diabetes}<div class="two hub">${BEREICHE.filter(([v]) => v !== 'dia' || DIABETES_SICHTBAR).map(([v, i, n]) =>
      btn('go', html`${ic(i)}${n}`, { art: 's', wert: v }),
    )}</div>${planHtml(u, { inEinrichtung: false, ohneKopf: true })}<div style="margin-top:16px"><h2 style="margin-bottom:4px">Angaben ändern</h2>${AENDERN.filter(([k]) => k !== 'wunsch' || folge.includes('wunsch')).map(
      ([k, n]) => html`<button class="item" style="min-height:52px" data-a="edit" data-v="${k}"><b class="g">${n}</b>${ic('right')}</button>`,
    )}</div><details class="know" style="margin-top:14px"><summary><span class="g">Farben der App</span></summary><div class="chips" style="padding-bottom:16px">${FARBWELTEN.map(
      ([k, n, c]) => html`<button class="chip" data-a="theme" data-v="${k}" aria-pressed="${String(farben === k)}"><i class="dot" style="background:${c}"></i>${n}</button>`,
    )}</div></details><details class="know" id="daten"><summary><span class="g">Meine Daten und Sicherung</span></summary><p><b>Deine Einträge bleiben automatisch auf diesem Gerät.</b> Dafür musst du nichts tun.</p><p class="mut" style="margin-bottom:8px">Eine Sicherung ist eine Kopie als Datei. Du brauchst sie, wenn du das Gerät wechselst, es verlierst oder die Browserdaten löschst. Bewahre sie darum woanders auf, zum Beispiel auf dem Computer.</p><div style="display:grid;gap:10px">${btn('sicherung', 'Sicherung speichern', { art: 's' })}${btn('sicherungLaden', 'Sicherung laden', { art: 's' })}${btn('loeschenFragen', 'Alles löschen', { art: 's' })}</div><button class="link" style="margin-top:8px" data-a="datenschutz">Datenschutz</button>${!istInstalliert() && startbildschirm}<p></p></details>`,
  );
}

export const meinPlan: Modul = {
  aktionen: {
    plan: oeffne,
    go({ v = 'heute' }) {
      close();
      ansicht.day = 0;
      ideen.more = 0;
      ideen.flt = '';
      // Der Wochenplan beginnt dann wieder bei heute
      ideen.wd = 0;
      ideen.slotVonPlus = null;
      go(v);
    },
    theme({ v }) {
      aendere((z) => (z.farben = v as Farbwelt));
      wendeFarbenAn();
      fenster()
        .querySelectorAll<HTMLElement>('[data-a=theme]')
        .forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === v)));
    },
  },
};
