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

  it('says "blocked" only when the server did it, "waits" when it is kept, and what is known otherwise', () => {
    expect(blockOutcome('done', '').state).toBe('blocked');
    expect(blockOutcome('waits', 'offline').state).toBe('waits');
    expect(blockOutcome('waits', 'offline').line).not.toMatch(/^Blocked/);
    expect(blockOutcome('refused', 'signed_out').state).toBe('signed_out');
    expect(blockOutcome('refused', 'not_found').state).toBe('not_found');
    for (const why of ['signed_out', 'other_man', 'not_found', 'error']) expect(blockOutcome('refused', why).line).toMatch(/nothing was changed/i);
    expect(blockOutcome('unkept', 'offline').line).toMatch(/can't say/); // no answer and not kept: nothing is claimed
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

  it('says "sent" only when the server has it', () => {
    expect(reportOutcome('done', '').state).toBe('sent');
    expect(reportOutcome('done', '', { already: true }).line).toMatch(/^Already reported, thanks/);
    expect(reportOutcome('waits', 'offline').state).toBe('waits');
    expect(reportOutcome('waits', 'rate_limited').line).toMatch(/goes later/);
    expect(reportOutcome('refused', 'signed_out').state).toBe('signed_out');
    expect(reportOutcome('refused', 'not_found').state).toBe('not_found');
    for (const why of ['signed_out', 'other_man', 'not_found', 'error']) expect(reportOutcome('refused', why).line).toMatch(/nothing was sent/i);
  });
});

describe('Batch 08 part 2 screens: static guards (string checks, not behaviour evidence)', () => {
  it('the block page and report sheet call the real endpoints with a timeout; /worried stays plain and never reaches the reports', () => {
    const block = fs.readFileSync('src/routes/safety/block/+page.svelte', 'utf8');
    expect(block).toContain('actSafe(fetch,'); // F30: the one road for a block (message-store.ts; send() has the timeout)
    expect(block).not.toMatch(/localStorage|sessionStorage/);
    expect(block.indexOf('<HelpLink')).toBeLessThan(block.indexOf('<LookPage>'));

    const sheet = fs.readFileSync('src/lib/components/ReportSheet.svelte', 'utf8');
    expect(sheet).toContain('fileReport(fetch,');
    const road = fs.readFileSync('src/lib/message-store.ts', 'utf8');
    expect(road).toContain("send(f, 'POST', '/api/reports'");
    expect(road).toContain("send(f, 'POST', '/api/dm', { block:");
    expect(fs.readFileSync('src/lib/recovered-client.ts', 'utf8')).toContain('AbortSignal.timeout(TIMEOUT_MS)');

    const worried = fs.readFileSync('src/routes/worried/+page.svelte', 'utf8').replace(/<!--[\s\S]*?-->/g, '');
    expect(worried).toContain('data-plain=""');
    expect(worried).not.toMatch(/fetch\(|LookPage|look\/kit|localStorage|private-store|waiting-list/); // 25 Dec: it sends now; his words stay off the phone
    expect(worried).toContain('<PlainNumbersBlock');
    expect(fs.readFileSync('src/routes/worried/+page.server.ts', 'utf8')).not.toMatch(/reports/);
    expect(worried.indexOf('<HelpLink')).toBeLessThan(worried.indexOf('<main'));
    for (const src of [block, sheet, worried]) {
      expect(src).not.toContain('{@html');
      expect(src).not.toMatch(/#[0-9a-fA-F]{3,8}\b|tel:|wa\.me|console\./);
    }
  });
});
