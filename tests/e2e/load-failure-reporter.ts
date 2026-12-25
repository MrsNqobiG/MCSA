import fs from 'node:fs';
import path from 'node:path';
import type { Reporter, TestCase, TestResult } from '@playwright/test/reporter';

/**
 * L739: PR 24's Firefox job failed once with "page.goto: <unknown error>" and left nothing to explain it. When a page load
 * fails, this prints what the test server saw and what Firefox itself logged in the 75 seconds before the failure (a hung load
 * can take 60). It changes no result and retries nothing. Synthetic data only; and still no query, body, header or cookie.
 */
export const LOAD_FAILED = /page\.(goto|reload|goBack|goForward|waitForURL|waitForLoadState)\b|page\.evaluate: Test timeout|waiting for (event "load"|navigation)|NS_ERROR|<unknown error>/;
const BEFORE_MS = 75_000, AFTER_MS = 2_000, MOST = 60;
const timeOf = (l: string) => { const m = l.match(/^(\d{4}-\d\d-\d\d)[T ](\d\d:\d\d:\d\d\.\d{3})/); return m ? Date.parse(`${m[1]}T${m[2]}Z`) : NaN; };

// Firefox writes a network code as a decimal number (2152398868); the lists of codes are in hex (0x804b0014 = connection reset)
const cut = (l: string) => l.replace(/\?[^\s\])'"]*/g, '?…').replace(/\bstatus=(\d{10})\b/g, (_, n) => `status=0x${Number(n).toString(16)}`).slice(0, 260);
// Not failures: 0x804b0003 is an ordinary redirect, and chrome://, moz-extension:// are Firefox's own pages (44 of 45 codes in the CI trial)
const NOISE = /\bstatus=(2152398851|0x804b0003)\b|\((documentchannel:)?(chrome|moz-extension):/;
/** The lines of a log whose own UTC time falls in the window, newest last. A line with no time is left out. */
export function linesAround(text: string, end: number, keep: RegExp = /./): string[] {
  return text.split('\n').filter((l) => {
    const t = timeOf(l);
    return t >= end - BEFORE_MS && t <= end + AFTER_MS && keep.test(l) && !NOISE.test(l);
  }).slice(-MOST).map(cut);
}

/** F64: on a busy run the last 60 lines cover two seconds, so PR 31's sent form had scrolled away. These two kinds are kept
 *  apart from the rest: every form sent to a page in the window, and every request still unanswered when the test gave up. */
export function sentOrStuck(text: string, end: number, lasted = 0): string[] {
  const lines = text.split('\n').filter((l) => timeOf(l) >= end - Math.max(BEFORE_MS, lasted + 1000) && timeOf(l) <= end); // F66: a stall can last the whole test
  const idOf = (l: string) => l.match(/ (#\d+) /)?.[1];
  const answered = new Set(lines.filter((l) => !l.endsWith(' arrived')).map(idOf));
  // L784: the unanswered ones first, with their own room. Sharing 60 lines with the forms, one from early in a two-minute stall was cut off
  const open = (l: string) => l.endsWith(' arrived') && !answered.has(idOf(l));
  return [...lines.filter(open).slice(0, MOST).map((l) => `NO ANSWER ${cut(l)}`), ...lines.filter((l) => / POST (?!\/api\/)/.test(l) && !open(l)).slice(-MOST).map(cut)];
}

export default class LoadFailureReporter implements Reporter {
  printsToStdio() { return false; }
  onTestEnd(test: TestCase, result: TestResult) {
    if (result.status === 'passed' || result.status === 'skipped' || !result.errors.some((e) => LOAD_FAILED.test(e.message ?? ''))) return;
    const end = result.startTime.getTime() + result.duration;
    const print = (title: string, lines: string[]) => console.log(`  ${title}\n${(lines.length ? lines : ['(nothing logged)']).map((l) => `    ${l}`).join('\n')}`);
    console.log(`\nPAGE LOAD FAILED — ${test.titlePath().filter(Boolean).join(' › ')} — ended ${new Date(end).toISOString()}`);
    const seen = process.env.E2E_REQUEST_LINES;
    if (seen && fs.existsSync(seen)) {
      const text = fs.readFileSync(seen, 'utf8');
      print('forms sent to a page, and requests with no answer yet (all workers):', sentOrStuck(text, end, result.duration));
      print('what the test server saw (all workers):', linesAround(text, end));
    }
    const dir = process.env.E2E_FIREFOX_LOGS;
    if (dir && fs.existsSync(dir)) {
      const all = fs.readdirSync(dir).flatMap((f) => linesAround(fs.readFileSync(path.join(dir, f), 'utf8'), end, /\bstatus=[1-9]|\b80[0-9a-f]{6}\b|NS_(ERROR|BINDING)|fail|abort|cancel|timed? ?out/i));
      print("what Firefox logged (all workers):", all.sort().slice(-MOST));
    }
  }
}
