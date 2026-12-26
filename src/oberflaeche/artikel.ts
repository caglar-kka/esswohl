// Ein Artikel aus dem Ess-Wissen, wie er auf „Ess-Wissen“ und im Diabetes-Bereich steht
import { DIABETES_SICHTBAR } from '../app';
import { FN, FUER, NUR, TIPS } from '../inhalte/wissen';
import { stand } from '../zustand';
import { html, roh, type Html } from './html';
import { frei } from './tagwahl';

export const DIABETES_GRUPPE = 'Diabetes';

/** Ohne sichtbaren Diabetes-Bereich gibt es auch seine Artikel nicht */
export const artikelSichtbar = (i: number): boolean => DIABETES_SICHTBAR || TIPS[i]![0] !== DIABETES_GRUPPE;

/** Welcher Artikel zuletzt gewählt wurde */
export const gewaehlt = { i: -1 };

export function artikel(i: number): Html {
  const [gruppe, zeichen, frage = '', text = ''] = TIPS[i]!;
  const { u } = stand.daten;
  const ich = u.dia ? 'dia' : u.goal;
  const fuer = FUER[frage] ?? {};
  const zusaetze = (Object.keys(fuer) as (keyof typeof FN)[])
    .filter((q) => DIABETES_SICHTBAR || q !== 'dia')
    .sort((a, b) => Number(b === ich) - Number(a === ich));
  return html`<details id="tip${i}" class="know" ${gewaehlt.i === i && html`open`}><summary><span class="big" aria-hidden="true">${zeichen!}</span><span class="g">${frage}${gruppe !== DIABETES_GRUPPE && NUR[frage] && html`<br><span class="tag">${NUR[frage]!}</span>`}</span></summary>${frei() && /trinken\?$/.test(frage) && html`<p><b>Für dich rechnet die App keine Trinkmenge aus. Frag bitte in deiner Praxis.</b></p>`}${text.split('\n').map((p) => html`<p>${roh(p)}</p>`)}${zusaetze.map((q) => html`<p><span class="tag">${FN[q]}${q === ich && ', also für dich'}</span><br>${roh(fuer[q]!)}</p>`)}</details>`;
}
