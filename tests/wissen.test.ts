import { describe, expect, it } from 'vitest';
import { UEBUNG } from '../src/inhalte/uebungen';
import { TIPS, UZ } from '../src/inhalte/wissen';
import { UEBUNGEN } from '../src/kern/bewegung';
import { neueUhr, tick, ueberspringe, type Uhr } from '../src/kern/uebungsuhr';
import { verlaufStand, wochenBlick } from '../src/kern/verlauf';
import { passtZurSuche, suchForm } from '../src/kern/wissen';
import { person } from './hilfen';
import notfalltext from './notfalltext.txt?raw';

describe('Notfalltext', () => {
  it('ist wortgleich mit dem festgelegten Text', () => {
    expect(UZ).toBe(notfalltext.trimEnd());
  });
});

describe('Ess-Wissen', () => {
  it('findet Wörter auch mit anderer Endung', () => {
    const treffer = TIPS.filter((t) => passtZurSuche(`${t[2]} ${t[3]}`, suchForm('Proteine')));
    expect(treffer.map((t) => t[2])).toContain('Was ist Eiweiß (Protein)?');
  });
});

describe('Übungen', () => {
  it('hat zu jeder Übung im Programm eine Anleitung', () => {
    for (const id of [...UEBUNGEN.flat(), 'einbein', 'marsch', 'druecken']) expect(UEBUNG[id], id).toBeDefined();
  });

  const durchlauf = (beginn: (u: Uhr) => ReturnType<typeof tick>): number => {
    let uhr: Uhr = neueUhr();
    for (;;) {
      const s = beginn(uhr);
      if (!s.uhr) return s.fertig;
      uhr = s.uhr;
    }
  };

  it('zählt zehn Übungen, übersprungene nicht', () => {
    expect(durchlauf(tick)).toBe(10);
    expect(durchlauf(ueberspringe)).toBe(0);
  });
});

describe('Fortschritt', () => {
  const heute = new Date(2026, 11, 24, 12);
  const w = [
    { d: '2026-12-03', kg: 86 },
    { d: '2026-12-10', kg: 85 },
    { d: '2026-12-17', kg: 84.5 },
    { d: '2026-12-24', kg: 84 },
  ];

  it('nennt die Richtung und ohne Ziele nur die Veränderung', () => {
    const u = person({ kg: 84 });
    const mit = verlaufStand(u, w, 86, 'ab', false, heute);
    expect(mit.satz).toContain('Deine Richtung stimmt');
    expect(mit.mitZiel).toBe(true);
    const ohne = verlaufStand(u, w, 86, 'ab', true, heute);
    expect(ohne.satz).toContain('Sprich mit deiner Ärztin');
    expect(ohne.mitZiel).toBe(false);
  });

  it('kommt ohne Wiegungen und ohne Einträge aus', () => {
    expect(verlaufStand(person(), [], null, 'ab', false, heute).satz).toContain('Trag etwa einmal pro Woche');
    expect(wochenBlick({ log: {}, water: {}, act: {}, w: [] }, heute, 0)).toMatchObject({ leer: true, essen: null, gewicht: null });
  });

  it('zählt den heutigen Tag beim Trinken noch nicht mit', () => {
    const d = { log: {}, water: { '2026-12-24': 1, '2026-12-23': 6 }, act: {}, w };
    expect(wochenBlick(d, heute, 0)).toMatchObject({ glaeser: 6, gewicht: 84 });
  });
});
