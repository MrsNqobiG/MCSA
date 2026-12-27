import { describe, it, expect } from 'vitest';
import fs from 'node:fs';

/** G61: the operator kept json-render for choosing between layouts, outside the app. It must never reach a phone. */
describe('G61: the variations tool stays out of the app', () => {
  it('the app neither depends on it nor imports it', () => {
    expect(fs.readFileSync('package.json', 'utf8')).not.toContain('json-render');
    const src = fs.readdirSync('src', { recursive: true }).map(String).filter((f) => /\.(svelte|ts|js)$/.test(f));
    expect(src.length).toBeGreaterThan(200);
    expect(src.filter((f) => /json-render|tools\/variations/.test(fs.readFileSync(`src/${f}`, 'utf8')))).toEqual([]);
  });
  it('its versions are exact', () => {
    const deps = JSON.parse(fs.readFileSync('tools/variations/package.json', 'utf8')).devDependencies as Record<string, string>;
    for (const [n, v] of Object.entries(deps)) expect(v, n).toMatch(/^\d+\.\d+\.\d+$/);
  });
  it('the professional demo pages send and keep nothing', () => {
    for (const r of ['prepare', 'questions', 'task']) {
      expect(fs.readFileSync(`src/routes/expert/${r}/+page.svelte`, 'utf8'), r).not.toMatch(/fetch\(|localStorage|sessionStorage|<form|action=/);
      expect(fs.readFileSync(`src/routes/expert/${r}/+page.server.ts`, 'utf8'), r).not.toMatch(/actions|getPool|bookings/);
    }
  });
});
