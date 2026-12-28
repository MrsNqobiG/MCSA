import { readdirSync, readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

/** SC3 (F223, MD-02): a staff member who refuses everything can do every duty, because nothing that decides about his work can read his choices. */
it('only his own page, the admin list of the people who said yes and his data copy read the choices', () => {
  const files = (readdirSync('src', { recursive: true }) as string[]).filter((f) => /\.(ts|js|svelte)$/.test(f));
  const uses = files.filter((f) => /staff-choices|staff_choices/.test(readFileSync('src/' + f, 'utf8'))).map((f) => f.replaceAll('\\', '/')).sort();
  expect(uses).toEqual(['lib/server/rights.ts', 'lib/server/staff-choices.ts', 'routes/admin/pilot/+page.server.ts', 'routes/grootman/choices/+page.server.ts', 'routes/staff/choices/+page.server.ts']);
});
