import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { DID } from '../../src/lib/server/staff-record';

/** F164 — everything written down about a staff member's work has plain words on My record. */
const files = (d: string): string[] => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(path.join(d, e.name)) : /\.(ts|js)$/.test(e.name) ? [path.join(d, e.name)] : []));
describe('My record', () => {
  it('has words for every event the code writes for a staff member', () => {
    const src = [...files('src/lib/server'), ...files('src/routes')].map((f) => fs.readFileSync(f, 'utf8')).join('\n');
    const found = [...src.matchAll(/auditEvent\((?:admin|mod|moderator|staff|expertId|adminId)(?:\.accountId)?,\s*(?:\w+ \? )?'([a-z_]+\.[a-z_]+)'(?: : '([a-z_]+\.[a-z_]+)')?/g)].flatMap((m) => [m[1], m[2]]).filter((x): x is string => !!x && x !== 'record.read');
    expect(found.length).toBeGreaterThan(20); // the search still finds them
    expect([...new Set(found)].filter((x) => !(x in DID))).toEqual([]);
  });
  it('says what he did, never a code', () => { for (const w of Object.values(DID)) expect(w).not.toMatch(/[_{]|undefined/); });
});
