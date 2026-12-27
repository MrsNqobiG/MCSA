import { expect, type Page } from '@playwright/test';
import fs from 'node:fs';

/** L892: the three taps on the way to the help numbers. interaction-latency.spec.ts holds them to the limit, by itself (L890);
 * interaction-latency-busy.spec.ts times the same taps beside other tests and only writes the figures down. */
const LINES = JSON.parse(fs.readFileSync(new URL('../../docs/extracted/crisis-lines.json', import.meta.url), 'utf8')) as { href: string }[];
const FIRST_TEL = LINES.find((l) => l.href.startsWith('tel:'))!.href;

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

/** L850: the browser reports a tap when it gets to it, later on a busy machine. Asked only after the 0.3 s there always was, so no measured tap is
 *  disturbed; a tap never reported still fails, and the limit is unchanged. */
const reported = async (page: Page) => { await page.waitForTimeout(300); await expect.poll(async () => (await worst(page)).ms, { message: 'Event Timing reported the tap' }).toBeGreaterThan(0); };

/** Chromium only */
export async function slowDown(page: Page, rate: number) {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate });
}

export async function tapNotSafe(page: Page) {
  await page.goto('/?screen=crisis');
  const button = page.locator('[data-action="crisisNotSafe"]');
  await expect(button).toBeVisible();
  await page.waitForTimeout(500); // hydrated
  await observe(page);
  await button.click();
  await expect(page.locator(`a[href="${FIRST_TEL}"]`).first()).toBeVisible();
  await reported(page);
  return worst(page);
}

export async function tapNotSafeWarm(page: Page) {
  await page.goto('/?screen=crisis');
  const button = page.locator('[data-action="crisisNotSafe"]');
  await expect(button).toBeVisible();
  await expect(page.locator('html[data-help-warm="done"]'), 'the warm-up has run').toHaveCount(1, { timeout: 15_000 });
  await page.waitForTimeout(300);
  await observe(page);
  await button.click();
  await expect(page.locator(`a[href="${FIRST_TEL}"]`).first()).toBeVisible();
  await reported(page);
  return worst(page);
}

export async function tapHelpFromHome(page: Page) {
  await page.goto('/?screen=home');
  const help = page.locator('[data-action="goHelp"], [data-action="tb.go"]:has-text("Help")').first();
  await expect(help).toBeVisible();
  await page.waitForTimeout(500);
  await observe(page);
  await help.click();
  await expect(page.locator(`a[href="${FIRST_TEL}"]`).first()).toBeVisible();
  await reported(page);
  return worst(page);
}
