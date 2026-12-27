import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import { TASKS, THEMES, LANGUAGES, RULES } from '../../src/lib/grootman-demo.js';

const PAGES = ['become', 'crews', 'request', 'support', 'tasks', 'training'];
const page = (r: string) => fs.readFileSync(`src/routes/grootman/${r}/+page.svelte`, 'utf8').replace(/<!--[\s\S]*?-->/g, '');

describe('G59: the grootman pages are demos and say so', () => {
  it('nothing he types or picks can leave the page', () => {
    for (const r of PAGES) {
      expect(fs.readdirSync(`src/routes/grootman/${r}`), r).toEqual(['+page.svelte']); // no server half
      expect(page(r), r).not.toMatch(/fetch\(|localStorage|sessionStorage|indexedDB|<form|action=|goto\(/);
      expect(page(r), r).toContain('demo-chip');
    }
  });
  it('a pressed button never claims a success', () => {
    for (const r of PAGES) expect(page(r), r).not.toMatch(/\b(saved|submitted|offer sent|request sent|break mode)\b/i);
    for (const r of ['become', 'request', 'support', 'tasks', 'training']) expect(page(r), r).toMatch(/This is a demo, so/);
  });
  it('what a man in danger needs stays on /help: no number, tier or hand-off words here', () => {
    for (const r of PAGES) expect(page(r), r).not.toMatch(/tel:|\d{7,}|tier|imminent|he can't go on/i);
  });
  it('tasks are never about health (Δ014)', () => {
    expect(TASKS.length).toBeGreaterThan(3);
    expect(TASKS.join(' ')).not.toMatch(/alcohol|drink|medic|sleep|walk|diet|therapy/i);
  });
  it('the options and the cap come from the decisions on record', () => {
    expect(THEMES).toHaveLength(4);
    expect(LANGUAGES).toHaveLength(5);
    expect(RULES.join(' ')).toContain('three men at most');
  });
  it('the day the server can take an application, match or task, these pages must be connected', () => {
    const api = fs.readdirSync('src/routes/api', { recursive: true }).map(String);
    expect(api.length).toBeGreaterThan(20);
    expect(api.filter((f) => /grootman|mentor/i.test(f))).toEqual([]);
  });
});
