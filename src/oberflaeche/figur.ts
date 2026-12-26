// Strichfiguren für die Übungen
import type { Pose } from '../inhalte/uebungen';
import { html, type Html } from './html';

export function figur(p: Pose, groesse: number): Html {
  return html`<svg width="${groesse}" height="${groesse}" viewBox="0 0 100 100" aria-hidden="true" style="flex:none"><path d="M2 97h96" stroke="var(--line)" stroke-width="3"/><g fill="none" stroke-linecap="round" stroke-linejoin="round">${(p.o ?? []).map((l) => html`<polyline points="${l.join(',')}" stroke="var(--mut)" stroke-width="4" opacity=".55"/>`)}${p.l.map((l) => html`<polyline points="${l.join(',')}" stroke="var(--vt)" stroke-width="7"/>`)}</g>${(p.p ?? []).map(([x, y]) => html`<rect x="${x! - 4}" y="${y! - 7}" width="8" height="14" rx="3" fill="#ffc247"/>`)}<circle cx="${p.h[0]!}" cy="${p.h[1]!}" r="8" fill="var(--vt)"/></svg>`;
}
