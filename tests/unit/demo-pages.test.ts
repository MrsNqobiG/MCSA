import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import { openDemo, type Block, type DemoSet } from '../../src/lib/server/demo-pages';

/** G65: the demo screens. They must say they are demos, send nothing, and never carry a number a man could call. */
const ROLES = ['expert', 'moderator', 'admin', 'grootman', 'men'];
const sets = ROLES.map((r) => JSON.parse(fs.readFileSync(`config/${r}-demo.v0.json`, 'utf8')) as DemoSet);
const every = sets.flatMap((s) => Object.entries(s.pages).map(([slug, p]) => ({ s, slug, p, at: `${s.base}/${slug}` })));
const words = (b: Block) => [b.h, b.quote, b.field, ...(b.text ?? []), ...(b.list ?? []), ...(b.choices ?? []), ...(b.many ?? []), ...(b.ticks ?? []), ...(b.rows ?? []).flat()];

describe('G65: demo screens', () => {
  it('each one has a code, a group, and at least one part; a button always answers that this is a demo', () => {
    expect(every.length).toBeGreaterThan(30);
    for (const { p, at } of every) {
      expect(p.code, at).toMatch(/^[A-Z]+-?[A-Z]?\d+$/);
      expect(p.group && p.title && p.lede && p.blocks.length, at).toBeTruthy();
      expect(Boolean(p.act), at).toBe(Boolean(p.after));
      if (p.after) expect(p.after, at).toMatch(/^This is a demo, so .+\.$/);
      if (p.blocks.some((b) => b.choices || b.field || b.many || b.ticks)) expect(p.act, `${at}: something to fill in, and no button that says nothing was kept`).toBeTruthy();
    }
  });
  it('a page never repeats a heading, a row, a line or an option (the page is drawn by them)', () => {
    for (const { p, at } of every) for (const l of [p.blocks.map((b) => b.h), p.notes ?? [], ...p.blocks.flatMap((b) => [(b.rows ?? []).map((r) => r[0]), b.text ?? [], b.list ?? [], b.choices ?? [], b.many ?? [], b.ticks ?? []])]) expect(new Set(l).size, at).toBe(l.length);
  });
  it('every link goes to a page in the same set, and the way out to a page that exists', () => {
    for (const { s, p, at } of every) if (p.link) expect(Object.hasOwn(s.pages, p.link[0]), `${at} → ${p.link[0]}`).toBe(true);
    for (const s of sets) expect(fs.existsSync(`src/routes${s.home[0]}/+page.svelte`), s.home[0]).toBe(true);
  });
  it('no number to call, no internal code, no "OPEN", no "accredited" claim', () => {
    for (const { p, at } of every) {
      const text = [p.title, p.lede, p.act, p.after, ...(p.notes ?? []), ...p.blocks.flatMap(words)].filter(Boolean).join('\n');
      expect(text.match(/\d[\d ]{4,}\d/g), at).toBeNull();
      expect(text.match(/\b(OPEN|UNSIGNED|TODO)\b|\b[A-Z]{1,2}-\d{2}\b|⟦|Δ/g), at).toBeNull();
      expect(text.replace(/isn.t accredited/g, ''), at).not.toMatch(/accredited/i);
      expect(text, at).not.toMatch(/\bphone number\b.*field/i);
    }
  });
  it('the page that draws them sends nothing and keeps nothing', () => {
    expect(fs.readFileSync('src/lib/demo/DemoScreen.svelte', 'utf8')).not.toMatch(/fetch\(|localStorage|sessionStorage|indexedDB|<form|action=|\{@html/);
    const routes = fs.globSync('src/routes/**/demo{,s}/**/+page*').concat(fs.globSync('src/routes/demo/**/+page*')).filter((f) => !/admin.demo.\+page/.test(f)); // that one is the real demo switch (AD-16)
    expect(new Set(routes).size).toBe(ROLES.length * 2);
    for (const f of routes) expect(fs.readFileSync(f, 'utf8'), f).not.toMatch(/actions|getPool|fetch\(/);
  });
  it('G103: a tracker row that says "demo" at a demo page really has one; and the last five are built', () => {
    const rows = JSON.parse(fs.readFileSync('config/screens-612.v0.json', 'utf8')).entries as Record<string, { status: string; evidence?: string }>;
    const at = new Map(every.map((e) => [e.at, e.p.code])); // two entries may share a page (X-36 and MD-02)
    let seen = 0;
    for (const [code, r] of Object.entries(rows)) {
      const url = r.status === 'demo' && /^(\/(?:\w+\/)?demos?\/[\w-]+)/.exec(r.evidence ?? '')?.[1];
      if (!url) continue;
      seen++;
      expect(at.has(url), `${code} → ${url}`).toBe(true);
    }
    expect(seen).toBeGreaterThan(30);
    for (const code of ['BM-17', 'BM-18', 'BM-43', 'RS-06']) expect([...at.values()], code).toContain(code);
  });
  it('G104: the admin demos leave /admin/demo free: the real demo switch (AD-16) lives there, and the app builds with both without a word', () => {
    expect(sets.map((s) => s.base)).not.toContain('/admin/demo');
    for (const s of sets) expect(fs.existsSync(`src/routes${s.base}/[[page]]/+page.svelte`), s.base).toBe(true);
    expect(fs.readFileSync('src/routes/admin/+page.svelte', 'utf8')).toContain("href: '/admin/demos', title: 'Pages to try'");
  });
  it('with no page named it lists them all, and an unknown name is not found', () => {
    for (const s of sets) {
      const { groups, page } = openDemo(s, undefined);
      expect(page).toBeUndefined();
      expect((groups ?? []).flatMap(([, l]) => l.map(([slug]) => slug)).sort()).toEqual(Object.keys(s.pages).sort());
      for (const bad of ['nope', 'constructor', '__proto__']) expect(() => openDemo(s, bad)).toThrow();
    }
  });
});
