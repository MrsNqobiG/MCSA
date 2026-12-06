import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

/**
 * L909d (L909b gate): two Kit 3 defaults changed behaviour the build relies on.
 * 1. Kit 3 registers the service worker as an ES MODULE (forced). Older browsers that support service workers but not
 *    module workers would never get the offline crisis card, so Kit's registration is off and the layout registers a
 *    CLASSIC worker; the built worker must therefore contain no import/export.
 * 2. Kit 3 polls /_app/version.json hourly by default (Kit 2: never). CLAUDE.md §9: no polling loops.
 */
describe('Kit 3 config keeps the crisis card on classic workers and adds no polling', () => {
  const cfg = fs.readFileSync('vite.config.ts', 'utf8');
  it('Kit registration is off; a static classic script registers the worker, outside hydration (L909e)', async () => {
    expect(cfg).toMatch(/serviceWorker:\s*\{\s*register:\s*false\s*\}/);
    expect(fs.readFileSync('src/app.html', 'utf8')).toContain('<script src="/sw-register.js" async></script>');
    const reg = fs.readFileSync('static/sw-register.js', 'utf8');
    // the FIRST registration is classic (no options); a module retry exists only for Kit 3's dev server
    expect(reg).toMatch(/register\('\/service-worker\.js'\)\['catch'\]/);
    // L909i: at once, waiting for no page event (a hung stylesheet delays even DOMContentLoaded for deferred scripts)
    expect(reg.replace(/\/\*[\s\S]*?\*\//g, '')).not.toMatch(/addEventListener|readyState/);
    // and loaded before %sveltekit.head% (Kit's stylesheets and chunks), never deferred
    const html = fs.readFileSync('src/app.html', 'utf8');
    expect(html.indexOf('/sw-register.js')).toBeLessThan(html.indexOf('%sveltekit.head%'));
    // ES5 only, for the oldest browsers with service workers: no arrow functions, let/const, template literals or classes
    const code = reg.replace(/\/\*[\s\S]*?\*\//g, '');
    expect(code).not.toMatch(/=>|\blet\b|\bconst\b|`|\bclass\b/);
    // L909k: a real ES5 parse, not only a regex (catches spread, destructuring, defaults, for...of, ?.)
    const acorn = await import('acorn');
    expect(() => acorn.parse(reg, { ecmaVersion: 5, sourceType: 'script' })).not.toThrow();
    // nothing in the app bundle registers it any more
    expect(fs.readFileSync('src/routes/+layout.svelte', 'utf8')).not.toContain('serviceWorker.register');
  });
  // L909y (re-gate 5): the worker really USES the tested helpers (their unit tests alone would pass if it stopped)
  it('the worker wires the deadline helpers: the card, the budgeted pool, the carry-over and the /help fetch', () => {
    const sw = fs.readFileSync('src/service-worker.ts', 'utf8');
    expect(sw).toContain('await keepWithin(help, HELP_URL, CARD_TIMEOUT_MS, freshFetch, isCard)'); // L909ae: the card must BE the card
    expect(sw).toContain('await pool(toFetch, SHELL_PARALLEL, (a) => keep(shell, a), SHELL_BUDGET_MS)');
    expect(sw).toContain('deadline(() => carryOver(build, shell, oldShells), CARRY_TIMEOUT_MS)'); // L909ac: timed
    // L909ac/L909ad: the ONLY carryOver call carries exactly `build` (any other first argument fails)
    expect([...sw.replace(/\/\/[^\n]*/g, '').matchAll(/carryOver\(([^,]*),/g)].map((m) => m[1])).toEqual(['build']);
    // L909ac: the old-cache lookup is guarded — on any failure everything is fetched, as on a first install
    expect(sw.replace(/\/\/[^\n]*/g, '')).toMatch(/let stillMissing = new Set\(build\);\s*try \{[\s\S]*?carryOver[\s\S]*?\} catch \{/);
    expect(sw).toContain('planShellFetch(shellAssets, build, stillMissing)'); // L909aa: the behaviour is tested in sw-deadline.test.ts
    expect(sw).toContain('() => fetchWhole(HELP_URL, cached ? CARD_TIMEOUT_MS : HELP_FETCH_TIMEOUT_MS, freshFetch)');
    expect(sw).toMatch(/const keep = \(cache: Cache, url: string, ms = INSTALL_TIMEOUT_MS\) => keepWithin\(cache, url, ms\)/);
  });
  // L915 (CI on e315bce): Kit 3 writes its base tsconfig to node_modules/$app/tsconfig.json and no longer to .svelte-kit/.
  // Extending the old path built locally (a stale .svelte-kit was there) but failed every clean checkout: CI and Docker.
  it('tsconfig extends Kit 3\'s generated base, not the Kit 2 path', () => {
    const ts = JSON.parse(fs.readFileSync('tsconfig.json', 'utf8'));
    expect(ts.extends).toBe('$app/tsconfig');
  });
  it('version polling is off', () => {
    expect(cfg).toMatch(/version:\s*\{\s*pollInterval:\s*0\s*\}/);
  });
  it('the service worker answers /_app/version.json itself (the focus/visibility checks use no data)', () => {
    const sw = fs.readFileSync('src/service-worker.ts', 'utf8');
    // L909f: only while no newer worker is pending (its version would be stale), and with the worker's own policy headers
    expect(sw).toMatch(/url\.pathname === '\/_app\/version\.json' && !self\.registration\.installing && !self\.registration\.waiting/);
    expect(sw).toMatch(/JSON\.stringify\(\{ version \}\)[^\n]*\.\.\.PLAIN_HEADERS/);
  });
  // L909s: in CI the build MUST be present (it is built before vitest), or the worker checks below would silently not run
  it.runIf(Boolean(process.env.CI))('CI: the production worker exists, so the built-worker checks run', () => {
    expect(fs.existsSync(path.join('build', 'client', 'service-worker.js'))).toBe(true);
  });
  // only when a production build is present (CI builds before vitest runs)
  const sw = path.join('build', 'client', 'service-worker.js');
  // L909h (operator, 30 Nov: worker floor "ES2017: Chrome 55+"): the built worker must PARSE as an ES2017 classic script
  // (acorn is in the tree through svelte), and define globalThis before Kit's prelude uses it (Chrome 55-70 lack it)
  it.runIf(fs.existsSync(sw))('the built worker parses as an ES2017 classic script and defines globalThis first', async () => {
    const acorn = await import('acorn');
    const text = fs.readFileSync(sw, 'utf8');
    expect(() => acorn.parse(text, { ecmaVersion: 2017, sourceType: 'script' })).not.toThrow();
    expect(text.indexOf('self.globalThis=self')).toBeGreaterThanOrEqual(0);
    expect(text.indexOf('self.globalThis=self')).toBeLessThan(text.indexOf('globalThis.__sveltekit'));
    expect(text).not.toMatch(/\bimport\s*\.\s*meta\b|\bimport\s*\(/); // a classic worker cannot use these
  });
  // L909l: the floor is a RUNTIME floor. APIs above Chrome 55 / Firefox 52 / Safari 11.1 must not be called by the worker
  // (syntax is checked by the ES2017 parse above). AbortController is allowed only behind a typeof guard.
  it.runIf(fs.existsSync(sw))('the built worker calls no API above the operator floor (Chrome 55+, Firefox 52+, Safari 11.1+)', () => {
    const text = fs.readFileSync(sw, 'utf8');
    const ABOVE = [/\ballSettled\b/, /\bfromEntries\b/, /\.flat\(/, /\.flatMap\(/, /\.matchAll\(/, /\.finally\(/, /\breplaceAll\(/, /\bstructuredClone\b/, /\bqueueMicrotask\b/, /\.any\(/, /\bBigInt\b/, /\.padStart\(/, /\.padEnd\(/, /\.trimStart\(/, /\.trimEnd\(/, /\.at\(/] // L909s: + Chrome 57/66/92 APIs;
    expect(ABOVE.filter((re) => re.test(text)).map(String)).toEqual([]);
    const uses = (text.match(/new AbortController\b/g) ?? []).length;
    const guards = (text.match(/typeof AbortController\b/g) ?? []).length;
    expect(uses, 'every AbortController is behind a typeof guard').toBeLessThanOrEqual(guards);
  });
  it.runIf(fs.existsSync(sw))('the built worker is a classic script: no import or export statement', () => {
    const text = fs.readFileSync(sw, 'utf8');
    expect(text).not.toMatch(/(^|[;}\s])import\s*[\w{*'"`]|(^|[;}\s])export\s*[\w{*]/m);
  });
  it.runIf(fs.existsSync(path.join('build', 'client', '_app', 'immutable')))('the built client starts no version.json timer', () => {
    const dir = path.join('build', 'client', '_app', 'immutable');
    const files: string[] = [];
    const walk = (d: string) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else if (p.endsWith('.js')) files.push(p); } };
    walk(dir);
    const withCheck = files.map((f) => fs.readFileSync(f, 'utf8')).filter((t) => t.includes('_app/version.json'));
    expect(withCheck.length).toBeGreaterThan(0); // not vacuous: Kit's checker is in the build
    for (const t of withCheck) expect(t).not.toMatch(/setTimeout\([\w.$]*\.check\s*,\s*[\w$]+\)/);
  });
});
