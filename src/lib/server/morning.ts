import cfg from '../../../config/follow-up.v0.json';

/** The last time a morning began, in South Africa (UTC+2 all year, no daylight saving). */
export function lastMorning(now = new Date()): Date {
  const [h, m] = cfg.dayStartsAt.split(':').map(Number);
  const start = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), h - 2, m);
  const day = 86_400_000;
  return new Date([start + day, start, start - day].find((t) => t <= +now) as number);
}
