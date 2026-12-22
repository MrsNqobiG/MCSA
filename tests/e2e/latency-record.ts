import fs from 'node:fs';
import path from 'node:path';

/**
 * L801: one interaction-latency row is appended to the report file the moment it is measured, before the budget
 * assertion runs. A failing test restarts the Playwright worker and empties anything held in memory, so writing in
 * afterAll lost exactly the over-budget values (20 Nov, run B: 336 ms measured, absent from the file). Rows are only
 * appended, never merged, so a repeated interaction keeps every value. `runId` tells this run's file from an old one:
 * a different id starts the file afresh. Read-modify-write is safe because the spec runs in one Chromium worker, its
 * tests one after another. No @playwright/test import, so the unit guard (tests/unit/latency-record.test.ts) loads it.
 */
export function recordLatencyRow(file: string, runId: string, meta: Record<string, unknown>, row: Record<string, unknown>) {
  let rows: Record<string, unknown>[] = [];
  try {
    const prev = JSON.parse(fs.readFileSync(file, 'utf8'));
    if (prev?.runId === runId && Array.isArray(prev.rows)) rows = prev.rows;
  } catch { /* no file yet, or unreadable: this run starts it */ }
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify({ ...meta, runId, rows: [...rows, row] }, null, 2));
}
