import { describe, expect, it } from 'vitest';
import { loescheEigenes } from '../src/kern/eigene';
import { findFoods } from '../src/kern/suche';
import { pruefeZustand } from '../src/speicher/pruefen';
import type { Lebensmittel } from '../src/typen';
import { leererZustand } from '../src/zustand';

const brei: Lebensmittel = { n: 'Testbrei', k: 100, p: 1, f: 1, c: 1, a: [], col: '#b79ad0', u: 'g', s: 'Sonstiges', own: 1 };
const mitBrei = () => {
  const z = leererZustand();
  z.eigene.own1 = { ...brei };
  return z;
};

describe('eigenes Lebensmittel löschen', () => {
  it('entfernt ein unbenutztes ganz und kann es zurückholen', () => {
    const z = mitBrei();
    const zurueck = loescheEigenes(z, 'own1')!;
    expect(z.eigene.own1).toBeUndefined();
    zurueck(z);
    expect(z.eigene.own1).toEqual(brei);
  });

  it('behält ein benutztes unsichtbar, der Eintrag übersteht das Laden', () => {
    const z = mitBrei();
    z.log['2026-12-24'] = { fr: [{ id: 'e1', n: 'Testbrei', z: [['own1', 100]], k: 100, p: 1, f: 1, c: 1 }] };
    loescheEigenes(z, 'own1');
    const geladen = pruefeZustand(JSON.parse(JSON.stringify(z)), true).daten;
    expect(geladen.eigene.own1?.weg).toBe(1);
    expect(geladen.log['2026-12-24']?.fr).toHaveLength(1);
    expect(findFoods(geladen.eigene, 'Testbrei')).toEqual([]);
  });
});
