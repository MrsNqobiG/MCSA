import { describe, it, expect } from 'vitest';
import fs from 'node:fs';

/**
 * L928d (gate): the register of outstanding marks also reads the deploy files at the root, which hold marks of their
 * own. The pro-marks audit fails when the register is out of date, so the register is what this reads.
 */
describe('pro-marks scope (L928c/L928d)', () => {
  it("a mark in render.yaml (the client-IP header) is in the register", () => {
    const reg = fs.readFileSync('docs/submission/PRO_SIGNOFF_REGISTER.md', 'utf8');
    expect(reg).toMatch(/^\| `render\.yaml` \| ⟦NEEDS-SOURCE: Render forwards CF-Connecting-IP, client copy overwritten⟧/m);
  });
});
