// Eine Übung ansehen und alle fünf mit Uhr durchmachen
import { UEBUNG } from '../../inhalte/uebungen';
import { level, program } from '../../kern/bewegung';
import { neueId } from '../../kern/kennung';
import { neueUhr, RUNDE, tick, ueberspringe, type Uhr } from '../../kern/uebungsuhr';
import type { Sporteintrag } from '../../typen';
import { aendere, stand } from '../../zustand';
import { btn, ic } from '../bausteine';
import { figur } from '../figur';
import { html } from '../html';
import { close, fenster, neuZeichnen, sheet, toast, type Modul } from '../steuerung';
import { plan, schluessel } from '../tagwahl';

export const uebungsliste = (): string[] => program(stand.daten.u, plan().ziel, stand.daten.lvl);

let lauf: { uhr: Uhr; liste: string[]; halt: boolean; takt: ReturnType<typeof setInterval> } | null = null;
let geschafft = 0;
/** Zeitpunkt der zuletzt gezählten Sekunde: Takte allein laufen ungenau */
let gezaehlt = 0;
let wachhalten: WakeLockSentinel | null = null;

/** Der Bildschirm soll während der Übungen nicht ausgehen; ohne Erlaubnis läuft alles wie sonst */
async function haltWach(an: boolean): Promise<void> {
  try {
    await wachhalten?.release();
    wachhalten = null;
    if (an && !document.hidden) wachhalten = (await navigator.wakeLock?.request('screen')) ?? null;
  } catch {
    wachhalten = null;
  }
}

/** Wer die App verlässt, übt nicht weiter: anhalten statt im Hintergrund zählen */
function beimVerlassen(): void {
  if (!lauf || !document.hidden || lauf.halt) return;
  lauf.halt = true;
  zeige();
}

function uebung(id: string): void {
  const x = UEBUNG[id]!;
  sheet(
    x.n,
    html`<div class="two" style="justify-items:center">${figur(x.a, 140)}${figur(x.b, 140)}</div><p style="margin:16px 0 10px">${x.t}</p><p class="note"><b>Leichter:</b> ${x.e}</p><p style="margin:14px 0">40 Sekunden lang, dann 20 Sekunden Pause.</p><button class="btn" data-a="fitgo">${ic('play')}Alle 5 Übungen starten</button>`,
  );
}

function zeige(): void {
  const { uhr, liste, halt } = lauf!;
  const x = UEBUNG[liste[(uhr.pause ? uhr.i + 1 : uhr.i) % liste.length]!]!;
  sheet(
    uhr.pause ? 'Kurze Pause' : x.n,
    html`<div style="text-align:center">${figur(uhr.pause || uhr.s % 4 < 2 ? x.a : x.b, 190)}<p class="num" style="font-size:72px;color:var(--vt)" role="timer">${uhr.s}</p><p>${uhr.pause ? html`Gleich: <b>${x.n}</b>` : x.t}</p><p class="mut" style="margin:10px 0 16px">Übung ${uhr.i + 1} von ${RUNDE}</p></div><div class="two"><button class="btn s" data-a="fitpause">${ic(halt ? 'play' : 'pause')}${halt ? 'Weiter' : 'Pause'}</button>${btn('fitskip', 'Überspringen', { art: 's' })}</div>`,
    true,
  );
}

function beende(): number {
  if (!lauf) return 0;
  clearInterval(lauf.takt);
  document.removeEventListener('visibilitychange', beimVerlassen);
  void haltWach(false);
  const n = lauf.uhr.n;
  lauf = null;
  return n;
}

/** Eingetragen wird nur, was wirklich geübt wurde: je Übung eine Minute */
function ergebnis(n: number, ganz: boolean): void {
  geschafft = n;
  sheet(
    ganz && n > 7 ? 'Geschafft!' : n ? 'Gut gemacht!' : 'Beendet',
    n
      ? html`<p style="margin-bottom:16px">Du hast ${n} von ${RUNDE} Übungen geschafft. ${n === 1 ? 'Das ist etwa 1 Minute.' : `Das sind etwa ${n} Minuten.`} Trink am besten gleich ein Glas Wasser.</p><div style="display:grid;gap:10px">${btn('fitsave', 'Eintragen')}${btn('close', 'Nicht eintragen', { art: 's' })}</div>`
      : html`<p style="margin-bottom:16px">Es wurde nichts eingetragen.</p>${btn('close', 'Schließen')}`,
  );
}

function weiter(schritt: { uhr: Uhr | null; fertig: number }): void {
  if (schritt.uhr) {
    lauf!.uhr = schritt.uhr;
    return zeige();
  }
  beende();
  ergebnis(schritt.fertig, true);
}

function starte(): void {
  if (lauf) return;
  gezaehlt = Date.now();
  const takt = setInterval(() => {
    if (lauf?.halt) gezaehlt = Date.now();
    while (lauf && !lauf.halt && Date.now() - gezaehlt >= 1000) {
      gezaehlt += 1000;
      weiter(tick(lauf.uhr));
    }
  }, 200);
  lauf = { uhr: neueUhr(), liste: uebungsliste(), halt: false, takt };
  document.addEventListener('visibilitychange', beimVerlassen);
  void haltWach(true);
  zeige();
  // Wird das Fenster mittendrin geschlossen, bleibt das Geschaffte nicht liegen
  const geschlossen = (): void => {
    const n = beende();
    if (n) setTimeout(() => ergebnis(n, false));
  };
  fenster().addEventListener('close', geschlossen, { once: true });
}

function speichere(): void {
  const n = geschafft;
  if (!n) return;
  geschafft = 0;
  const tag = schluessel(0);
  const stufe = level(stand.daten.u, stand.daten.lvl);
  const met = [3.5, 5, 5.5][stufe]!;
  const neu: Sporteintrag = {
    id: neueId(),
    n: 'Übungen zu Hause',
    e: '💪',
    min: n,
    met,
    kc: ((met - 1) * stand.daten.u.kg! * n) / 60,
    str: n > 4 ? 1 : 0,
  };
  aendere((z) => (z.act[tag] ??= []).push(neu));
  close();
  neuZeichnen();
  toast(`${n === 1 ? '1 Minute' : `${n} Minuten`} eingetragen`, () =>
    aendere((z) => (z.act[tag] = (z.act[tag] ?? []).filter((e) => e.id !== neu.id))),
  );
}

export const uebungen: Modul = {
  aktionen: {
    ex: ({ v = '' }) => uebung(v),
    fitgo: starte,
    fitpause() {
      if (!lauf) return;
      lauf.halt = !lauf.halt;
      gezaehlt = Date.now();
      void haltWach(!lauf.halt);
      zeige();
    },
    fitskip() {
      if (lauf) weiter(ueberspringe(lauf.uhr));
    },
    fitsave: speichere,
  },
};
