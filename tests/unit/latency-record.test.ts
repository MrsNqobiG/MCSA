import { describe, it, expect, beforeEach } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { recordLatencyRow } from '../e2e/latency-record';

/**
 * L801 GUARD: tests/e2e/interaction-latency.spec.ts used to keep its rows in memory and write them in afterAll. A failing
 * test restarts the Playwright worker, which empties that memory, so the over-budget value — the one that matters —
 * never reached test-results/interaction-latency.json (run B, 20 Nov: 336 ms measured, only the next test's row kept).
 * Each row is now appended to the file as it is measured. These tests simulate the worker restart: every call is
 * independent, with nothing held in memory between calls.
 */
describe('recordLatencyRow (interaction-latency rows survive a failing test)', () => {
  let dir: string;
  let file: string;
  const meta = { budgetMs: 200, cpuSlowdown: 4 };
  beforeEach(() => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'latency-record-'));
    file = path.join(dir, 'interaction-latency.json');
  });

  it('keeps every row of one run, in order, across calls that share no memory (a worker restart)', () => {
    recordLatencyRow(file, 'run-1', meta, { interaction: 'A7 not-safe → numbers', worstEventMs: 336 });
    recordLatencyRow(file, 'run-1', meta, { interaction: 'home → help', worstEventMs: 112 });
    const out = JSON.parse(fs.readFileSync(file, 'utf8'));
    expect(out).toMatchObject({ budgetMs: 200, cpuSlowdown: 4, runId: 'run-1' });
    expect(out.rows.map((r: { worstEventMs: number }) => r.worstEventMs)).toEqual([336, 112]);
  });

  it('keeps repeated measurements of the same interaction (--repeat-each), never merging them', () => {
    for (const ms of [104, 384, 208]) recordLatencyRow(file, 'run-2', meta, { interaction: 'A7 not-safe → numbers', worstEventMs: ms });
    expect(JSON.parse(fs.readFileSync(file, 'utf8')).rows.map((r: { worstEventMs: number }) => r.worstEventMs)).toEqual([104, 384, 208]);
  });

  it('starts afresh for a new run, so an old run is never reported as this one', () => {
    recordLatencyRow(file, 'old', meta, { interaction: 'A7 not-safe → numbers', worstEventMs: 999 });
    recordLatencyRow(file, 'new', meta, { interaction: 'A7 not-safe → numbers', worstEventMs: 120 });
    const out = JSON.parse(fs.readFileSync(file, 'utf8'));
    expect(out.runId).toBe('new');
    expect(out.rows).toEqual([{ interaction: 'A7 not-safe → numbers', worstEventMs: 120 }]);
  });

  it('starts afresh when the file is unreadable, and creates its folder', () => {
    const nested = path.join(dir, 'a', 'b', 'interaction-latency.json');
    recordLatencyRow(nested, 'run-3', meta, { interaction: 'x', worstEventMs: 1 });
    fs.writeFileSync(file, '{not json');
    recordLatencyRow(file, 'run-3', meta, { interaction: 'y', worstEventMs: 2 });
    expect(JSON.parse(fs.readFileSync(nested, 'utf8')).rows).toHaveLength(1);
    expect(JSON.parse(fs.readFileSync(file, 'utf8')).rows).toEqual([{ interaction: 'y', worstEventMs: 2 }]);
  });
});
