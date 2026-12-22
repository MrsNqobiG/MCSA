// L429 (review of L422): the showcase seed writes through the API of the server at --origin and directly to the database
// in the env file. It must prove they are the same demo database before the second write, and parse the database host.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';

const src = fs.readFileSync('tools/seed-showcase.mjs', 'utf8');

describe('seed-showcase refuses anything but this laptop\'s demo database', () => {
  it('the database host is parsed, not pattern-matched, and must be this laptop', () => {
    expect(src).toContain('new URL(vars.PG_URL_OWNER).hostname');
    expect(src).toMatch(/\['localhost', '127\.0\.0\.1'\]\.includes\(dbHost\)/);
    expect(src).not.toContain('@localhost:5432');
  });
  it('after the first signup, the account must be in THIS database before any other write', () => {
    const first = src.indexOf("await join('Sipho_showcase'");
    const check = src.indexOf("WHERE handle = 'Sipho_showcase'");
    const refuse = src.indexOf('does not use ${db}');
    const second = src.indexOf("await join('Kagiso_showcase'");
    expect(first).toBeGreaterThan(0);
    expect(check).toBeGreaterThan(first);
    expect(refuse).toBeGreaterThan(check);
    expect(second).toBeGreaterThan(refuse);
  });
});
