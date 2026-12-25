// Batch 08 part 2, reviewed 19 Dec 2026: behaviour tests for src/lib/safety-tools.js — the helpers behind the REAL
// block (N10, POST /api/dm) and the REAL report sheet (N9/MS-15, POST /api/reports). The rule under test: the screen
// says "blocked"/"sent" only when the server answered ok; every other answer says nothing changed.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import {
  REPORT_CATEGORIES,
  REPORT_REASON_MAX,
  blockOutcome,
  buildReportReason,
  cleanBlockHandle,
  reportOutcome
} from '../../src/lib/safety-tools.js';

describe('N10 block helpers', () => {
  it('accepts only handle-shaped input from the address bar', () => {
    expect(cleanBlockHandle(' @Member003_demo ')).toBe('Member003_demo');
    expect(cleanBlockHandle('ab')).toBeNull();
    expect(cleanBlockHandle('x'.repeat(25))).toBeNull();
    expect(cleanBlockHandle('<script>')).toBeNull();
    expect(cleanBlockHandle(null)).toBeNull();
  });

  it('reports "blocked" only for a 200 with ok:true, and says nothing changed otherwise', () => {
    expect(blockOutcome(200, { ok: true, blocked: true }).state).toBe('blocked');
    expect(blockOutcome(200, { ok: false }).state).toBe('failed');
    expect(blockOutcome(401, { ok: false, reason: 'signed_out' }).state).toBe('signed_out');
    expect(blockOutcome(400, { ok: false, reason: 'not_found' }).state).toBe('not_found');
    expect(blockOutcome(429, { ok: false, reason: 'rate_limited' }).state).toBe('failed');
    expect(blockOutcome(500, null).state).toBe('failed');
    expect(blockOutcome(null, null).state).toBe('failed');
    for (const [s, b] of [[401, null], [404, null], [500, null], [null, null]] as const) {
      expect(blockOutcome(s, b).line).toMatch(/nothing was changed/i);
    }
  });
});

describe('N9 report helpers', () => {
  it('builds the reason from a known rule plus his note, inside the server limit', () => {
    expect(buildReportReason('spam_or_scam', '')).toBe('Spam, selling, or scam');
    expect(buildReportReason('harassment', '  keeps mocking him ')).toBe('Harassment, bullying, or shaming — keeps mocking him');
    expect(buildReportReason('harassment', 'x'.repeat(1000))!.length).toBe(REPORT_REASON_MAX);
    expect(buildReportReason('worried_safety', 'he is not ok')).toBeNull(); // a worry is never a report
    expect(buildReportReason(undefined, 'note')).toBeNull();
    expect(REPORT_CATEGORIES.map((c) => c.id)).not.toContain('worried_safety');
  });

  it('reports "sent" only for a 200 with ok:true', () => {
    expect(reportOutcome(200, { ok: true }).state).toBe('sent');
    expect(reportOutcome(200, {}).state).toBe('failed');
    expect(reportOutcome(401, null).state).toBe('signed_out');
    expect(reportOutcome(404, { ok: false, reason: 'not_found' }).state).toBe('not_found');
    expect(reportOutcome(429, null).state).toBe('rate_limited');
    expect(reportOutcome(null, null).line).toMatch(/nothing was sent/i);
  });
});

describe('Batch 08 part 2 screens: static guards (string checks, not behaviour evidence)', () => {
  it('the block page and report sheet call the real endpoints with a timeout; /worried sends nothing and stays plain', () => {
    const block = fs.readFileSync('src/routes/safety/block/+page.svelte', 'utf8');
    expect(block).toContain("fetch('/api/dm'");
    expect(block).toContain('AbortController');
    expect(block).not.toMatch(/localStorage|sessionStorage/);
    expect(block.indexOf('<HelpLink')).toBeLessThan(block.indexOf('<LookPage>'));

    const sheet = fs.readFileSync('src/lib/components/ReportSheet.svelte', 'utf8');
    expect(sheet).toContain("fetch('/api/reports'");
    expect(sheet).toContain('AbortController');

    const worried = fs.readFileSync('src/routes/worried/+page.svelte', 'utf8').replace(/<!--[\s\S]*?-->/g, '');
    expect(worried).toContain('data-plain=""');
    expect(worried).not.toMatch(/fetch\(|<form|LookPage|look\/kit|PlainNumbersBlock/);
    expect(worried).toContain('href="/help"');
    expect(worried.indexOf('<HelpLink')).toBeLessThan(worried.indexOf('<main'));
    for (const src of [block, sheet, worried]) {
      expect(src).not.toContain('{@html');
      expect(src).not.toMatch(/#[0-9a-fA-F]{3,8}\b|tel:|wa\.me|console\./);
    }
  });
});
