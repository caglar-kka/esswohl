// Einrichtung und „Angaben ändern“
import { DIABETES_SICHTBAR } from '../../app';
import { wocheAnpassen, planung } from '../../kern/anpassen';
import { bounds, goalOf, wunschgewicht } from '../../kern/bedarf';
import { iso } from '../../kern/datum';
import { makeWeek } from '../../kern/woche';
import { clamp, num, r0 } from '../../kern/zahlen';
import type { Nutzer } from '../../typen';
import { aendere, leererNutzer, stand, type Zustand } from '../../zustand';
import { btn, ic } from '../bausteine';
import { html, type Html } from '../html';
import {
  ansicht, close, element, fenster, go, heim, kontext, neuZeichnen, toast, zeichne, type Modul,
} from '../steuerung';
import { FRAGEN, paceHtml, treffer } from './fragen';

/** Stand der Einrichtung. Beim Ändern (one) wird an einem Entwurf gearbeitet, erst „Speichern“ übernimmt ihn. */
const schritt: { on: number; one: string; entwurf: Nutzer | null } = { on: 0, one: '', entwurf: null };

const nutzer = (): Nutzer => schritt.entwurf ?? stand.daten.u;

function setze(f: (u: Nutzer) => void): void {
  if (schritt.entwurf) f(schritt.entwurf);
  else aendere((z) => f(z.u));
}

/** Die Seiten, die bei diesen Angaben gefragt werden */
export function seitenFolge(u: Nutzer): string[] {
  const wunsch = u.goal && u.goal !== 'halt' && u.kg && u.pal !== null && goalOf(u)[0] !== 'halt';
  return ['ziel', 'du', 'alltag', ...(wunsch ? ['wunsch'] : []), 'mag', 'nicht', 'plan'];
}

const GRENZEN = {
  age: [18, 85, 'Bitte ein Alter von 18 bis 85 eingeben.'],
  cm: [130, 220, 'Bitte eine Größe von 130 bis 220 cm eingeben.'],
  kg: [35, 300, 'Bitte ein Gewicht von 35 bis 300 kg eingeben.'],
} as const;

/** Zahlenfelder übernehmen. pruefen: erste Fehlermeldung zurückgeben. */
function uebernimmFelder(pruefen = false): string {
  let meldung = '';
  const werte: Partial<Record<keyof typeof GRENZEN, number | null>> = {};
  for (const k of Object.keys(GRENZEN) as (keyof typeof GRENZEN)[]) {
    const feld = document.querySelector<HTMLInputElement>('#in-' + k);
    if (!feld) continue;
    let v = num(feld.value);
    if (k === 'cm' && v > 1 && v < 2.5) v = r0(v * 100); // 1,65 meint 165
    werte[k] = Number.isNaN(v) ? null : v;
    const [min, max, text] = GRENZEN[k];
    if (pruefen && !(v >= min && v <= max)) meldung ||= text;
  }
  if (Object.keys(werte).length) setze((u) => Object.assign(u, werte));
  return meldung;
}

function zeichneSeite(): Html {
  const { one } = schritt;
  const folge = seitenFolge(nutzer());
  const i = Math.min(schritt.on, folge.length - 1);
  const name = one || folge[i]!;
  if (name === 'wunsch') {
    const ziel = wunschgewicht(nutzer());
    if (ziel !== nutzer().target) setze((u) => (u.target = ziel));
  }
  const inhalt = FRAGEN[name]!(nutzer());
  const fehler = html`<p id="err" role="alert" style="font-weight:600;margin-bottom:12px"></p>`;
  if (one) {
    return html`<div class="pad" style="padding-top:14px"><div class="row"><button class="ib" data-a="back" aria-label="Abbrechen">${ic('x')}</button><b>Angaben ändern</b></div><div style="padding:18px 0 24px">${inhalt}</div>${fehler}${btn('fwd', 'Speichern')}<div style="margin-top:10px">${btn('back', 'Abbrechen', { art: 's' })}</div></div>`;
  }
  return html`<div class="pad" style="padding-top:14px"><div class="row"><button class="ib" data-a="back" aria-label="Zurück">${ic('left')}</button><div class="prog"><i style="width:${((i + 1) / folge.length) * 100}%"></i></div></div><div style="padding:18px 0 24px">${inhalt}</div>${fehler}${btn('fwd', name === 'plan' ? 'Zu meinem Tag' : 'Weiter')}</div>`;
}

function verwerfen(): void {
  schritt.one = '';
  schritt.entwurf = null;
}

function back(): void {
  if (schritt.one) {
    verwerfen();
    heim();
  } else if (schritt.on) {
    schritt.on--;
    zeichne();
  } else go('wel');
}

/** Gewicht in den Verlauf und Startpunkt des Ziels merken */
function wiegen(z: Zustand): void {
  const d = iso(new Date());
  const u = z.u;
  if (z.w.at(-1)?.kg !== u.kg) z.w = [...z.w.filter((x) => x.d !== d), { d, kg: u.kg! }];
  if (!z.st || z.st.goal !== u.goal || z.st.z !== u.target || z.st.d === d)
    z.st = { kg: u.kg!, goal: u.goal, z: u.target, d };
}

function pruefe(seite: string, u: Nutzer): string {
  if (seite === 'ziel' && !u.goal) return 'Bitte wähle ein Ziel.';
  const diabetesSeite = seite === 'ziel' || seite === 'diab';
  if (diabetesSeite && u.dia === 'offen') return 'Bitte wähle aus, welchen Diabetes du hast. „Weiß ich nicht“ geht auch.';
  if (diabetesSeite && u.dia === 't2' && !u.med) return 'Bitte beantworte noch die Frage zu Insulin und Tabletten.';
  if (seite === 'alltag' && u.pal === null) return 'Bitte wähle aus, was am besten passt.';
  if (seite === 'du') return uebernimmFelder(true) || (nutzer().sex ? '' : 'Bitte wähle oben etwas aus. „Keine Angabe“ geht auch.');
  return '';
}

function speichereAenderung(seite: string): void {
  const u = nutzer();
  // Nach Ziel oder Körper muss das Wunschgewicht noch passen. Ein gültiges bleibt, auch kurz vor dem Ziel
  if (seitenFolge(u).includes('wunsch') && seite !== 'wunsch') {
    const [min] = bounds(u);
    if (!u.target || ((seite === 'ziel' || seite === 'diab' || seite === 'du') && u.target < min)) {
      schritt.one = 'wunsch';
      return go('on', true);
    }
  }
  const neuDia = seite === 'diab' && stand.daten.u.dia !== u.dia;
  let geaendert = 0;
  aendere((z) => {
    z.u = u;
    wiegen(z);
    // Mit neuen Angaben gilt sofort die neue Rechnung. Geschmack und Ausschlüsse ändern das Ziel nicht
    if (seite !== 'mag' && seite !== 'nicht') delete z.week?.fest;
    geaendert = wocheAnpassen(z, kontext(z.u), new Date());
  });
  verwerfen();
  heim();
  if (neuDia)
    return toast(u.dia ? 'Gespeichert. Die ganze App ist jetzt auf Diabetes eingestellt.' : 'Gespeichert. Diabetes ist ausgeschaltet.');
  toast(
    geaendert === -1
      ? 'Gespeichert. Deine Woche wurde neu geplant.'
      : geaendert
        ? `Gespeichert. ${geaendert} ${geaendert === 1 ? 'Gericht wurde' : 'Gerichte wurden'} in deiner Woche getauscht oder ergänzt.`
        : 'Gespeichert. Deine Woche bleibt, wie sie ist.',
  );
}

function fwd(): void {
  const seite = schritt.one || seitenFolge(nutzer())[schritt.on]!;
  if (seite === 'ziel' && nutzer().care.includes('e')) return go('hilfe');
  const meldung = pruefe(seite, nutzer());
  if (meldung) {
    element('#err').textContent = meldung;
    return;
  }
  if (schritt.one) return speichereAenderung(seite);
  if (seite === 'plan') {
    aendere((z) => {
      wiegen(z);
      z.week = makeWeek(kontext(z.u), planung(z, new Date()));
      z.eingerichtet = true;
    });
    return go('heute');
  }
  schritt.on++;
  go('on');
}

export const einrichtung: Modul = {
  seiten: {
    on: { titel: 'Deine Angaben', zeichne: zeichneSeite, zurueckTaste: back },
  },
  aktionen: {
    start() {
      verwerfen();
      schritt.on = 0;
      // Erste Einrichtung neu beginnen, wenn sie noch nie fertig war und nichts eingegeben ist
      if (!stand.daten.eingerichtet && !stand.daten.u.goal) aendere((z) => (z.u = leererNutzer()));
      go('on');
    },
    hzur() {
      if (schritt.one) back();
      else {
        schritt.on = 0;
        go('on', true);
      }
    },
    back,
    fwd,
    edit({ v = '' }) {
      ansicht.von = { s: [ansicht.view, ansicht.tab, ansicht.mixStep], plan: fenster().open };
      close();
      const entwurf = structuredClone(stand.daten.u);
      if (v === 'diab' && !entwurf.dia) entwurf.dia = 'offen';
      schritt.entwurf = entwurf;
      schritt.one = v;
      go('on');
    },
    set({ v = '', k = '' }) {
      uebernimmFelder();
      setze((u) => {
        Object.assign(u, { [k]: k === 'pal' ? Number(v) : v });
        if (k === 'goal') u.target = u.rate = null;
      });
      neuZeichnen();
    },
    tog({ v = '', k = '' }) {
      setze((u) => {
        const l = u[k as 'eat' | 'taste' | 'no'];
        const i = l.indexOf(v);
        if (i < 0) l.push(v);
        else l.splice(i, 1);
      });
      neuZeichnen();
    },
    pork() {
      setze((u) => (u.pork = !u.pork));
      neuZeichnen();
    },
    pick({ v = '', k = '' }) {
      const liste = k as 'like' | 'hide';
      const andere = liste === 'like' ? 'hide' : 'like';
      setze((u) => {
        u[andere] = u[andere].filter((x) => x !== v);
        if (!u[liste].includes(v)) u[liste].push(v);
      });
      neuZeichnen();
    },
    unpick({ v = '', k = '' }) {
      const liste = k as 'like' | 'hide';
      setze((u) => (u[liste] = u[liste].filter((x) => x !== v)));
      neuZeichnen();
    },
    tgt({ v }) {
      setze((u) => {
        const [a, b] = bounds(u);
        u.target = clamp(r0(u.target! + Number(v)), a, b);
      });
      neuZeichnen();
    },
  },
  suchen: {
    like: (q) => treffer(nutzer(), 'like', q),
    hide: (q) => treffer(nutzer(), 'hide', q),
  },
  eingabe(feld) {
    if (ansicht.view !== 'on') return;
    if (feld.id === 'wk') {
      setze((u) => (u.rate = Number(feld.value)));
      element('#pc').innerHTML = paceHtml(nutzer()).wert;
    } else if (feld.id.startsWith('in-')) uebernimmFelder();
  },
  aenderung(feld) {
    if (ansicht.view !== 'on') return;
    if (feld.id === 'dia') {
      uebernimmFelder();
      // Ohne Diabetes-Einstellung zählt nur der Haken: dann rechnet die App keine Ziele
      setze((u) => {
        u.dia = feld.checked ? (DIABETES_SICHTBAR ? 'offen' : 'x') : '';
        u.med = '';
      });
      neuZeichnen();
    }
    const care = feld.dataset.care;
    if (care) setze((u) => (u.care = feld.checked ? [...u.care, care] : u.care.filter((x) => x !== care)));
  },
};
