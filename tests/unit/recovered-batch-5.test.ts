import { it, expect } from 'vitest';
import fs from 'node:fs';

it('G45: ON-29 keeps no store of its own', () => {
  expect(fs.readFileSync('src/routes/welcome/customise/+page.svelte', 'utf8')).not.toContain('localStorage');
});
