import type { Nutzer } from '../src/typen';
import { leererNutzer } from '../src/zustand';

/** Erfundene Testperson */
export const person = (anders: Partial<Nutzer> = {}): Nutzer => ({
  ...leererNutzer(),
  goal: 'ab',
  sex: 'w',
  age: 40,
  cm: 168,
  kg: 85,
  pal: 1,
  target: 70,
  ...anders,
});
