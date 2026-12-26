// Startseite „Dein Tag“
import { zielGewicht } from '../../kern/bedarf';
import { DIABETES_SICHTBAR } from '../../app';
import { SLOTS, slotAnteil, slotName } from '../../inhalte/daten';
import { UEBUNG } from '../../inhalte/uebungen';
import { SPR, TIPS, UZ } from '../../inhalte/wissen';
import { ok } from '../../kern/ausschluss';
import { moveGoal, wochenStand } from '../../kern/bewegung';
import { eintraege, hatEintraege, tageMitEintraegen } from '../../kern/tagebuch';
import { options } from '../../kern/vorschlaege';
import { trend } from '../../kern/verlauf';
import { wochenTag } from '../../kern/woche';
import { de, k5, r0 } from '../../kern/zahlen';
import type { Slot, Vorschlag } from '../../typen';
import { aendere, stand } from '../../zustand';
import { btn, favBtn, ic, nav, planBtn } from '../bausteine';
import { html, roh, type Html } from '../html';
import { zuIdeen } from '../ideenStand';
import { flacheKarte, sportZeilen, trinkKachel, unterzuckerKnopf } from '../karten';
import { figur } from '../figur';
import { ansicht, element, go, kontext, neuZeichnen, sheet, aktionen, type Modul } from '../steuerung';
import { budget, datum, frei, plan, schluessel, summe, tagesText, vorgeschlagenerSlot } from '../tagwahl';

const RINGFARBE = { p: '#ffb3cf', c: '#ffc247', f: '#8fdcf2' } as const;
const MAKROS = [
  ['p', 'Eiweiß', 4],
  ['c', 'Kohlenhydr.', 4],
  ['f', 'Fett', 9],
] as const;

function ring(): Html {
  const t = summe();
  const P = plan();
  const ziel = budget();
  const rest = ziel - t.k;
  const U = 2 * Math.PI * 64;
  const anteil = Math.min(1, t.k / ziel);
  const gesamt = MAKROS.reduce((a, [m, , x]) => a + t[m] * x, 0) || 1;
  let ab = 0;
  const boegen = MAKROS.map(([m, , x]) => {
    const l = (U * anteil * t[m] * x) / gesamt;
    const bogen =
      l > 4 &&
      html`<circle cx="75" cy="75" r="64" fill="none" stroke="${RINGFARBE[m]}" stroke-width="13" stroke-dasharray="${l - 3} ${U}" stroke-dashoffset="${-ab}"/>`;
    ab += l;
    return bogen;
  });
  const extra = ziel - P.kcal;
  // Ein paar kcal darüber sind Rundung, kein „zu viel“
  const erreicht = rest <= 0 && rest >= -50;
  const satz = erreicht
    ? 'Ziel erreicht'
    : !t.k
    ? 'Trag dein erstes Essen ein. Dann füllt sich der Ring mit diesen drei Farben.'
    : rest >= 0
      ? `${de(k5(t.k))} von ${de(ziel)} kcal gegessen${extra ? `. Im Tagesziel stecken ${de(extra)} kcal extra durch Bewegung` : ''}. Die Farben zeigen, woraus sie bestehen.`
      : 'Etwas mehr als geplant. Kein Problem, morgen geht es normal weiter.';
  return html`<div class="dash"><div class="ring"><svg viewBox="0 0 150 150" aria-hidden="true"><circle cx="75" cy="75" r="64" fill="none" stroke="#ffffff2b" stroke-width="13"/>${boegen}</svg><div><span class="sm">${rest >= 0 || erreicht ? 'Noch' : 'Darüber'}</span><span class="num">${de(erreicht ? 0 : k5(Math.abs(rest)))}</span><span class="sm">kcal</span></div></div><div class="g">${MAKROS.map(
    ([m, name]) =>
      html`<div style="margin-bottom:13px"><div class="row sp sm"><span><i class="dot" style="background:${RINGFARBE[m]}"></i>${name}</span><span style="white-space:nowrap"><b>${r0(t[m])}</b> / ${r0(P[m])} g</span></div><div class="bar"><i style="width:${Math.min(100, (t[m] / P[m]) * 100)}%;background:${RINGFARBE[m]}"></i></div></div>`,
  )}</div></div><p class="sm" style="margin-top:4px">${satz}</p>`;
}

/** Ein Spruch passend zum Tag */
function spruch(): readonly [string, string] {
  const tag = schluessel();
  const { log, act, water } = stand.daten;
  const mahlzeiten = SLOTS.filter(([s]) => eintraege(log, tag, s).length).length;
  const sport = (act[tag] ?? []).length > 0;
  const liste = [
    ...(sport ? SPR.sport : []),
    ...(!frei() && (water[tag] ?? 0) >= plan().water ? SPR.wasser : []),
    ...(mahlzeiten > 2 ? SPR.viel : mahlzeiten ? [] : SPR.start),
    ...SPR.alle,
  ];
  return liste[(ansicht.sp + (sport || mahlzeiten > 2 ? 0 : new Date().getDate())) % liste.length]!;
}

function vorschlag(slot: Slot): Vorschlag | undefined {
  const k = kontext();
  const o = options(k, slot, k.P.kcal * slotAnteil(slot));
  const w = stand.daten.week;
  const geplant = w?.days[wochenTag(w, new Date())]?.[slot];
  if (!ansicht.pick && geplant && ok(k.F, k.u, geplant.z)) return geplant;
  return o[(ansicht.pick - (geplant ? 1 : 0) + 20) % Math.min(o.length || 1, 20)];
}

function mahlzeiten(): Html[] {
  const u = stand.daten.u;
  return SLOTS.map(([s, name, anteil]) => {
    const l = eintraege(stand.daten.log, schluessel(), s);
    const text = l.length
      ? html`${l.map((e) => e.n).join(', ')}${!!u.dia && html`<br>${r0(l.reduce((a, e) => a + e.c, 0))} g Kohlenhydrate`}`
      : frei()
        ? 'Noch leer'
        : `Noch leer, geplant etwa ${de(k5(plan().kcal * anteil))} kcal`;
    return html`<button class="item" data-a="add" data-s="${s}"><span class="step">${ic(l.length ? 'check' : s === 'sn' ? 'cup' : 'plate')}</span><span class="g"><b>${name}</b><br><span class="mut">${text}</span></span>${l.length > 0 && html`<b>${de(k5(l.reduce((a, e) => a + e.k, 0)))}</b>`}${ic('plus')}</button>`;
  });
}

function frageDesTages(): number {
  const tag = new Date().getDate();
  const diabetes = DIABETES_SICHTBAR && !!stand.daten.u.dia && tag % 2 === 0;
  const liste = TIPS.filter((x) => (x[0] === 'Diabetes') === diabetes);
  return TIPS.indexOf(liste[tag % liste.length]!);
}

function bewegung(): Html {
  const { u, mv, lvl, act } = stand.daten;
  const g = moveGoal(u, plan().ziel, mv, lvl);
  const heute = g.plan[(new Date().getDay() + 6) % 7];
  const { minuten } = wochenStand(act, new Date());
  const text = heute ? (heute.x ? heute.t : `Vorschlag für heute: ${heute.t}`) : 'Heute ist Pause. Ein kurzer Spaziergang geht immer.';
  return html`<div class="tile"><button class="move" data-a="go" data-v="fit"><span class="g"><h2>Bewegung</h2><span class="mut">${text.replace(/([^.!?])$/, '$1.')}${DIABETES_SICHTBAR && !!u.dia && !frei() && ' Am besten gleich nach dem Essen, das hilft dem Blutzucker.'}</span><span class="mut" style="display:block;margin-top:6px">${minuten} von ${g.min} Minuten in den letzten 7 Tagen</span><span class="bar" style="display:block;color:var(--vt)"><i style="width:${Math.min(100, (minuten / (g.min || 1)) * 100)}%;background:var(--vt)"></i></span></span>${figur(UEBUNG.kniebeuge!.b, 76)}</button>${sportZeilen()}<div class="two" style="margin-top:10px">${btn('ueb', 'Übungen', { art: 's' })}<button class="btn s" data-a="sport" style="padding:0 8px">${ic('plus')}Sport eintragen</button></div></div>`;
}

function kurve(): Html {
  const w = stand.daten.w;
  const v = w.map((x) => x.kg);
  const lo = Math.min(...v);
  const hi = Math.max(...v);
  const X = (i: number) => 6 + (i * 128) / (w.length - 1);
  const Y = (k: number) => 8 + ((hi - k) / (hi - lo || 1)) * 34;
  return html`<svg width="140" height="50" viewBox="0 0 140 50" aria-hidden="true"><path d="M${w.map((x, i) => `${X(i)} ${Y(x.kg)}`).join('L')}" fill="none" stroke="var(--vt)" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/><circle cx="${X(w.length - 1)}" cy="${Y(v.at(-1)!)}" r="5" fill="var(--vt)"/></svg>`;
}

function fortschritt(): Html {
  const { u, w } = stand.daten;
  const letzte = trend(w).at(-1);
  const ziel = zielGewicht(u)!;
  const text = plan().pace
    ? `Ziel ${de(ziel, ziel % 1 ? 1 : 0)} kg`
    : w.length > 1
      ? 'Im Schnitt der letzten 2 Wochen'
      : 'Dein Gewicht';
  return html`<button class="tile" style="width:100%;margin-top:12px" data-a="go" data-v="weg"><span class="row sp"><h2>Dein Fortschritt</h2><span class="lnk" style="color:var(--vt);font-weight:600">Ansehen</span></span><span class="row" style="margin-top:8px"><span class="g"><span class="num" style="display:block">${de(letzte?.t ?? u.kg!, 1)} kg</span><span class="mut">${text}</span></span>${w.length > 1 ? kurve() : html`<span class="mut g">Ab dem zweiten Wiegen siehst du hier deine Kurve.</span>`}</span></button>`;
}

/** An die Sicherung erinnern */
function sicherungsHinweis(): Html | false {
  const { sicherung, log } = stand.daten;
  return (
    !sicherung.gemacht &&
    !sicherung.hinweisWeg &&
    tageMitEintraegen(log) >= 3 &&
    html`<section class="sec" style="padding-top:16px"><div class="note"><div class="row"><span class="g">Deine Daten liegen nur auf diesem Gerät. Speichere ab und zu eine Sicherung.</span><button class="ib" data-a="hinweisWeg" aria-label="Hinweis schließen">${ic('x')}</button></div><button class="link" data-a="zurSicherung">Zur Sicherung</button></div></section>`
  );
}

function zeichne(): Html {
  const { u, log } = stand.daten;
  const ohneZiel = frei();
  const slot = vorgeschlagenerSlot();
  const b = vorschlag(slot);
  const alles = SLOTS.every(([s]) => eintraege(log, schluessel(), s).length);
  const letzter = Object.keys(log).filter((t) => hatEintraege(log, t)).sort().at(-1);
  const pause = !!letzter && letzter < schluessel(-3);
  const s = spruch();
  const tip = frageDesTages();
  const kopf = ohneZiel
    ? html`<p style="margin-top:14px">Hier findest du Rezepte, Wissen und dein Tagebuch. Ziele rechnet die App für dich nicht aus. Was für dich gut ist, weiß deine Ärztin oder dein Arzt.</p>`
    : ring();
  return html`<div class="top"><div class="row sp"><div><p class="mut">${tagesText(datum(0), { weekday: 'long', day: 'numeric', month: 'long' })}</p><h1 style="font-size:24px">Dein Tag</h1></div><span class="row" style="gap:6px">${favBtn('background:#ffffff24;')}${planBtn('background:#ffffff24;')}</span></div>${kopf}${!pause && html`<button class="spruch hell" data-a="spruch" aria-label="Anderen Spruch zeigen"><span class="big" aria-hidden="true">${s[0]}</span><span class="g" aria-live="polite">${s[1]}</span>${ic('swap')}</button>`}</div>
  ${!!u.dia && ohneZiel && html`<section class="sec" style="padding-top:16px">${unterzuckerKnopf()}</section>`}${pause && html`<section class="sec" style="padding-top:18px"><p class="note"><b>Schön, dass du da bist!</b> Du musst nichts nachtragen. Mach einfach heute weiter.</p></section>`}${sicherungsHinweis()}
  <section class="sec" style="padding-top:18px">${alles ? html`<p class="note">Für heute ist alles eingetragen.</p>` : html`<h2 style="margin-bottom:10px">Das passt jetzt zu dir${DIABETES_SICHTBAR && !!u.dia && html`<br><span class="mut" style="font:400 15px Inter,sans-serif">Für Diabetes ausgewählt</span>`}</h2>${b ? flacheKarte(b, slotName(slot), slot) : html`<p class="note">${slotName(slot)}: Zu deinen Angaben gibt es nichts Passendes. Ändere Geschmack oder Ausschlüsse in „Mein Plan“.</p>`}`}</section>
  <section class="sec eng"><div class="row sp"><h2>Heute gegessen</h2><button class="link" data-a="go" data-v="tag">Tagebuch</button></div>${mahlzeiten()}<button class="opt" style="margin-top:14px" data-a="kochen"><span class="oi">${ic('plate')}</span><span><b>Was kann ich heute kochen?</b><span class="mut">Zutaten antippen, passende Rezepte sehen</span></span></button>${DIABETES_SICHTBAR && !!u.dia && html`<button class="opt" style="margin-top:12px" data-a="go" data-v="dia"><span class="oi">${ic('heart')}</span><span><b>Dein Diabetes-Bereich</b><span class="mut">Essen, Snacks, Getränke und Wissen</span></span></button>`}</section>
  <section class="sec">${trinkKachel()}</section>
  <section class="sec"><div class="lex"><button class="row" data-a="tip" data-v="${tip}"><span class="big" aria-hidden="true">${TIPS[tip]![1]}</span><span class="g"><span class="sm">Ess-Wissen: Frage des Tages</span><b>${TIPS[tip]![2]}</b><span class="lnk">Antwort lesen</span></span>${ic('right')}</button><button class="btn s" data-a="go" data-v="wissen">${ic('book')}Alle Themen und Nährwerte</button></div></section>
  <section class="sec">${bewegung()}${fortschritt()}</section>${nav('heute')}`;
}

export const heute: Modul = {
  seiten: { heute: { titel: 'Dein Tag', zeichne } },
  aktionen: {
    next() {
      ansicht.pick++;
      neuZeichnen();
    },
    spruch() {
      ansicht.sp++;
      neuZeichnen();
    },
    uz: () => sheet('Unterzucker: Das jetzt tun', UZ.split('\n').map((p) => html`<p style="margin-bottom:12px">${roh(p)}</p>`)),
    kochen: () => zuIdeen('mix', { mk: 'teller', slotVonPlus: null }),
    ueb() {
      go('fit');
      element('#ueb').scrollIntoView();
    },
    hinweisWeg() {
      aendere((z) => (z.sicherung.hinweisWeg = true));
      neuZeichnen();
    },
    zurSicherung(_, knopf) {
      aktionen.plan!({}, knopf);
      const teil = element<HTMLDetailsElement>('#daten');
      teil.open = true;
      teil.scrollIntoView();
    },
  },
};
