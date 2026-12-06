import { test, expect, type Page } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { recordLatencyRow } from './latency-record';

/**
 * L87 — interaction latency on the crisis path, measured the way Core Web Vitals' INP is: the browser's own Event
 * Timing API (PerformanceObserver, type "event") reports, for each tap, the time from input to the next paint.
 * Budget: 200 ms, web.dev's published threshold for a "good" INP (web.dev/articles/inp). Chromium only: CPU
 * throttling (CDP Emulation.setCPUThrottlingRate) exists only there. A 4× slowdown stands in for an entry-level
 * phone — a lab approximation, not a measurement on a real device, and reported as such.
 *
 * Measured: the "I'm not safe right now" tap (A7 → the numbers) and opening help from the home screen. Results go
 * to test-results/interaction-latency.json for the CI summary.
 *
 * L801: each row is written the moment it is measured, before the budget check, so a failing test's value is kept
 * (afterAll lost it: a failure restarts the worker). Each row also says which event was worst and splits it into input
 * delay, processing and presentation (Event Timing's own fields), so an over-budget value shows where the time went.
 */
const BUDGET_MS = 200; // web.dev "good" INP threshold
const CPU_SLOWDOWN = 4;
const LINES = JSON.parse(fs.readFileSync(new URL('../../docs/extracted/crisis-lines.json', import.meta.url), 'utf8')) as { href: string }[];
const FIRST_TEL = LINES.find((l) => l.href.startsWith('tel:'))!.href;
const REPORT = path.resolve('test-results', 'interaction-latency.json');
const RUN_ID = process.env.E2E_RUN_ID ?? 'unset'; // playwright.config.ts sets it once per run; workers inherit it
const record = (row: Record<string, unknown>) => recordLatencyRow(REPORT, RUN_ID, { budgetMs: BUDGET_MS, cpuSlowdown: CPU_SLOWDOWN }, row);

type Ev = { name: string; duration: number; startTime: number; processingStart: number; processingEnd: number };
async function observe(page: Page) {
  await page.evaluate(() => {
    const w = window as unknown as { __ev: Ev[] };
    w.__ev = [];
    new PerformanceObserver((list) => {
      for (const e of list.getEntries() as PerformanceEventTiming[]) if (e.interactionId) w.__ev.push({ name: e.name, duration: e.duration, startTime: e.startTime, processingStart: e.processingStart, processingEnd: e.processingEnd });
    }).observe({ type: 'event', durationThreshold: 16, buffered: false } as PerformanceObserverInit);
  });
}
/** The worst entry's duration (what the budget checks) and, for the report, where its time went. */
const worst = async (page: Page) => {
  const ev = await page.evaluate(() => (window as unknown as { __ev: Ev[] }).__ev ?? []);
  if (!ev.length) return { ms: 0, detail: {} };
  const e = ev.reduce((a, b) => (b.duration > a.duration ? b : a));
  return {
    ms: e.duration,
    detail: { worstEvent: e.name, inputDelayMs: Math.round(e.processingStart - e.startTime), processingMs: Math.round(e.processingEnd - e.processingStart), presentationMs: Math.round(e.startTime + e.duration - e.processingEnd) }
  };
};

test.beforeEach(async ({ page }) => {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU_SLOWDOWN });
});

test(`"I'm not safe right now": tap to numbers within ${BUDGET_MS} ms of interaction latency at ${CPU_SLOWDOWN}× CPU slowdown`, async ({ page }) => {
  await page.goto('/?screen=crisis');
  const button = page.locator('[data-action="crisisNotSafe"]');
  await expect(button).toBeVisible();
  await expect.poll(() => page.evaluate(() => Boolean((window as unknown as { __mcsaLive?: boolean }).__mcsaLive)), { timeout: 60_000 }).toBe(true); // L917b: the app is live, so the tap tests ITS handler, not app.html's early fallback
  await observe(page);
  await button.click();
  await expect(page.locator(`a[href="${FIRST_TEL}"]`).first()).toBeVisible();
  await page.waitForTimeout(300); // let the entry for the tap arrive
  const { ms, detail } = await worst(page);
  record({ interaction: 'A7 not-safe → numbers', worstEventMs: Math.round(ms), ...detail });
  expect(ms, 'Event Timing reported the tap').toBeGreaterThan(0);
  expect(ms).toBeLessThanOrEqual(BUDGET_MS);
});

// L311: the same tap and the same budget, after the phone has had one idle moment on A7 (the warm-up has laid out HELP's
// text). The test above stays as it was: a tap in the first idle-less moment still pays the cold layout, and is reported.
test(`"I'm not safe right now" after the idle warm-up: tap to numbers within ${BUDGET_MS} ms at ${CPU_SLOWDOWN}× CPU slowdown`, async ({ page }) => {
  await page.goto('/?screen=crisis');
  const button = page.locator('[data-action="crisisNotSafe"]');
  await expect(button).toBeVisible();
  await expect(page.locator('html[data-help-warm="done"]'), 'the warm-up has run').toHaveCount(1, { timeout: 15_000 });
  await page.waitForTimeout(300);
  await observe(page);
  await button.click();
  await expect(page.locator(`a[href="${FIRST_TEL}"]`).first()).toBeVisible();
  await page.waitForTimeout(300);
  const { ms, detail } = await worst(page);
  record({ interaction: 'A7 not-safe → numbers, after warm-up', worstEventMs: Math.round(ms), ...detail });
  expect(ms, 'Event Timing reported the tap').toBeGreaterThan(0);
  expect(ms).toBeLessThanOrEqual(BUDGET_MS);
});

test(`help from the home screen within ${BUDGET_MS} ms of interaction latency at ${CPU_SLOWDOWN}× CPU slowdown`, async ({ page }) => {
  await page.goto('/?screen=home');
  const help = page.locator('[data-action="goHelp"], [data-action="tb.go"]:has-text("Help")').first();
  await expect(help).toBeVisible();
  await expect.poll(() => page.evaluate(() => Boolean((window as unknown as { __mcsaLive?: boolean }).__mcsaLive)), { timeout: 60_000 }).toBe(true); // L917b: the app is live, so the tap tests ITS handler, not app.html's early fallback
  await observe(page);
  await help.click();
  await expect(page.locator(`a[href="${FIRST_TEL}"]`).first()).toBeVisible();
  await page.waitForTimeout(300);
  const { ms, detail } = await worst(page);
  record({ interaction: 'home → help', worstEventMs: Math.round(ms), ...detail });
  expect(ms, 'Event Timing reported the tap').toBeGreaterThan(0);
  expect(ms).toBeLessThanOrEqual(BUDGET_MS);
});
