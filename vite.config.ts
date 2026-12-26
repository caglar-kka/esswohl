import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
import { APP_NAME } from './src/app.ts';

// Vorschau und veröffentlichter Build bekommen dieselben Sicherheits-Header: eine Quelle, public/_headers.
function sicherheitsHeader(): Record<string, string> {
  const zeilen = readFileSync(new URL('./public/_headers', import.meta.url), 'utf8').split(/\r?\n/);
  const header: Record<string, string> = {};
  let imAlleBlock = false;
  for (const zeile of zeilen) {
    if (zeile.startsWith('#') || !zeile.trim()) continue;
    if (!/^\s/.test(zeile)) imAlleBlock = zeile.trim() === '/*';
    else if (imAlleBlock) {
      const trenner = zeile.indexOf(':');
      header[zeile.slice(0, trenner).trim()] = zeile.slice(trenner + 1).trim();
    }
  }
  return header;
}

export default defineConfig({
  preview: { headers: sicherheitsHeader() },
  test: { include: ['tests/**/*.test.ts'] },
  plugins: [
    VitePWA({
      // Nie von allein neu laden: sonst gehen Eingaben mitten im Tippen verloren.
      registerType: 'prompt',
      injectRegister: false,
      manifest: {
        name: APP_NAME,
        short_name: APP_NAME,
        lang: 'de',
        description: 'Essen, Shakes, Trinken und Bewegung. Einfach erklärt und passend zu dir.',
        display: 'standalone',
        start_url: '/',
        theme_color: '#8c2a5a',
        background_color: '#fff6ea',
        icons: [
          { src: '/symbole/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/symbole/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: '/symbole/icon-512-rand.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,webp,jpg,ttf}'],
        // Nur für die Vorschau beim Teilen, in der App nicht gebraucht
        globIgnores: ['symbole/vorschau.jpg'],
        maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
      },
    }),
  ],
});
