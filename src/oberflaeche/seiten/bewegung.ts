// Bewegung: Wochenplan, Kraftübungen, was heute gemacht wurde
import { DIABETES_SICHTBAR } from '../../app';
import { SPORT } from '../../inhalte/sport';
import { UEBUNG } from '../../inhalte/uebungen';
import { bewegungswahl, level, moveGoal, sportart, STUFEN, wochenStand, type Bewegungsplan } from '../../kern/bewegung';
import { neueId } from '../../kern/kennung';
import { de } from '../../kern/zahlen';
import type { Bewegungswahl, Sporteintrag } from '../../typen';
import { aendere, stand, type Zustand } from '../../zustand';
import { chip, head, ic, nav } from '../bausteine';
import { figur } from '../figur';
import { uebungsliste } from '../fenster/uebungen';
import { html, type Html, type Wert } from '../html';
import { sportZeilen } from '../karten';
import { element, neuZeichnen, toast, type Modul } from '../steuerung';
import { frei, plan, schluessel } from '../tagwahl';

const TAGE = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];
const GERN = ['Spazierengehen', 'Radfahren', 'Schwimmen', 'Joggen', 'Tanzen', 'Krafttraining', 'Fußball', 'Kampfsport', 'Yoga', 'Gartenarbeit'];
const NEBENBEI = [
  'Beim Telefonieren umhergehen',
  'Treppe statt Aufzug, erst mal ein Stockwerk',
  'Eine Haltestelle früher aussteigen',
  'Nach dem Essen 10 Minuten um den Block',
  'In der Werbepause fünfmal vom Sofa aufstehen',
];
const BEI_DIABETES = [
  'Beweg dich an mindestens 3 Tagen in der Woche',
  'Mach nicht mehr als 2 Tage hintereinander Pause',
  'Mach 2 bis 3 Mal in der Woche Kraftübungen, mit einem Tag Pause dazwischen',
  'Steh beim Sitzen alle 30 Minuten kurz auf',
];

const haken = (t: string): Html => html`<p class="tick1">${ic('check')}<span>${t}</span></p>`;

function hinweise(g: Bewegungsplan): Wert {
  const { u } = stand.daten;
  return [
    frei() && html`<p class="note" style="margin-bottom:14px">Frag bitte zuerst deine Ärztin oder deinen Arzt, welche Bewegung für dich gut ist.</p>`,
    !!u.dia && frei() && html`<p class="note" style="margin-bottom:14px"><b>Insulin oder bestimmte Diabetes-Tabletten?</b> Bewegung kann Unterzucker auslösen, auch noch Stunden später. Miss vorher und nachher und hab Traubenzucker dabei.</p>`,
    DIABETES_SICHTBAR &&
      (u.dia === 't1' || u.dia === 't2') &&
      !u.care.length &&
      html`<div class="note" style="margin-bottom:14px"><b>Bewegung bei Diabetes</b>${BEI_DIABETES.map(haken)}${g.days < 3 && html`<p style="margin-top:6px">Dein Plan hat zurzeit nur 2 Tage. Unten bei „Plan anpassen“ kannst du mehr einstellen.</p>`}<p class="mut" style="margin-top:6px">Grundlage: Deutsche Diabetes Gesellschaft (2025)</p></div>`,
  ];
}

function wochenplan(g: Bewegungsplan): Html {
  const heute = (new Date().getDay() + 6) % 7;
  const tage = g.plan.map((x, i) => {
    const jetzt = i === heute ? 'now' : '';
    if (x?.k) {
      const [kraft, rest] = x.t.split(', ');
      return html`<button class="day kr ${jetzt}" data-a="zueb"><b>${TAGE[i]!}</b><span aria-hidden="true">${x.e}</span><span class="g">${kraft!}${rest && html`<br>${rest}`}<br><span class="lnk">Übungen ansehen</span></span></button>`;
    }
    return html`<div class="day ${jetzt}"><b>${TAGE[i]!}</b>${x ? html`<span aria-hidden="true">${x.e}</span><span class="g ${x.x ? 'mut' : ''}">${x.t}</span>` : html`<span></span><span class="g mut">Pause</span>`}</div>`;
  });
  const reicht =
    g.min >= g.want
      ? g.want === 300
        ? 'Für die Gesundheit reichen 150 Minuten. Bis zu 300 helfen beim Abnehmen und Halten.'
        : 'Damit schaffst du die 150 Minuten, die die Weltgesundheitsorganisation (WHO) mindestens empfiehlt.'
      : 'Die Weltgesundheitsorganisation (WHO) empfiehlt mindestens 150 Minuten. Fang ruhig kleiner an, jede Minute zählt.';
  return html`<div class="tile"><h2>Dein Wochenplan</h2><p style="margin:6px 0 10px"><b>${g.min} Minuten Ausdauer</b> und an ${g.str} Tagen Kraft</p>${tage}<p class="mut" style="margin-top:10px">${reicht}${g.ruhig.length > 0 && ` ${g.ruhig.join(' und ')} ist gut für Beweglichkeit und kommt als Zugabe dazu.`}${g.old && ' Ab 65 sind 3 Tage mit Kraft und Gleichgewicht gut, das schützt vor Stürzen.'}</p></div>`;
}

function geschafft(g: Bewegungsplan): Html {
  const { minuten, krafttage } = wochenStand(stand.daten.act, new Date());
  const spalte = (wert: number, soll: number, einheit: string, name: string): Html =>
    html`<div><p class="num">${wert} <span class="sm">von ${soll} ${einheit}</span></p><div class="bar" style="color:var(--vt)"><i style="width:${Math.min(100, (wert / (soll || 1)) * 100)}%;background:var(--vt)"></i></div><p class="mut">${name}</p></div>`;
  return html`<div class="tile" style="margin-top:14px"><h2>Schon geschafft</h2><p class="mut">In den letzten 7 Tagen</p><div class="two" style="margin-top:10px">${spalte(minuten, g.min, 'Min.', 'Ausdauer')}${spalte(krafttage, g.str, 'Tagen', 'Kraft')}</div><button class="item" style="margin-top:8px" data-a="steps">${ic('foot')}<b class="g">Schritte heute</b><span>${de(stand.daten.steps[schluessel(0)] ?? 0)}</span>${ic('right')}</button></div>`;
}

function anpassen(g: Bewegungsplan): Html {
  const stufe = level(stand.daten.u, stand.daten.lvl);
  // Bleibt beim Neuzeichnen offen
  const offen = document.querySelector<HTMLDetailsElement>('#fa')?.open;
  const regler = (id: 'mlo' | 'mhi', name: string, max: number, wert: number): Html =>
    html`<label style="margin-top:${id === 'mlo' ? 14 : 6}px"><span class="row sp">${name} <b id="o${id}" style="color:var(--vt)">${wert} Minuten</b></span><input type="range" id="${id}" min="10" max="${max}" step="5" value="${wert}"></label>`;
  return html`<details class="know goal" id="fa" style="margin-top:12px" ${offen && html`open`}><summary>${ic('pen')}<span class="g">Plan anpassen<br><span class="mut" style="font-weight:400">Zurzeit ${g.lo} bis ${g.hi} Minuten an ${g.days} Tagen</span></span></summary><p style="font-weight:600;padding-bottom:8px">Wie viel bewegst du dich zurzeit?</p><div class="seg">${['Kaum', 'Etwas', 'Regelmäßig'].map((n, i) => html`<button data-a="lvl" data-v="${i}" aria-pressed="${String(stufe === i)}">${n}</button>`)}</div><div style="padding:18px 0 16px"><h3>Was schaffst du an einem Tag?</h3>${regler('mlo', 'Mindestens', 60, g.lo)}${regler('mhi', 'Höchstens', 120, g.hi)}<p style="font-weight:600;margin:12px 0 8px">An wie vielen Tagen in der Woche?</p><div class="seg">${[2, 3, 4, 5, 6, 7].map((n) => html`<button data-a="mdays" data-v="${n}" aria-pressed="${String(g.days === n)}">${n}</button>`)}</div><p style="font-weight:600;margin:16px 0 8px">Was machst du gern?</p><div class="chips">${GERN.map((n) => chip('mlike', n, `${sportart(n)[1]} ${n}`, g.like.includes(n)))}</div></div></details>`;
}

function zeichne(): Html {
  const { u, mv, lvl, act } = stand.daten;
  const g = moveGoal(u, plan().ziel, mv, lvl);
  const uebungen = uebungsliste().map((id) => {
    const x = UEBUNG[id]!;
    return html`<button class="item" data-a="ex" data-v="${id}"><span class="th" style="width:76px;height:76px">${figur(x.b, 72)}</span><span class="g"><b>${x.n}</b><br><span class="mut">${x.w}</span></span>${ic('right')}</button>`;
  });
  return html`${head('Bewegung')}<section class="sec" style="padding-top:14px">${hinweise(g)}${wochenplan(g)}</section><section class="sec" id="ueb"><h2>Deine Kraftübungen für zu Hause</h2><p style="margin-top:4px">Das sind die 10 Minuten Kraft aus deinem Wochenplan.</p><p class="mut">5 Übungen, zweimal hintereinander. Jede dauert 40 Sekunden, dann sind 20 Sekunden Pause. Du brauchst nur Stuhl, Wand und zwei Wasserflaschen. Tippe eine Übung an, dann siehst du, wie sie geht.</p><div style="margin:14px 0 6px"><button class="btn" data-a="fitgo">${ic('play')}Starten</button></div>${uebungen}</section><section class="sec"><div class="row sp"><h2>Heute gemacht</h2></div>${act[schluessel()]?.length ? sportZeilen() : html`<p class="mut" style="padding:8px 0">Noch nichts eingetragen</p>`}<div class="two" style="margin-top:8px"><button class="btn" data-a="sport" style="padding:0 8px">${ic('plus')}Sport eintragen</button><button class="btn s" data-a="walk" data-v="10" style="padding:0 8px">+ 10 Min. gegangen</button></div></section><section class="sec">${geschafft(g)}${anpassen(g)}</section><section class="sec"><details class="know"><summary><span class="big" aria-hidden="true">🪜</span>Ganz nebenbei mehr bewegen</summary>${NEBENBEI.map(haken)}</details><details class="know"><summary><span class="big" aria-hidden="true">⏱️</span>Was zählt als Minute?</summary><p>Mittlere Anstrengung heißt: Du kannst noch reden, aber nicht mehr singen. Zügig gehen zählt dazu.</p><p>Anstrengender Sport wie Joggen oder Fußball zählt doppelt. 20 Minuten sind dann 40.</p><p>Kraftübungen zählen extra, als Krafttag.</p></details></section><p class="note" style="margin:22px 18px 0">Bei Schmerzen, Schwindel oder Atemnot sofort aufhören.</p>${nav('')}`;
}

/** Die eigene Wahl; ohne Wahl gelten die Vorgaben der Stufe */
const wahl = (z: Zustand): Bewegungswahl => bewegungswahl(z.mv, level(z.u, z.lvl));

function aendereWahl(f: (w: Bewegungswahl) => Partial<Bewegungswahl>): void {
  aendere((z) => (z.mv = { ...wahl(z), ...f(wahl(z)) }));
  neuZeichnen();
}

function geheSpazieren(min: number): void {
  const tag = schluessel(0);
  const met = 3.8;
  const neu: Sporteintrag = { id: neueId(), n: 'Spazierengehen', e: '🚶', min, met, kc: ((met - 1) * stand.daten.u.kg! * min) / 60, str: 0 };
  if ((stand.daten.act[tag] ?? []).reduce((a, e) => a + e.min, 0) + min > 1440)
    return toast('Zusammen wären das mehr als 24 Stunden. Bitte prüfe die Minuten.');
  aendere((z) => (z.act[tag] ??= []).push(neu));
  neuZeichnen();
  toast(`${min} Minuten eingetragen`, () => aendere((z) => (z.act[tag] = (z.act[tag] ?? []).filter((e) => e.id !== neu.id))));
}

export const bewegungsSeite: Modul = {
  seiten: { fit: { titel: 'Bewegung', zeichne } },
  aktionen: {
    zueb: () => element('#ueb').scrollIntoView({ behavior: 'smooth' }),
    walk: ({ v }) => geheSpazieren(Number(v)),
    lvl({ v }) {
      const stufe = Number(v);
      const [lo, hi, days] = STUFEN[stufe]!;
      aendere((z) => {
        z.lvl = stufe;
        if (z.mv) z.mv = { ...z.mv, lo, hi, days };
      });
      neuZeichnen();
    },
    mdays: ({ v }) => aendereWahl(() => ({ days: Number(v) })),
    mlike: ({ v = '' }) =>
      aendereWahl((w) => ({ like: w.like.includes(v) ? w.like.filter((x) => x !== v) : SPORT.map((s) => s[0]).includes(v) ? [...w.like, v] : w.like })),
  },
  eingabe(feld) {
    if (feld.id === 'mlo' || feld.id === 'mhi') element('#o' + feld.id).textContent = `${feld.value} Minuten`;
  },
  aenderung(feld) {
    const v = Number(feld.value);
    if (feld.id === 'mlo') aendereWahl((w) => ({ lo: v, hi: Math.max(v, w.hi) }));
    if (feld.id === 'mhi') aendereWahl((w) => ({ hi: v, lo: Math.min(v, w.lo) }));
  },
};
