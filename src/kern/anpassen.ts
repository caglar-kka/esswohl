// Nach geänderten Angaben Woche, Einkaufsliste und gesammelte Zutaten nachziehen
import type { Zustand } from '../zustand';
import { okFood } from './ausschluss';
import { weekShop } from './einkauf';
import type { Kontext } from './kontext';
import { fixWeek, weekSig, type Planung } from './woche';

export const planung = (z: Zustand, heute: Date, zufall: () => number = Math.random): Planung => ({
  heute,
  zuHause: z.home,
  zweimal: z.cook2,
  personen: z.pers,
  zufall,
});

/** Ändert z. Liefert die Zahl geänderter Gerichte, -1 = Woche neu geplant. */
export function wocheAnpassen(z: Zustand, k: Kontext, heute: Date, zufall?: () => number): number {
  const listeAktuell = !!z.week?.sig && z.week.sig === weekSig(z.week, z.pers);
  const { woche, geaendert } = fixWeek(k, z.week, planung(z, heute, zufall));
  z.week = woche;
  if (geaendert === -1) return geaendert;
  z.mix = {
    shake: z.mix.shake.filter(([i]) => okFood(k.F, k.u, i)),
    teller: z.mix.teller.filter(([i]) => okFood(k.F, k.u, i)),
  };
  if (listeAktuell && geaendert) {
    const passend = z.shop.filter((x) => !x.w || x.done || okFood(k.F, k.u, x.essen!));
    const r = weekShop(k.F, passend, woche, { zuHause: z.home, personen: z.pers, heute });
    z.shop = r.liste;
    z.week = r.woche;
  }
  return geaendert;
}
