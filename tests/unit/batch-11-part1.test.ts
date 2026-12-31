// Settings pages kept from Gemini batches 10-11 after review (19 Dec 2026): N35, N41, ST-04, N113.
// These are source guards plus copy-against-server consistency checks. They are NOT behaviour evidence for the pages;
// the behaviour evidence is tests/e2e/settings-batch-11-part1.spec.ts.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import cfg from '../../config/settings-account.v0.json';

const KEPT = [
  ['src/routes/settings/download-data/+page.svelte', 'N35'],
  ['src/routes/settings/about/+page.svelte', 'N41'],
  ['src/routes/settings/language/+page.svelte', 'ST-04'],
  ['src/routes/settings/phone-mode/+page.svelte', 'N113']
] as const;

describe('kept settings pages (batches 10-11, reviewed)', () => {
  it('N35 copy matches the real export route: 5 downloads an hour, signed-in only, no fake re-confirm', () => {
    const route = fs.readFileSync('src/routes/api/me/export/+server.ts', 'utf8');
    expect(route).toMatch(/limited\(`export:\$\{locals\.session\.accountId\}`, 5, 60 \* 60 \* 1000\)/);
    expect(cfg.n35.limit).toContain('5 times an hour');
    const page = fs.readFileSync('src/routes/settings/download-data/+page.svelte', 'utf8');
    expect(page).toContain("fetch('/api/me/export', { ...init, method: 'POST'"); // SG3: with his passphrase, never in the address
    expect(page).not.toMatch(/(local|session)Storage/);
    expect(page).toMatch(/new AbortController\(\)[\s\S]*setTimeout\(\(\) => ctrl\.abort\(\)/);
    expect(page).not.toMatch(/passkeyConfirmed|re-confirm with passkey/i);
    expect(page).toMatch(/disabled=\{!mounted/); // early-tap guard
  });

  it('the two places that offer his data say that parts are left out, never "everything" (fifteenth review of L949)', () => {
    const file = JSON.parse(fs.readFileSync('config/settings-account.v0.json', 'utf8')).n35.what as string, row = JSON.parse(fs.readFileSync('config/copy-overrides.v0.json', 'utf8')).additions.privacyDownload.value as string;
    for (const words of [file, row]) { expect(words).toMatch(/left out/i); expect(words).not.toMatch(/everything/i); }
    expect(fs.readFileSync('src/lib/screens/PrivacyScreen.svelte', 'utf8')).toContain('{copyOverrides.additions.privacyDownload.value}');
  });
  it('N41 invents no company facts and links only to screens that exist', () => {
    const text = JSON.stringify(cfg.n41);
    expect(text).not.toMatch(/\(Pty\) Ltd|NPC/); // no unsourced company form
    expect(cfg._refs['n41.companyDetails']).toContain('⟦NEEDS-SOURCE');
    expect(cfg._refs['n41.infoOfficerLine']).toContain('⟦NEEDS-SOURCE');
    expect(cfg.n41.companyDetails).toContain('not here yet');
    expect(fs.readFileSync('docs/converted/MCSA-Business-Audit.md', 'utf8')).toContain('user data never sold');
    const page = fs.readFileSync('src/routes/settings/about/+page.svelte', 'utf8');
    for (const href of page.matchAll(/href="(\/[^"?]*)/g)) {
      const p = href[1];
      if (p === '/') continue;
      expect(fs.existsSync(`src/routes${p}`) && fs.readdirSync(`src/routes${p}`).some((f) => f.startsWith('+page') || f === '+server.ts'), p).toBe(true);
    }
  });

  it('ST-04 and N113 use the app\'s own stored choices, not keys nothing reads', () => {
    const lang = fs.readFileSync('src/routes/settings/language/+page.svelte', 'utf8');
    expect(lang).toContain("'mcsa.lang'");
    expect(fs.readFileSync('src/lib/mockup-runtime/wire.js', 'utf8')).toContain("const LANG_KEY = 'mcsa.lang'");
    const mode = fs.readFileSync('src/routes/settings/phone-mode/+page.svelte', 'utf8');
    expect(mode).toContain("from '$lib/look/mode.svelte.js'");
    const script = mode.slice(mode.indexOf('<script'), mode.indexOf('</script>'));
    expect(script).not.toMatch(/localStorage|mcsa\.phone-mode/);
  });

  it('every kept page: HelpLink first and outside main, screen code, tokens only, no typed numbers or logging', () => {
    for (const [file, code] of KEPT) {
      const src = fs.readFileSync(file, 'utf8');
      expect(src.indexOf('<HelpLink'), file).toBeGreaterThan(-1);
      expect(src.indexOf('<HelpLink'), file).toBeLessThan(src.indexOf('<main'));
      expect(src, file).toContain(`data-screen-code="${code}"`);
      expect(src, file).not.toContain('{@html');
      expect(src, file).not.toMatch(/innerHTML|localStorage\.clear|sessionStorage/);
      expect(src, file).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba?\(|gradient|blur\(/);
      expect(src, file).not.toMatch(/tel:|wa\.me|\d{7,}/);
      expect(src, file).not.toMatch(/console\./);
      const style = src.slice(src.indexOf('<style>'), src.indexOf('</style>'));
      for (const m of style.matchAll(/font(?:-size)?\s*:\s*([^;}]*)/g)) {
        if (/\d+(\.\d+)?px/.test(m[1])) expect(m[1], `${file}: ${m[0]}`).toMatch(/calc\([^)]*px \* var\(--lk-a\)/);
      }
    }
  });
});
