import { describe, it, expect } from 'vitest';
import fs from 'node:fs';

/** L821: render.yaml is a prepared file. It must keep help up, keep real data out, and hold no secret. */
const text = fs.readFileSync('render.yaml', 'utf8');
// read as text: no YAML reader is among the project's own packages, and this file needs only one level of it
const lines = text.split('\n').filter((l) => !/^\s*#/.test(l)).map((l) => l.replace(/\s+#.*$/, ''));
const at = lines.indexOf('databases:');
const fields = (part: string[]) => Object.fromEntries(part.map((l) => /^(?: {4}| {2}- )(\w+): (.+)$/.exec(l)).filter((m) => m !== null).map((m) => [m[1], m[2].replace(/^"(.*)"$/, '$1')]));
const [web, db] = [fields(lines.slice(0, at)), fields(lines.slice(at))];
const env = Object.fromEntries(lines.join('\n').split(/\n {6}- key: /).slice(1).map((b) => b.split('\n\n')[0].split('\n').map((l) => l.trim())).map(([key, ...rest]) => [key, rest.join(' ')]));

describe('render.yaml (L821)', () => {
  it('one web service and one database, both in Frankfurt on the free plan', () => {
    expect(lines.filter((l) => l.startsWith('  - '))).toEqual(['  - type: web', '  - name: mcsa-db']);
    for (const x of [web, db]) expect(x).toMatchObject({ region: 'frankfurt', plan: 'free' });
    expect(web).toMatchObject({ numInstances: '1' });
    for (const paidOnly of ['disk', 'preDeployCommand']) expect(text).not.toMatch(new RegExp(`^ {4}${paidOnly}:`, 'm'));
  });
  it('the health check asks "alive?", never "is every store up?", so one store down cannot take /help away', () => {
    expect(web.healthCheckPath).toBe('/api/health');
  });
  it('starts with a script that is in the image, by the node the image has: it has no shell', () => {
    expect(web.dockerCommand).toBe('/nodejs/bin/node tools/start.mjs');
    expect(fs.existsSync('tools/start.mjs')).toBe(true);
    expect(fs.readFileSync('Dockerfile', 'utf8')).toContain('CMD ["/nodejs/bin/node", "build/index.js"]');
  });
  it('made-up data only, adults only, unsigned clinical rules as a demo, AI off', () => {
    expect(Object.fromEntries(['DATA_MODE', 'AGE_POLICY', 'CLINICAL_RULES_MODE', 'AI_MODE'].map((k) => [k, env[k]]))).toEqual({ DATA_MODE: 'value: synthetic', AGE_POLICY: 'value: 18_PLUS', CLINICAL_RULES_MODE: 'value: demo', AI_MODE: 'value: "off"' });
  });
  it('no secret: every one is typed in by the operator or comes from the database', () => {
    for (const k of ['SESSION_SECRET', 'CLINICAL_FIELD_KEY', 'ORIGIN', ...['OPERATIONAL', 'CLINICAL', 'ANALYTICS', 'AUDIT', 'CHANNEL', 'MONITOR'].map((s) => 'PG_URL_' + s)]) expect(env[k], k).toBe('sync: false');
    expect(env.PG_URL_OWNER).toBe('fromDatabase: name: mcsa-db property: connectionString');
    expect(text).not.toMatch(/postgres(ql)?:\/\//);
  });
  it('the database takes no connection from the internet', () => { expect(db.ipAllowList).toBe('[]'); });
  it('names no address header while the app answers an error when a named header is missing', () => {
    if (!fs.existsSync('src/lib/server/client-address.ts')) expect(env).not.toHaveProperty('ADDRESS_HEADER');
  });
});
