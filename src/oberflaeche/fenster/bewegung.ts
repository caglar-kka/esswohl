// Sport und Schritte eintragen
import { SPORT, type Sportart } from '../../inhalte/sport';
import { burn, mid } from '../../kern/bewegung';
import { neueId } from '../../kern/kennung';
import { rank } from '../../kern/suche';
import { de, k5, num, r0 } from '../../kern/zahlen';
import type { Sporteintrag } from '../../typen';
import { aendere, stand } from '../../zustand';
import { btn, finder, ic } from '../bausteine';
import { html, type Html } from '../html';
import { close, element, fenster, neuZeichnen, sheet, toast, type Modul } from '../steuerung';
import { fuer, schluessel } from '../tagwahl';

/** i = -1: eigene Aktivität */
let akt = { i: -1, l: 1, min: 30, n: '' };

const verbrauch = (met: number, min: number): number => burn(met, min, stand.daten.u.kg!);

function zeile(i: number): Html {
  const s = SPORT[i]!;
  return html`<button class="item" data-a="sp" data-v="${i}"><span class="th em" aria-hidden="true">${s[1]}</span><b class="g">${s[0]}</b><span class="mut">${k5(verbrauch(mid(s), 30))} kcal</span>${ic('right')}</button>`;
}

const GRUPPEN: readonly (readonly [string, string, (s: Sportart) => boolean])[] = [
  ['Ruhig', '🙂', (s) => mid(s) < 4.5],
  ['Mittel', '😅', (s) => mid(s) >= 4.5 && mid(s) < 7],
  ['Anstrengend', '🥵', (s) => mid(s) >= 7],
];

function sportFenster(): void {
  sheet(
    'Was hast du gemacht?',
    html`${finder('sport', 'Sportart suchen', 'zum Beispiel Schwimmen')}<p class="mut" style="margin:14px 0 4px">Oder nach Anstrengung. Die kcal gelten für dich bei 30 Minuten.</p>${GRUPPEN.map(([n, zeichen, passt]) => {
      const l = SPORT.map((_, i) => i)
        .filter((i) => passt(SPORT[i]!))
        .sort((a, b) => mid(SPORT[a]!) - mid(SPORT[b]!));
      const v = l.map((i) => k5(verbrauch(mid(SPORT[i]!), 30)));
      return html`<details class="know"><summary><span class="big" aria-hidden="true">${zeichen}</span><span class="g">${n}<br><span class="mut">etwa ${Math.min(...v)} bis ${Math.max(...v)} kcal</span></span></summary>${l.map(zeile)}</details>`;
    })}<button class="opt" data-a="ownact"><span class="oi">${ic('pen')}</span><span><b>Etwas anderes</b><span class="mut">Name, Dauer und Anstrengung selbst eintragen</span></span></button>`,
  );
}

function sucheSport(q: string): Html {
  if (q.trim().length < 2) return html``;
  const l = SPORT.map((s, i) => ({ i, r: rank([s[0], ...s[3]], q) }))
    .filter((a) => a.r < 9)
    .sort((a, b) => a.r - b.r)
    .slice(0, 5);
  return l.length
    ? html`${l.map((a) => zeile(a.i))}`
    : html`<button class="item" data-a="ownact"><span class="th em">✏️</span><b class="g">„${q.trim()}“ selbst eintragen</b>${ic('right')}</button>`;
}

const werte = (): readonly number[] => (akt.i < 0 ? [3, 5, 8] : SPORT[akt.i]![2]);

function aktivitaetFenster(): void {
  const eigen = akt.i < 0;
  const m = werte();
  const namen = eigen ? ['Leicht', 'Mittel', 'Anstrengend'] : m.length === 2 ? ['Locker', 'Kräftig'] : ['Locker', 'Normal', 'Kräftig'];
  sheet(
    eigen ? 'Eigene Aktivität' : SPORT[akt.i]![0],
    html`${eigen ? html`<label>Was war es?<input id="an" maxlength="40" value="${akt.n}" placeholder="zum Beispiel Umzug"></label>` : html`<div class="scene" aria-hidden="true"><span>${SPORT[akt.i]![1]}</span></div>`}<label style="margin-top:14px">Wie lange? (Minuten)<input id="am" inputmode="numeric" value="${akt.min}"></label><div class="chips" style="margin-top:10px">${[15, 30, 45, 60, 90].map((x) => html`<button class="chip" data-a="amin" data-v="${x}">${x}</button>`)}</div>${m.length > 1 && html`<p style="font-weight:600;margin:16px 0 8px">Wie anstrengend?</p><div class="seg">${m.map((_, i) => html`<button data-a="alv" data-v="${i}" aria-pressed="${String(i === akt.l)}">${namen[i]}</button>`)}</div>`}${eigen && html`<label style="margin-top:14px">kcal von Uhr oder Gerät (freiwillig)<input id="ak" inputmode="numeric"></label>`}<div id="al" aria-live="polite" style="margin:16px 0"></div><label class="row sw"><input type="checkbox" id="count" ${stand.daten.count && html`checked`}><span class="g">Beim Essen mitzählen<br><span class="mut" style="font-weight:400">Die Hälfte kommt auf dein Tagesziel, höchstens 1.000 kcal. Schätzungen sind oft zu hoch.</span></span></label><div style="margin-top:14px">${btn('actsave', 'Eintragen')}</div>`,
  );
  rechne();
}

function eingabeWerte() {
  const min = num(element<HTMLInputElement>('#am').value);
  const m = werte();
  const met = m[Math.min(akt.l, m.length - 1)]!;
  const w = akt.i < 0 ? element<HTMLInputElement>('#ak').value.trim() : '';
  const kw = num(w);
  return {
    ok: min >= 1 && min <= 600 && (!w || (kw >= 1 && kw <= 5000)),
    min: r0(min),
    met,
    kc: w ? kw : verbrauch(met, min),
  };
}

function rechne(): void {
  const v = eingabeWerte();
  fenster().querySelector<HTMLButtonElement>('[data-a=actsave]')!.disabled = !v.ok;
  const kraft = akt.i >= 0 && !!SPORT[akt.i]![4] && v.met < 6;
  const zaehlt = kraft
    ? 'Zählt als Krafttag für dein Wochenziel.'
    : v.met >= 6
      ? `Zählt als ${v.min * 2} Minuten für dein Wochenziel, weil es anstrengend ist.`
      : v.met >= 3
        ? `Zählt als ${v.min} Minuten für dein Wochenziel.`
        : 'Tut gut, zählt aber nicht zu den Ausdauer-Minuten.';
  element('#al').innerHTML = (
    v.ok
      ? html`<p class="num" style="font-size:34px">${de(k5(v.kc))} <span style="font-size:17px">kcal extra verbraucht</span></p><p class="mut">${zaehlt}</p>`
      : html`<p>Bitte 1 bis 600 Minuten und höchstens 5000 kcal eingeben.</p>`
  ).wert;
}

function speichere(): void {
  const v = eingabeWerte();
  if (!v.ok) return;
  const eigen = akt.i < 0;
  const s = SPORT[akt.i];
  const n = eigen ? element<HTMLInputElement>('#an').value.trim() : s![0];
  if (!n) {
    element('#an').focus();
    return toast('Bitte einen Namen eingeben');
  }
  const tag = schluessel();
  if ((stand.daten.act[tag] ?? []).reduce((a, e) => a + e.min, 0) + v.min > 1440)
    return toast('Zusammen wären das mehr als 24 Stunden. Bitte prüfe die Minuten.');
  const neu: Sporteintrag = { id: neueId(), n, e: eigen ? '⭐' : s![1], min: v.min, met: v.met, kc: v.kc, str: eigen ? 0 : (s![4] ?? 0) };
  aendere((z) => (z.act[tag] ??= []).push(neu));
  close();
  neuZeichnen();
  toast(`${n}${fuer()} eingetragen`, () => aendere((z) => (z.act[tag] = (z.act[tag] ?? []).filter((e) => e.id !== neu.id))));
}

function loesche(id: string): void {
  const tag = schluessel();
  const l = stand.daten.act[tag] ?? [];
  const i = l.findIndex((e) => e.id === id);
  const e = l[i];
  if (!e) return;
  aendere(() => l.splice(i, 1));
  neuZeichnen();
  toast(`${e.n} gelöscht`, () => aendere((z) => (z.act[tag] ??= []).splice(i, 0, e)));
}

function schritteFenster(): void {
  sheet(
    'Schritte',
    html`<p style="margin-bottom:14px">Trag hier ein, wie viele Schritte es waren. Die Zahl zeigt dir dein Handy oder deine Uhr.</p><label>Schritte ${fuer().trim() || 'heute'}<input id="st" inputmode="numeric" value="${stand.daten.steps[schluessel()] || ''}"></label><p class="mut" style="margin:10px 0">Dein Kalorienziel ändert sich dadurch nicht. Dein Alltag ist schon eingerechnet. Einen langen Spaziergang trägst du besser unter „Sport eintragen“ ein.</p><p id="sterr" role="alert" style="font-weight:600;margin:0 0 10px"></p>${btn('savest', 'Speichern')}`,
  );
}

function speichereSchritte(): void {
  const n = num(element<HTMLInputElement>('#st').value);
  if (!(n >= 0 && n <= 100000)) {
    element('#sterr').textContent = 'Bitte eine Zahl von 0 bis 100.000 eingeben.';
    return;
  }
  const tag = schluessel();
  aendere((z) => (z.steps[tag] = r0(n)));
  close();
  neuZeichnen();
  toast('Schritte gespeichert');
}

export const bewegung: Modul = {
  aktionen: {
    sport: sportFenster,
    sp({ v }) {
      const i = Number(v);
      const stufen = SPORT[i]![2].length;
      akt = { i, l: stufen === 2 ? 0 : stufen >> 1, min: 30, n: '' };
      aktivitaetFenster();
    },
    ownact() {
      // Vorbelegte Werte kürzt „maxlength“ nicht: zu lange Namen würden beim Laden verworfen
      const gesucht = document.querySelector<HTMLInputElement>('#f-sport')?.value.trim().slice(0, 40) ?? '';
      akt = { i: -1, l: 1, min: 30, n: gesucht };
      aktivitaetFenster();
    },
    amin({ v = '' }) {
      element<HTMLInputElement>('#am').value = v;
      rechne();
    },
    alv({ v }) {
      akt.l = Number(v);
      fenster()
        .querySelectorAll<HTMLElement>('[data-a=alv]')
        .forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === v)));
      rechne();
    },
    actsave: speichere,
    actdel: ({ v = '' }) => loesche(v),
    steps: schritteFenster,
    savest: speichereSchritte,
  },
  suchen: { sport: sucheSport },
  eingabe(feld) {
    if (feld.id === 'am' || feld.id === 'ak') rechne();
  },
  aenderung(feld) {
    if (feld.id !== 'count') return;
    aendere((z) => (z.count = feld.checked));
    neuZeichnen();
  },
};
