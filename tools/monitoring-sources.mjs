import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import path from 'node:path';

/** What docs/demo/monitoring-report.md is a measurement of. Changed since: the report is out of date (tests/unit/monitoring-report-current.test.ts). */
export const SOURCES = ['src/lib/server/monitor-core.js', 'src/lib/help-queue-age.js', 'config/monitor.v0.json', 'tools/fault-inject.mjs'];
/** @param {string} root @returns {string} */
export const measuredBy = (root) => SOURCES.reduce((h, f) => h.update(readFileSync(path.join(root, f))), createHash('sha256')).digest('hex').slice(0, 16);
