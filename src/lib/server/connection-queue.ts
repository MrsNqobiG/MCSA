import fs from 'node:fs';
import { log } from './log';

/** L1600: new connections that may wait until the app takes them. The build puts this in the server's listen line (tools/vite/connection-queue.mjs). */
export const WAITING = 4096;

/** Once at start: what was asked for, and what the system allows where that can be read (Linux). The system lowers it without a word. */
export function sayQueue(read = () => fs.readFileSync('/proc/sys/net/core/somaxconn', 'utf8')): void {
  let allowed = NaN;
  try { allowed = Number.parseInt(read(), 10); } catch { /* not Linux, or not ours to read */ }
  if (Number.isNaN(allowed)) log.warn('connection_queue', { count: WAITING, reason: 'what the system allows could not be read' });
  else if (allowed < WAITING) log.warn('connection_queue', { count: WAITING, reason: `the system allows only ${allowed} (net.core.somaxconn)` });
  else log.info('connection_queue', { count: WAITING, reason: `the system allows ${allowed}` });
}
