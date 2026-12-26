import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import info from '../../config/public-info.v0.json';
import retention from '../../config/retention.v0.json';
import firesides from '../../config/firesides.v0.json';
import { load as faq } from '../../src/routes/public/faq/+page.server';
import { load as glossary } from '../../src/routes/public/glossary/+page.server';
import { load as rules } from '../../src/routes/public/guidelines/+page.server';

const all = [...info.faq, ...info.glossary] as { title: string; text: string; proof: string; href?: string; link?: string }[];

describe('G44: the public pages say only what the app can prove', () => {
  it('every answer names a proof that exists, and none of it reaches the browser', () => {
    for (const a of all) expect(fs.existsSync(a.proof), `${a.title}: ${a.proof}`).toBe(true);
    for (const a of all) expect(!!a.href, a.title).toBe(!!a.link);
    expect(JSON.stringify([faq(), glossary()])).not.toMatch(/proof|UNREVIEWED|\.ts"/);
  });

  it('claims the app cannot back stay out: money, sponsors, verified numbers, mentors, invented counts', () => {
    const text = all.map((a) => `${a.title} ${a.text}`).join(' ');
    expect(text).not.toMatch(/\bfree\b|sponsor|verified|grootman|mentor|His Net|\bR\d|Δ|§/i);
    expect(text, 'no number a man could dial').not.toMatch(/\d{3}/);
  });

  it('the deletion answer uses the real waiting time', () => {
    expect(info.faq.find((a) => a.title.includes('delete'))!.text).toContain(`after ${retention.deletionGraceDays} days`);
  });

  it('the house rules are the list the rooms use', () => {
    expect(rules().rules).toBe(firesides.houseRules);
  });

  it('MS-26 never asks the phone for permission while nothing can be sent', () => {
    expect(fs.readFileSync('src/routes/messages/notifications-ask/+page.svelte', 'utf8')).not.toContain('requestPermission');
  });
});
