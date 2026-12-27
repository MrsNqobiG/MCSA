import { test } from '@playwright/test';
import os from 'node:os';
import path from 'node:path';
import { FILE, ROUNDS, TAPS } from '../../scripts/audit/latency-busy.mjs';
import { recordLatencyRow } from './latency-record';
import { slowDown, tapHelpFromHome, tapNotSafe, tapNotSafeWarm } from './latency-taps';

/**
 * L892 (operator, 27 Dec 2026): the taps of interaction-latency.spec.ts beside whatever other tests are running, written
 * down and never a reason to fail. The limit is held by that file, by itself (L890). A round that gives no figure is
 * written down as null, and scripts/audit/latency-busy.mjs says "NOT MEASURED".
 */
const tap = [tapNotSafe, tapNotSafeWarm, tapHelpFromHome];
const cpu = () => os.cpus().reduce((a, c) => { const all = Object.values(c.times).reduce((x, y) => x + y, 0); return { all: a.all + all, idle: a.idle + c.times.idle }; }, { all: 0, idle: 0 });

test('beside other tests: how long the taps to the help numbers take is written down, whatever it is', async ({ browser, baseURL }) => {
  test.setTimeout(180_000);
  const meta = { budgetMs: 200, cpuSlowdown: 4 }, file = path.resolve('test-results', FILE);
  let over = false;
  const rounds = async () => {
    for (let round = 0; round < ROUNDS && !over; round++) for (const [i, interaction] of TAPS.entries()) {
      const before = cpu();
      let ms: number | null = null, why = 'the browser reported no time for the tap';
      const context = await browser.newContext({ ignoreHTTPSErrors: true, baseURL }).catch(() => null);
      try {
        const page = await context!.newPage();
        page.setDefaultTimeout(15_000);
        await slowDown(page, meta.cpuSlowdown);
        ms = Math.round((await tap[i](page)).ms) || null;
      } catch (e) { why = String(e).split('\n')[0].slice(0, 200); }
      await context?.close().catch(() => {});
      const now = cpu(), spent = now.all - before.all;
      if (!over) recordLatencyRow(file, process.env.E2E_RUN_ID ?? 'unset', meta, { interaction, worstEventMs: ms, ...(ms ? {} : { why }), machineBusyPct: spent ? Math.round(100 * (1 - (now.idle - before.idle) / spent)) : null });
    }
  };
  await Promise.race([rounds().catch(() => {}), new Promise((ok) => setTimeout(ok, 120_000))]);
  over = true;
});
