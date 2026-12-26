// Name der App und Schalter. Nur hier ändern.
export const APP_NAME = 'EssWohl';

/** Name und Kontakt für die Datenschutzseite. Vor einer Veröffentlichung ausfüllen. */
export const VERANTWORTLICH = '';

/** In der Fassung für andere (vite build --mode release) ist die Diabetes-Einstellung aus. */
// (import.meta.env fehlt, wenn vite.config.ts diese Datei liest)
export const DIABETES_SICHTBAR: boolean = typeof import.meta.env === 'undefined' || import.meta.env.MODE !== 'release';
