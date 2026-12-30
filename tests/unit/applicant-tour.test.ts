import { expect, it } from 'vitest';
import fs from 'node:fs';
import tour from '../../config/applicant-tour.v0.json';
/** F235 (X-39) — an applicant sees made-up content only (operator, Δ158): the page reads no store, and every made-up man is called one. */
it('five stops at most, made-up names only, and no store behind the page', () => {
  expect(tour.stops.length).toBeLessThanOrEqual(5);
  for (const m of tour.stops.flatMap((s) => s.show)) expect(m.by).toMatch(/^(Demo_|A man asks$)/);
  const imports = [...fs.readFileSync('src/routes/expert/tour/+page.server.ts', 'utf8').matchAll(/from '([^']+)'/g)].map((m) => m[1]);
  expect(imports).toEqual(['./$types', '../../../../config/applicant-tour.v0.json', '$lib/server/authz']);
  expect(fs.readFileSync('src/routes/expert/tour/+page.svelte', 'utf8')).toContain('DEMO DATA');
});
