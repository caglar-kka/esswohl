import { describe, expect, it } from 'vitest';
import { bounds, goalOf, pace, plan, streng, water, zielGewicht } from '../src/kern/bedarf';
import { num } from '../src/kern/zahlen';
import { person } from './hilfen';

describe('Bedarf und Ziel', () => {
  it('rechnet Abnehmen mit Tempo', () => {
    const p = plan(person());
    expect(p.ziel).toBe('ab');
    expect(p.kcal).toBeGreaterThanOrEqual(1200);
    expect(p.pace?.rate).toBe(0.5);
    expect(Object.values([p.kcal, p.p, p.f, p.c]).every(Number.isFinite)).toBe(true);
  });

  it('rechnet kein Abnehmen bei Untergewicht', () => {
    const u = person({ kg: 48, target: null });
    expect(plan(u).ziel).toBe('halt');
    expect(goalOf(u)[1]).toContain('unter dem Normalbereich');
  });

  it('wechselt beim erreichten Wunschgewicht auf Halten', () => {
    const p = plan(person({ kg: 69, target: 70 }));
    expect(p.ziel).toBe('halt');
    expect(p.grund).toContain('Wunschgewicht erreicht');
  });

  it('begrenzt ein zu schnelles Tempo und hält die Untergrenze', () => {
    const u = person({ rate: 2 });
    expect(pace(u)!.rate).toBeLessThanOrEqual(0.9);
    for (const sex of ['w', 'm', 'x'] as const) {
      const x = person({ sex, rate: 2 });
      expect(plan(x).kcal).toBeGreaterThanOrEqual(sex === 'm' ? 1500 : sex === 'w' ? 1200 : 1350);
    }
  });

  it('erlaubt ab 65 höchstens 0,5 kg pro Woche', () => {
    expect(pace(person({ age: 70, rate: 0.9 }))!.rate).toBeLessThanOrEqual(0.5);
  });

  it('rechnet in der Schwangerschaft und bei Krankheit keine Ziele', () => {
    for (const u of [person({ care: ['s'] }), person({ care: ['k'] }), person({ dia: 'ss' })]) {
      expect(streng(u)).toBe(true);
      expect(plan(u).ziel).toBe('halt');
      expect(pace(u)).toBeNull();
    }
  });

  it('rechnet bei Diabetes nur für Typ 2 ohne diese Mittel', () => {
    expect(streng(person({ dia: 't2', med: 'nein' }))).toBe(false);
    for (const u of [person({ dia: 't1' }), person({ dia: 'x' }), person({ dia: 't2', med: 'ja' }), person({ dia: 't2', med: 'x' })])
      expect(streng(u)).toBe(true);
    expect(streng(person({ dia: 't2', med: 'nein' }), false)).toBe(true);
  });

  it('rechnet Zunehmen, aber nicht bei starkem Übergewicht', () => {
    expect(plan(person({ goal: 'zu', kg: 55, target: 60 })).ziel).toBe('zu');
    expect(plan(person({ goal: 'zu', kg: 95, target: 100 })).ziel).toBe('halt');
  });

  it('hält die Trinkmenge zwischen 6 und 8 Gläsern', () => {
    for (const u of [person({ kg: 40, age: 90 }), person({ kg: 200, age: 20 })]) {
      expect(water(u)).toBeGreaterThanOrEqual(6);
      expect(water(u)).toBeLessThanOrEqual(8);
    }
  });

  it('rechnet ab 65 Abnehmen erst ab BMI 25, darunter Halten', () => {
    // Bei 200 cm sind 100 kg genau BMI 25
    const alt = (kg: number, age = 65) => person({ age, cm: 200, kg, target: null });
    expect(goalOf(alt(99.6))[0]).toBe('halt');
    expect(goalOf(alt(99.6))[1]).toContain('Praxis');
    expect(goalOf(alt(99.6, 64))).toEqual(['ab', '']);
    expect(goalOf(alt(100))[0]).toBe('halt'); // kein ganzes Kilo Spielraum
    expect(goalOf(alt(110))[0]).toBe('ab');
    expect(goalOf(alt(110))[1]).toContain('Praxis');
    expect(bounds(alt(110))[0]).toBe(100);
    expect(bounds(alt(110, 64))[0]).toBe(74);
  });

  it('hebt ein gespeichertes, zu niedriges Ziel ab 65 auf BMI 25', () => {
    const u = person({ age: 72, cm: 200, kg: 120, target: 80 });
    expect(zielGewicht(u)).toBe(100);
    expect(plan(u).ziel).toBe('ab');
    expect(pace(u)!.diff).toBe(20);
    for (const kg of [100, 99, 90]) expect(plan({ ...u, kg }).ziel).toBe('halt');
  });

  it('lässt die strengeren Diabetes-Regeln unverändert', () => {
    const u = person({ age: 70, cm: 200, kg: 130, target: 80, dia: 't2', med: 'nein' });
    expect(goalOf(u)).toEqual([
      'halt',
      'Ab 65 ist Abnehmen bei Diabetes nicht immer gut, weil Muskeln verloren gehen können. Bitte besprich das zuerst mit deiner Praxis.',
    ]);
    expect(zielGewicht(u)).toBe(80);
  });

  it('liest deutsche Zahlen', () => {
    expect([num('1,65'), num('8.500'), num('72.5')]).toEqual([1.65, 8500, 72.5]);
    expect(num('abc')).toBeNaN();
  });
});
