import { describe, expect, it } from 'vitest';
import { GERICHTE, LEBENSMITTEL, SHAKES, STUECK } from '../src/inhalte/daten';
import { sum } from '../src/kern/mengen';
import { findFoods } from '../src/kern/suche';

const fotos = Object.keys(import.meta.glob('/public/bilder/fotos/*.jpg'));
const essen = Object.keys(import.meta.glob('/public/bilder/essen/*.webp'));

describe('Daten', () => {
  it('hat 237 Gerichte und 176 Shakes', () => {
    expect([GERICHTE.length, SHAKES.length]).toEqual([237, 176]);
  });

  it('hat für jedes Lebensmittel alle Nährwerte', () => {
    for (const [id, f] of Object.entries(LEBENSMITTEL)) {
      for (const wert of [f.k, f.p, f.f, f.c]) expect(Number.isFinite(wert), id).toBe(true);
      expect(f.col, id).toMatch(/^#[0-9a-fA-F]{6}$/);
      if (f.img) expect(essen, id).toContain(`/public/bilder/essen/${f.img}.webp`);
    }
    for (const id of Object.keys(STUECK)) expect(LEBENSMITTEL[id], id).toBeDefined();
  });

  it('kennt jede Zutat und liefert keine NaN', () => {
    for (const r of [...GERICHTE, ...SHAKES]) {
      expect(r.z.length, r.n).toBeGreaterThan(0);
      for (const [id] of r.z) expect(LEBENSMITTEL[id], `${r.n}: ${id}`).toBeDefined();
      expect(Object.values(sum(LEBENSMITTEL, r.z)).every(Number.isFinite), r.n).toBe(true);
      if (r.img) expect(fotos, r.n).toContain(`/public/bilder/fotos/${r.img}.jpg`);
    }
  });

  it('hat für jedes Gericht eine Anleitung', () => {
    for (const m of GERICHTE) expect(m.how?.length, m.n).toBeGreaterThan(5);
  });

  it('findet Lebensmittel auch mit Tippfehlern', () => {
    expect(findFoods(LEBENSMITTEL, 'Brokoli')[0]?.[0]).toBe('brokkoli');
    expect(findFoods(LEBENSMITTEL, 'Laks')[0]?.[0]).toMatch(/lachs/);
  });
});
