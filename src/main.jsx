import React from 'react';
import ReactDOM from 'react-dom/client';
// písma přímo z webu (rychlejší, bez předávání IP adres návštěvníků Googlu); prohlížeč stáhne jen latinku
import '@fontsource-variable/manrope/wght.css';
import '@fontsource-variable/bricolage-grotesque/opsz.css';
import App from './app.jsx';
import { hlidejChyby } from './projekt-manager.js';

hlidejChyby();

ReactDOM.createRoot(document.getElementById('root')).render(<App />);

// Instalace do telefonu a fungování bez signálu. Jen na https (GitHub Pages)
// a při vývoji na localhostu; jinde to prohlížeče stejně nedovolí.
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
}
