// Plná adresa webu pro náhled při sdílení a odkazy z Telegramu.
// Pořadí: proměnná SITE_URL → WEB_ADRESA ze src/nastaveni.js → odvození z GitHubu
// (proměnná GITHUB_REPOSITORY je tam vždy). Na Cloudflaru GitHub proměnné nejsou,
// proto je výchozí adresa v nastavení – jinak by náhled odkazu neměl obrázek.
import { WEB_ADRESA } from '../src/nastaveni.js';

const sLomitkem = (a) => (a.endsWith('/') ? a : `${a}/`);

export function adresaWebu(env = process.env, vychozi = WEB_ADRESA) {
  if (env.SITE_URL) return sLomitkem(env.SITE_URL);
  if (vychozi) return sLomitkem(vychozi);
  const repo = env.GITHUB_REPOSITORY; // "vlastnik/nazev"
  if (repo && repo.includes('/')) {
    const [vlastnik, nazev] = repo.split('/');
    // repozitář pojmenovaný jmeno.github.io je přímo na kořeni domény
    if (nazev.toLowerCase() === `${vlastnik.toLowerCase()}.github.io`) return `https://${nazev.toLowerCase()}/`;
    return `https://${vlastnik.toLowerCase()}.github.io/${nazev}/`;
  }
  return '';
}
