// Was zu einem Rezept dazugesagt werden muss
import type { Nutzer, Vorschlag } from '../typen';
import { schwanger } from './ausschluss';

/** Gewürze und Kräuter, die nur in der Anleitung stehen */
const GEWUERZE =
  'Knoblauch Essig Limette Oregano Thymian Rosmarin Petersilie Schnittlauch Dill Basilikum Minze Kresse Kreuzkümmel Paprikapulver Paprikaflocken Kurkuma Curry Currypulver Chili Kümmel Muskat Nelke Bohnenkraut Zimt Zitrone Ingwer Kräutern'.split(
    ' ',
  );
const DRIN: Record<string, string> = { Zimt: 'zimt-gemahlen', Zitrone: 'zitronensaft', Ingwer: 'ingwer', Basilikum: 'basilikum' };

export function wuerze(b: Vorschlag): string {
  const how = b.t.how;
  if (b.t.mine || !how) return '';
  const l = GEWUERZE.filter(
    (g) => new RegExp(`(^|[^A-Za-zäöüß])${g}([^a-zäöüß]|$)`).test(how) && !b.z.some((a) => a[0] === DRIN[g]),
  ).map((g) => (g === 'Kräutern' ? 'Kräuter' : g));
  // Herzhafte Gerichte brauchen immer Salz und Pfeffer, mit Sojasauce nur Pfeffer
  if (b.t.r !== 's' && (b.t.s?.join() !== 'sn' || /Salz|Pfeffer/.test(how)))
    l.push(...(b.z.some((a) => a[0] === 'sojasauce') ? ['Pfeffer'] : ['Salz', 'Pfeffer']));
  return l.join(', ');
}

/** Kurze Hinweise, die von den Zutaten abhängen */
export function tippsZu(b: Vorschlag, u: Nutzer): string[] {
  const hat = (muster: RegExp) => b.z.some((a) => muster.test(a[0]));
  return [
    /ml Wasser/.test(b.t.how || '') && 'Bei größeren Portionen etwas mehr Wasser nehmen.',
    hat(/^(seelachs|garnelen)$/) && 'Tiefgekühlten Fisch und Garnelen vorher im Kühlschrank auftauen.',
    hat(/^leinsamen-geschrotet$/) && 'Höchstens 15 g geschroteter Leinsamen am Tag. Trink genug dazu.',
    (hat(/^zimt/) || /Zimt/.test(b.t.how || '')) && 'Nimm am besten Ceylon-Zimt. Im üblichen Cassia-Zimt steckt viel Cumarin, das der Leber schaden kann.',
    hat(/^chiasamen$/) && 'Chiasamen quellen stark. Trink genug dazu.',
    schwanger(u) && hat(/beeren$/) && 'Schwanger? Tiefkühlbeeren nur gut durcherhitzt, frische Beeren gründlich waschen.',
    u.diet === 'vegetarisch' && hat(/^parmesan$/) && 'Vegetarisch? Nimm Hartkäse mit mikrobiellem Lab.',
  ].filter((x): x is string => Boolean(x));
}
