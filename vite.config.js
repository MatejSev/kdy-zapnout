import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { adresaWebu } from './scripts/adresa.mjs';
import { bezpecnostniHlavicky } from './scripts/hlavicky.mjs';
import { verzeWebu } from './scripts/verze.mjs';

// Plná adresa webu je potřeba pro náhled při sdílení: Facebook a spol.
// u obrázku neberou relativní cestu. Viz scripts/adresa.mjs.
export default defineConfig({
  // base './' = relativní cesty, web funguje na podadrese i na vlastní doméně
  base: './',
  plugins: [
    react(),
    { name: 'adresa-webu', transformIndexHtml: (html) => html.replaceAll('__SITE_URL__', adresaWebu()) },
    // dist/_headers: bezpečnostní hlavičky pro Cloudflare (Content-Security-Policy podle nastaveni.js)
    { name: 'hlavicky', generateBundle() { this.emitFile({ type: 'asset', fileName: '_headers', source: bezpecnostniHlavicky() }); } },
    // dist/version.json: která verze a commit běží (čte Projekt manager – „běží poslední verze?“)
    { name: 'verze', generateBundle() { this.emitFile({ type: 'asset', fileName: 'version.json', source: JSON.stringify(verzeWebu()) }); } },
  ],
});
