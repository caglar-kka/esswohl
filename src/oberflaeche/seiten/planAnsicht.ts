// „Dein Plan“ und die Diabetes-Fragen: in der Einrichtung und in „Mein Plan“
import { DIABETES_SICHTBAR } from '../../app';
import { schwanger } from '../../kern/ausschluss';
import { khMax, streng, zielGewicht } from '../../kern/bedarf';
import { tagPlus } from '../../kern/datum';
import { de, k5 } from '../../kern/zahlen';
import type { Nutzer } from '../../typen';
import { chip, ic, mline, stack } from '../bausteine';
import { html, type Html, type Wert } from '../html';
import { kontext } from '../steuerung';

export const endDate = (wochen: number): string =>
  tagPlus(new Date(), wochen * 7).toLocaleDateString('de-DE', { month: 'long', year: 'numeric' });

const haken = (text: Wert): Html => html`<p class="tick1">${ic('check')}<span>${text}</span></p>`;

export const SCHWANGER_KH =
  'Schwangerschaftsdiabetes: Die App plant an manchen Tagen wenig Kohlenhydrate. Auch zu wenig ist in der Schwangerschaft nicht gut. Besprich mit deiner Praxis, wie viele Kohlenhydrate du am Tag essen sollst.';

export const KH_PRAXIS = 'Iss so viele Kohlenhydrate, wie du mit deiner Praxis besprochen hast. Ändere die Menge nicht plötzlich.';

export function diaFragen(u: Nutzer): Html {
  const kopf = html`<label class="row" style="min-height:48px;font-weight:400"><input type="checkbox" id="dia" ${u.dia && html`checked`} style="width:24px;height:24px;flex:none"><span>Ich habe Diabetes.</span></label>`;
  if (!u.dia || !DIABETES_SICHTBAR) return kopf;
  const arten = [['t2', 'Typ 2'], ['t1', 'Typ 1'], ['ss', 'In der Schwangerschaft'], ['x', 'Weiß ich nicht']] as const;
  const antworten = [['ja', 'Ja'], ['nein', 'Nein'], ['x', 'Weiß ich nicht']] as const;
  return html`${kopf}<div class="tile" style="margin:4px 0 10px"><p style="font-weight:600;margin-bottom:8px">Welchen Diabetes hast du?</p><div class="chips z2">${arten.map(([v, n]) => chip('set', v, n, u.dia === v, 'dia'))}</div>${
    u.dia === 't2' &&
    html`<p style="font-weight:600;margin:16px 0 8px">Nimmst du Insulin oder eine dieser Tabletten?</p><p style="margin-bottom:10px">Glibenclamid, Glimepirid, Gliclazid, Gliquidon, Repaglinid, Nateglinid, Dapagliflozin, Empagliflozin, Ertugliflozin oder ein anderes Mittel, das Unterzucker auslösen kann</p><div class="seg klein">${antworten.map(([v, n]) => html`<button data-a="set" data-k="med" data-v="${v}" aria-pressed="${String(u.med === v)}">${n}</button>`)}</div><p class="mut" style="margin-top:8px">Mit diesen Mitteln kann es gefährlich werden, wenn du plötzlich weniger isst. Besprich das vorher mit deiner Praxis. Der Wirkstoff steht auf der Packung, auch bei Kombitabletten.</p><p class="note" style="margin-top:10px">Du nimmst nur Metformin? Dann tippe auf „Nein“. Du kannst die Antwort jederzeit ändern.</p>`
  }</div>`;
}

const DIABETES_NAME: Record<string, string> = { t2: 'Typ 2', t1: 'Typ 1', ss: 'in der Schwangerschaft' };

/** Steht im Plan, sobald Diabetes angegeben ist */
export function diaPlan(u: Nutzer, inEinrichtung: boolean, abstand = 'margin-top:14px'): Wert {
  if (!u.dia || !DIABETES_SICHTBAR) return '';
  const frei = streng(u);
  const { kcal } = kontext(u).P;
  const art = DIABETES_NAME[u.dia];
  const punkte = [
    'Essen, Snacks, Shakes und Wochenplan ohne Saft, Zucker, Weißbrot und weißen Reis',
    frei
      ? KH_PRAXIS
      : `Snacks bis ${khMax(kcal, true)} g Kohlenhydrate, Mahlzeiten bis ${khMax(kcal, false)} g`,
    'Kohlenhydrate stehen bei jedem Essen dabei',
    'Trinken, Bewegung und Wissen passen auch dazu',
  ];
  return html`<div class="note" style="${abstand}"><b>Auf Diabetes eingestellt${art && ` (${art})`}</b>${punkte.map(haken)}${u.dia === 'ss' && html`<p style="margin-top:8px"><b>${SCHWANGER_KH}</b></p>`}${
    !frei && html`<p class="mut" style="margin-top:6px">Die Gramm-Grenzen sind Vorgaben der App. Hat dir deine Praxis andere Werte genannt, gelten die.</p>`
  }${!inEinrichtung && html`<button class="link" data-a="edit" data-v="diab">Diabetes-Angaben ändern</button>`}</div>`;
}

const b12 = (u: Nutzer): Wert =>
  u.diet === 'vegan' &&
  html`<p class="note" style="margin-top:14px"><b>Vegan?</b> Dann brauchst du zusätzlich Vitamin B12, zum Beispiel als Tablette. Frag dazu in deiner Praxis oder Apotheke.</p>`;

export interface PlanOptionen {
  inEinrichtung: boolean;
  /** In „Mein Plan“ steht der Diabetes-Kasten schon weiter oben */
  ohneKopf?: boolean;
}

export function planHtml(u: Nutzer, { inEinrichtung, ohneKopf = false }: PlanOptionen): Html {
  const P = kontext(u).P;
  const p = P.pace;
  const titel = !ohneKopf && html`<h1 class="q">Dein Plan</h1>`;
  const diabetes = !ohneKopf && diaPlan(u, inEinrichtung);

  if (streng(u)) {
    return html`${titel}<p class="note" style="margin-top:14px">Für dich rechnet die App keine Ziele für Kalorien, Eiweiß, Trinken oder Gewicht aus${
      u.goal === 'zu' ? ', auch nicht zum Zunehmen' : u.goal === 'ab' ? ', auch nicht zum Abnehmen' : ''
    }. ${u.dia && 'Bei deinen Angaben müssen Essen und Medikamente zusammenpassen. '}Bitte sprich mit deiner Ärztin oder deinem Arzt, was für dich gut ist.</p>${
      DIABETES_SICHTBAR &&
      u.dia === 't2' &&
      u.med === 'x' &&
      html`<p class="note" style="margin-top:14px">Du weißt nicht, ob deine Tabletten dazugehören? Schau auf die Packung oder frag in der Apotheke.${
        inEinrichtung
          ? ' Danach kannst du die Antwort ändern.'
          : html`<button class="link" style="display:block" data-a="edit" data-v="ziel">Antwort ändern</button>`
      }</p>`
    }${
      u.care.includes('k') &&
      html`<p class="note" style="margin-top:14px"><b>Nieren oder Herz?</b> Frag in deiner Praxis, wie viel Eiweiß, Salz und Trinken gut für dich sind. Die Rezepte der App sind darauf nicht geprüft.</p>`
    }${diabetes}${b12(u)}<p style="margin-top:14px">Rezepte, Wochenplan, Einkaufsliste, Tagebuch und Wissen kannst du ganz normal nutzen. Die Portionen sind nur ein Beispiel.</p>${
      schwanger(u) &&
      html`<p class="note" style="margin-top:14px"><b>Schwanger?</b> Iss Fleisch, Fisch und Eier nur ganz durchgegart. Kein Mett, keine Salami, kein roher Fisch und kein Käse aus Rohmilch. Räucherlachs und Thunfisch schlägt die App dir nicht vor. Tiefkühlbeeren und Sprossen nur gut durcherhitzt. Obst, Gemüse und Salat gründlich waschen.</p>`
    }`;
  }

  const z = (x: number) => Math.min(100, Math.max(0, ((x - 15) / 20) * 100));
  const liter = de(P.water * 0.25, P.water % 4 ? 2 : 0).replace(/,(\d)0$/, ',$1');
  const ziel = zielGewicht(u) ?? 0;
  return html`${titel}<p class="num" style="font-size:56px;color:var(--vt);margin-top:14px">${de(P.kcal)}</p><p>kcal am Tag ${
    P.ziel === 'ab' ? 'zum Abnehmen' : P.ziel === 'zu' ? 'zum Zunehmen' : 'zum Halten'
  }</p><p class="mut">kcal heißt Kilokalorien. So viel Energie steckt in deinem Essen für einen Tag.</p>${
    P.grund && html`<p class="note" style="margin-top:14px">${P.grund}</p>`
  }${diabetes}${b12(u)}<div style="margin:18px 0 8px">${stack(P)}</div><p class="sm">${mline(P)}</p>
  <div class="two" style="margin-top:20px">${
    p &&
    html`<div class="tile"><p class="mut">Wunschgewicht</p><p class="num">${de(ziel, ziel % 1 ? 1 : 0)} kg</p><p class="mut">etwa ${p.weeks} ${p.weeks === 1 ? 'Woche' : 'Wochen'}, bis ${endDate(p.weeks)}</p></div>`
  }<div class="tile"><p class="mut">Trinken</p><p class="num">${liter} Liter</p><p class="mut">${P.water} Gläser am Tag</p></div></div>
  <details class="know" style="margin-top:14px"><summary><span class="g">BMI ${de(P.bmi, 1)} und Rechenweg</span></summary><div class="zone"><u style="left:${z(18.5)}%;width:${z(25) - z(18.5)}%"></u><s style="left:${z(P.bmi)}%"></s></div><p class="mut">Der BMI vergleicht Gewicht und Größe. Markiert ist der Normalbereich. Bei ${de(u.cm ?? 0)} cm sind das etwa <b style="color:var(--ink)">${P.lo} bis ${P.hi} kg</b>.</p><p class="sm"><b>So wurde gerechnet:</b> In Ruhe verbraucht dein Körper etwa ${de(k5(P.ruhe))} kcal (Mifflin-St.-Jeor-Formel). Mit deinem Alltag sind es etwa ${de(k5(P.umsatz))} kcal.${
    p &&
    ` Für dein Tempo ${P.ziel === 'ab' ? 'zieht die App' : 'gibt die App'} etwa ${de(k5(p.kcal))} kcal ${P.ziel === 'ab' ? 'ab' : 'dazu'}. Dabei entspricht 1 kg grob 7.000 kcal. In echt geht es mal schneller und mal langsamer.`
  } Die Trinkmenge kommt aus den Werten der Deutschen Gesellschaft für Ernährung für dein Alter und Gewicht.</p></details><p class="mut" style="margin-top:14px">Das sind Schätzwerte. Kein Medizinprodukt und kein Ersatz für ärztlichen Rat.</p>`;
}
