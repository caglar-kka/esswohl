// „Ess-Wissen“: Artikel zum Suchen und die Nährwerte aller Lebensmittel
import { DIABETES_SICHTBAR } from '../../app';
import { TIPG, TIPS } from '../../inhalte/wissen';
import { findFoods } from '../../kern/suche';
import { passtZurSuche, suchForm } from '../../kern/wissen';
import { stand } from '../../zustand';
import { artikel, artikelSichtbar, DIABETES_GRUPPE, gewaehlt } from '../artikel';
import { chip, head, ic, nav } from '../bausteine';
import { lebensmittelZeile } from '../fenster/eintragen';
import { html, type Html } from '../html';
import { element, go, neuZeichnen, type Modul } from '../steuerung';
import { essen } from '../tagwahl';
import { zeigeDiabetesWissen } from './diabetes';

const SORTEN = [
  ['az', 'A bis Z'],
  ['p', 'Viel Eiweiß'],
  ['k', 'Wenig Kalorien'],
  ['kk', 'Viel Kalorien'],
] as const;

const zustand = { art: 'tipps' as 'tipps' | 'werte', q: '', sort: 'az' };

const QUELLE =
  'Nährwerte: Max Rubner-Institut (2025): Bundeslebensmittelschlüssel (BLS), Version 4.0 — Deutsche Nährstoffdatenbank. Karlsruhe. DOI: 10.25826/Data20251217-134202-0, CC BY 4.0, Auszug, gerundet. Zimt: USDA FoodData Central. Mit ‚geschätzt‘ markierte Werte sind Schätzungen.';

function lebensmittel(): Html {
  const F = essen();
  const q = zustand.q.trim();
  let treffer = findFoods(F, q);
  const ungefaehr = !!q && treffer.length > 0 && treffer.every((x) => x[1] >= 6);
  treffer = treffer.filter((x) => !F[x[0]]!.por);
  if (q && !ungefaehr) treffer = treffer.filter((x) => x[1] < 6);
  const ids = treffer.map((x) => x[0]);
  if (!q && zustand.sort !== 'az')
    ids.sort((x, y) => (zustand.sort === 'p' ? F[y]!.p - F[x]!.p : zustand.sort === 'k' ? F[x]!.k - F[y]!.k : F[y]!.k - F[x]!.k));
  const n = q ? 25 : 10;
  return html`${ungefaehr && html`<p class="mut" style="padding-top:8px">Meintest du …?</p>`}${ids.slice(0, n).map((i) => lebensmittelZeile(i, F[i]!))}${ids.length > n && html`<p class="mut" style="padding:12px 0">${ids.length - n} weitere. Tippe den Namen ins Suchfeld.</p>`}${!ids.length && html`<div class="note" style="margin-top:10px">Nicht gefunden. Such die Teile einzeln, zum Beispiel erst Brot und dann Butter.<button class="link" style="display:block" data-a="own">Werte selbst eintragen</button></div>`}`;
}

function naehrwerte(): Html {
  return html`<div class="pad" style="padding-top:16px"><label>Lebensmittel suchen<input id="q" type="search" value="${zustand.q}" placeholder="zum Beispiel Kartoffeln" autocomplete="off"></label></div><div class="tabs" style="padding-top:12px">${SORTEN.map(([v, n]) => chip('sort', v, n, zustand.sort === v))}</div><p class="mut pad" style="padding-top:12px">kcal in 100 g</p><div class="pad" id="ft">${lebensmittel()}</div><p class="mut pad" style="padding-top:18px">${QUELLE}</p>`;
}

function tipps(): Html {
  const dia = !!stand.daten.u.dia && DIABETES_SICHTBAR;
  const gruppen = dia ? [DIABETES_GRUPPE, ...TIPG] : TIPG;
  const offen = TIPS[gewaehlt.i]?.[0];
  return html`<section class="sec" style="padding-top:16px"><p class="note">${dia ? html`<b>Für dich mit Diabetes</b> stehen die passenden Themen zuerst. Die anderen Themen gelten allgemein für Erwachsene. Sagt deine Praxis etwas anderes, gilt das.` : html`<b>Für wen gilt das?</b> Für gesunde Erwachsene, egal ob du abnehmen, zunehmen oder dein Gewicht halten willst. Gilt etwas nur für manche, steht es dabei.`}</p><label style="margin-top:14px">Was möchtest du wissen?<input id="wq" type="search" autocomplete="off" placeholder="zum Beispiel Kaloriendefizit"></label><p id="wq0" class="mut" style="margin-top:8px" hidden>Dazu gibt es noch keinen Artikel.</p>${DIABETES_SICHTBAR && html`<button class="opt" style="margin-top:12px" data-a="go" data-v="dia"><span class="oi">${ic('heart')}</span><span><b>Diabetes</b><span class="mut">Eigener Bereich: Essen, Trinken und Wissen</span></span></button>`}<div id="wqd"></div></section>${gruppen.map((g, j) => {
    const nummern = TIPS.map((_, i) => i).filter((i) => TIPS[i]![0] === g);
    return html`<section class="sec" style="padding-top:14px"><details class="grp" ${(offen && gruppen.includes(offen) ? offen === g : !j) && html`open`}><summary><h2>${g}</h2><span class="cnt">${nummern.length}</span>${ic('down2')}</summary>${nummern.map(artikel)}</details></section>`;
  })}<p class="mut pad" style="padding-top:18px">Grundlage: Empfehlungen der Deutschen Gesellschaft für Ernährung (DGE), der Verbraucherzentrale und der WHO. Kein Ersatz für ärztlichen Rat.</p>`;
}

/** Nur ein- und ausblenden, damit das Suchfeld den Fokus behält */
function suche(eingabe: string): void {
  const form = suchForm(eingabe);
  // Wer Diabetes nicht eingestellt hat, findet dessen Artikel trotzdem
  const extra =
    form && !stand.daten.u.dia
      ? TIPS.map((t, i) => [t, i] as const).filter(
          ([t, i]) => t[0] === DIABETES_GRUPPE && artikelSichtbar(i) && passtZurSuche(`${t[2]} ${t[3]}`, form),
        )
      : [];
  let treffer = extra.length;
  document.querySelectorAll<HTMLDetailsElement>('#app details.grp').forEach((g, j) => {
    let n = 0;
    g.querySelectorAll<HTMLDetailsElement>('details.know').forEach((d) => {
      d.hidden = !!form && !passtZurSuche(d.textContent ?? '', form);
      if (!d.hidden) n++;
    });
    treffer += n;
    g.closest('section')!.hidden = !n;
    g.open = form ? n > 0 : !j;
  });
  element('#wqd').innerHTML = extra.length
    ? html`<h3 style="margin:14px 0 4px">Aus dem Diabetes-Bereich</h3>${extra.map(([t, i]) => html`<button class="item" data-a="tip" data-v="${i}"><span class="big" aria-hidden="true">${t[1]!}</span><b class="g">${t[2]!}</b>${ic('right')}</button>`)}`.wert
    : '';
  element('#wq0').hidden = treffer > 0;
}

function zeichne(): Html {
  const reiter = (v: 'tipps' | 'werte', name: string): Html =>
    html`<button data-a="kn" data-v="${v}" aria-pressed="${String(zustand.art === v)}">${name}</button>`;
  return html`${head('Ess-Wissen', html`<div class="seg" style="margin-top:12px">${reiter('tipps', 'Einfach erklärt')}${reiter('werte', 'Nährwerte')}</div>`)}${zustand.art === 'tipps' ? tipps() : naehrwerte()}${nav('')}`;
}

/** Von „Frage des Tages“ und aus der Suche: dorthin springen, wo der Artikel steht */
function zeigeArtikel(i: number): void {
  if (!TIPS[i] || !artikelSichtbar(i)) return;
  gewaehlt.i = i;
  if (TIPS[i][0] === DIABETES_GRUPPE) zeigeDiabetesWissen();
  else {
    zustand.art = 'tipps';
    go('wissen');
  }
  element('#tip' + i).scrollIntoView({ block: 'center' });
}

export const wissen: Modul = {
  seiten: { wissen: { titel: 'Ess-Wissen', zeichne } },
  aktionen: {
    kn({ v }) {
      zustand.art = v === 'werte' ? 'werte' : 'tipps';
      zustand.q = '';
      neuZeichnen();
    },
    sort({ v = 'az' }) {
      zustand.sort = v;
      neuZeichnen();
    },
    tip: ({ v }) => zeigeArtikel(Number(v)),
  },
  eingabe(feld) {
    if (feld.id === 'wq') suche(feld.value);
    if (feld.id === 'q') {
      zustand.q = feld.value;
      element('#ft').innerHTML = lebensmittel().wert;
    }
  },
};
