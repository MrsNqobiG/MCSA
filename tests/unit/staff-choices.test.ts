import { readdirSync, readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

/** SC3 (F223, MD-02): a staff member who refuses everything can do every duty, because nothing that decides about his work can read his choices. */
it('only his own page, the admin list of the people who said yes, the board of a team and his data copy read the choices', () => {
  const files = (readdirSync('src', { recursive: true }) as string[]).filter((f) => /\.(ts|js|svelte)$/.test(f));
  const uses = files.filter((f) => /staff-choices|staff_choices/.test(readFileSync('src/' + f, 'utf8'))).map((f) => f.replaceAll('\\', '/')).sort();
  expect(uses).toEqual(['lib/server/flexes.ts', 'lib/server/rights.ts', 'lib/server/staff-choices.ts', 'routes/admin/pilot/+page.server.ts', 'routes/grootman/choices/+page.server.ts', 'routes/staff/choices/+page.server.ts']);
});

/** X-41 (Δ019, Δ152): professionals and admins are not asked; the board is read by its two pages and one part by its owner on two record pages, so no page about a person can show who joined. */
it('Flexes: who is asked, and who may read the board', () => {
  const cfg = JSON.parse(readFileSync('config/staff-choices.v0.json', 'utf8')) as { choices: { id: string; for?: string[] }[] };
  expect(cfg.choices.find((c) => c.id === 'flexes')!.for).toEqual(['moderator', 'grootman']);
  const files = (readdirSync('src', { recursive: true }) as string[]).filter((f) => /\.(ts|js|svelte)$/.test(f)).map((f) => f.replaceAll('\\', '/'));
  expect(files.filter((f) => /server\/flexes'|from '\.\/flexes'/.test(readFileSync('src/' + f, 'utf8'))).sort()).toEqual(['routes/grootman/flexes/+page.server.ts', 'routes/grootman/record/+page.server.ts', 'routes/staff/flexes/+page.server.ts', 'routes/staff/record/+page.server.ts']);
});
