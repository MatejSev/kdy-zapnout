// ───────────────────────────────────────────────────────────────
// verze.mjs — obsah dist/version.json (stejný tvar ve všech projektech):
//   { "verze": "1.2.0", "revize": "<commit>", "sestaveno": "<čas UTC>" }
// Commit: Cloudflare Workers Builds (WORKERS_CI_COMMIT_SHA), GitHub Actions
// (GITHUB_SHA), jinak git. Projekt manager podle něj pozná, jestli běží poslední commit.
// ───────────────────────────────────────────────────────────────
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

export function verzeWebu(env = process.env) {
  let revize = env.WORKERS_CI_COMMIT_SHA || env.GITHUB_SHA || '';
  if (!revize) {
    try { revize = execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(); } catch { /* mimo git */ }
  }
  const verze = readFileSync(new URL('../VERSION', import.meta.url), 'utf8').trim();
  return { verze, revize, sestaveno: new Date().toISOString().replace(/\.\d+Z$/, 'Z') };
}
