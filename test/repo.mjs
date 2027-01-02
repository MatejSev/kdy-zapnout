// ───────────────────────────────────────────────────────────────
// repo.mjs — pravidla repozitáře (docs/REPO-STANDARD.md)
//
// Stejné kontroly jako tests/test_repo.py ve fotbal-ai a akcni-kuchar,
// jen v JavaScriptu (projekt nemá Python): jedna verze všude, záznam
// v CHANGELOG, akce GitHubu připnuté na commit a s minimem oprávnění,
// žádné tajné soubory v repozitáři.     Spuštění: npm run test:repo
// ───────────────────────────────────────────────────────────────
import assert from 'node:assert';
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const cti = (f) => readFileSync(join(ROOT, f), 'utf8');
const VERSION = cti('VERSION').trim();

let ok = 0, chyby = 0;
const t = (nazev, fn) => {
  try { fn(); console.log(`  ✓ ${nazev}`); ok++; } catch (e) { console.log(`  ✗ ${nazev}\n      ${e.message}`); chyby++; }
};

function souboryVGitu() {
  try {
    const out = execFileSync('git', ['ls-files'], { cwd: ROOT, encoding: 'utf8' });
    if (out.trim()) return out.trim().split('\n');
  } catch { /* mimo git */ }
  const skip = new Set(['.git', 'node_modules', 'dist', '.wrangler', '.venv']);
  const vse = [];
  const projdi = (d) => {
    for (const n of readdirSync(d)) {
      if (skip.has(n)) continue;
      const p = join(d, n);
      if (statSync(p).isDirectory()) projdi(p); else vse.push(relative(ROOT, p));
    }
  };
  projdi(ROOT);
  return vse;
}

console.log('\nspolečná pravidla:');
t('VERSION je MAJOR.MINOR.PATCH', () => assert.match(VERSION, /^\d+\.\d+\.\d+$/));
t('verze je všude stejná', () => {
  assert.strictEqual(JSON.parse(cti('package.json')).version, VERSION, 'package.json ≠ VERSION (scripts/release.py)');
  const lock = JSON.parse(cti('package-lock.json'));
  assert.strictEqual(lock.version, VERSION, 'package-lock.json ≠ VERSION');
  assert.strictEqual(lock.packages[''].version, VERSION, 'package-lock.json (packages[""]) ≠ VERSION');
});
t('CHANGELOG má [Nevydáno] a záznam verze', () => {
  const c = cti('CHANGELOG.md');
  assert.ok(c.includes('## [Nevydáno]'), 'chybí sekce [Nevydáno]');
  assert.ok(c.includes(`## [${VERSION}]`), `chybí záznam pro ${VERSION}`);
});
t('povinné soubory standardu', () => {
  for (const f of ['README.md', 'CHANGELOG.md', 'CONTRIBUTING.md', 'SECURITY.md', 'VERSION', 'Makefile', 'package-lock.json',
    '.editorconfig', '.gitattributes', '.gitignore', '.pre-commit-config.yaml', '.gitleaks.toml', '.python-version', '.nvmrc',
    '.github/CODEOWNERS', '.github/dependabot.yml', '.github/pull_request_template.md', '.github/zizmor.yml',
    '.github/workflows/ci.yml', '.github/workflows/security.yml', '.github/workflows/release.yml', '.github/workflows/uptime.yml',
    'docs/README.md', 'docs/ARCHITECTURE.md', 'docs/DEVELOPMENT.md', 'docs/RUNBOOK.md', 'docs/REPO-STANDARD.md',
    'docs/POSTUP.md', 'docs/PROJEKT.md', 'docs/adr/README.md', 'scripts/release.py', 'scripts/healthcheck.py']) {
    assert.ok(existsSync(join(ROOT, f)), `chybí ${f}`);
  }
});

const workflowy = readdirSync(join(ROOT, '.github/workflows')).filter((f) => f.endsWith('.yml'));
for (const wf of workflowy) {
  t(`workflow ${wf}: minimální oprávnění, časové limity, akce na SHA`, () => {
    const text = cti(`.github/workflows/${wf}`);
    const spec = parse(text);
    assert.ok('permissions' in spec, 'chybí výchozí permissions');
    for (const [jmeno, job] of Object.entries(spec.jobs)) {
      if (job.uses) continue;                                   // volání jiného workflow
      assert.ok('timeout-minutes' in job, `job ${jmeno}: chybí timeout-minutes`);
      for (const krok of job.steps || []) {
        if ((krok.uses || '').startsWith('actions/checkout')) {
          assert.ok(krok.with && 'persist-credentials' in krok.with, `job ${jmeno}: checkout bez persist-credentials`);
        }
      }
    }
    for (const [, ref] of text.matchAll(/uses:\s*([^\s#]+)/g)) {
      if (ref.startsWith('./')) continue;
      assert.match(ref, /@[0-9a-f]{40}$/, `${ref}: akce musí být připnutá na celý SHA commitu`);
    }
  });
}

t('v gitu nejsou tajné ani datové soubory', () => {
  const spatne = /(^|\/)(\.env(\.[\w-]+)?|\.dev\.vars|config\.ini|.*\.(pem|key|p12|pfx|sqlite|db)|id_(rsa|ed25519))$/;
  const nalez = souboryVGitu().filter((f) => spatne.test(f) && !/\.example$/.test(f));
  assert.deepStrictEqual(nalez, []);
});

const yamlSoubor = (f) => parse(cti(f));
t('Dependabot: jen minor/patch, hlavní verze ručně', () => {
  for (const u of yamlSoubor('.github/dependabot.yml').updates) {
    if (u['package-ecosystem'] === 'github-actions') continue;
    const ign = (u.ignore || []).find((i) => i['dependency-name'] === '*');
    assert.ok(ign && ign['update-types'].includes('version-update:semver-major'), `${u['package-ecosystem']}: chybí ignore hlavních verzí`);
  }
});
t('CI: Dependabot PR se sloučí samo až po zelených testech', () => {
  const job = yamlSoubor('.github/workflows/ci.yml').jobs.automerge;
  assert.ok(job.if.includes("github.event.pull_request.user.login == 'dependabot[bot]'"));
  for (const j of ['lint', 'test', 'e2e']) assert.ok(job.needs.includes(j), `automerge musí čekat na ${j}`);
});
t('uptime.yml jen ručně (průběžně hlídá Projekt manager)', () => {
  assert.ok(!('schedule' in yamlSoubor('.github/workflows/uptime.yml').on));
});
t('volané workflowy nežádají víc práv, než dostanou (jinak startup_failure)', () => {
  const rank = { none: 0, read: 1, write: 2 };
  for (const f of readdirSync(join(ROOT, '.github/workflows'))) {
    for (const [jmeno, job] of Object.entries(yamlSoubor(`.github/workflows/${f}`).jobs || {})) {
      if (!String(job.uses || '').startsWith('./.github/workflows/')) continue;
      const dano = job.permissions || {};
      for (const [cj, cjob] of Object.entries(yamlSoubor(job.uses.slice(2)).jobs || {})) {
        for (const [scope, uroven] of Object.entries(cjob.permissions || {})) {
          assert.ok(rank[dano[scope] || 'none'] >= rank[uroven], `${f}:${jmeno} → ${job.uses} job ${cj} chce ${scope}: ${uroven}`);
        }
      }
    }
  }
});
t('gitleaks smí číst PR', () => {
  assert.strictEqual(yamlSoubor('.github/workflows/security.yml').jobs.secrets.permissions['pull-requests'], 'read');
});

console.log('\nprojekt kdy-zapnout:');
t('wrangler.jsonc: Worker obsluhuje jen data/latest.json a /api/*, web je statický', () => {
  const w = cti('wrangler.jsonc');
  assert.match(w, /"main":\s*"src\/worker\.js"/);
  assert.match(w, /"directory":\s*"\.\/dist"/);
  assert.match(w, /"run_worker_first":\s*\[\s*"\/data\/latest\.json",\s*"\/api\/\*"\s*\]/);
  // zástupné ID KV by rozbilo nasazení: buď zakomentované, nebo skutečné ID z Cloudflaru
  const aktivni = w.split('\n').filter((r) => !r.trim().startsWith('//')).join('\n');
  assert.ok(!aktivni.includes('SEM_ID_Z_CLOUDFLARU'), 'kv_namespaces: doplň skutečné ID z Cloudflaru (docs/NASTAVENI.md C.7)');
});
t('soukromý klíč VAPID není v repozitáři', () => {
  assert.match(cti('src/nastaveni.js'), /export const PUSH_KLIC = "[A-Za-z0-9_-]*";/);
  assert.ok(!/VAPID_SOUKROMY\s*[=:]\s*["']?[A-Za-z0-9_-]{30,}/.test(cti('wrangler.jsonc')), 'tajemství patří do Cloudflare, ne do wrangler.jsonc');
});
t('závislosti jen z npm registru se zámkem', () => {
  const lock = JSON.parse(cti('package-lock.json'));
  const cizi = Object.entries(lock.packages).filter(([k, v]) => k && v.resolved && !v.resolved.startsWith('https://registry.npmjs.org/'));
  assert.deepStrictEqual(cizi.map(([k]) => k), []);
});

t('web.yml: sběr i kontrola běží nad aktuálním main a uložení dat přežije souběžný commit', () => {
  const w = cti('.github/workflows/web.yml');
  const checkouty = [...w.matchAll(/uses: actions\/checkout@[^\n]+\n\s+with:\n((?:\s+[^\n]+\n){1,4})/g)].map((m) => m[1]);
  assert.ok(checkouty.length >= 2 && checkouty.every((c) => /ref: main/.test(c)),
    'checkout v web.yml potřebuje ref: main (jinak Re-run starého běhu pracuje se starým kódem)');
  assert.match(w, /git pull --rebase --autostash -X theirs origin main/, 'uložení dat: při konfliktu vyhrává nasbíraná verze');
  assert.match(w, /for pokus in 1 2 3/, 'uložení dat: opakované pokusy');
});

console.log(`\n${ok} kontrol prošlo${chyby ? `, ${chyby} selhalo` : ''}`);
process.exit(chyby ? 1 : 0);
