import { describe, it, expect } from 'vitest';
import fs from 'node:fs';

/** L930: render.yaml (a PROPOSAL until the operator's written §12.5 decision) keeps the settings the crisis path needs. */
const y = fs.readFileSync('render.yaml', 'utf8');
/** the value line of an env entry, whether or not its key line carries a comment */
const envValue = (key: string) => new RegExp(`- key: ${key}\\b[^\\n]*\\n {8}value: (.*)`).exec(y)?.[1] ?? null;
const envBlock = (key: string) => new RegExp(`- key: ${key}\\n((?: {8}.*\\n)*)`).exec(y)?.[1] ?? null;

describe('render.yaml (L930)', () => {
  it('is marked a proposal, Frankfurt for both service and database', () => {
    expect(y).toMatch(/PROPOSED, NOT IN FORCE \[OPEN-OPERATOR\] — STOP §12\.5/);
    expect(y.match(/^ {4}region: frankfurt\b/gm)?.length).toBe(2);
  });
  it('health check is liveness, never readiness: one store down must not take /help off the server', () => {
    expect(y).toMatch(/^ {4}healthCheckPath: \/api\/health$/m);
    expect(y).not.toMatch(/healthCheckPath: .*ready/);
  });
  it('pre-deploy runs the preflight, then migrations, then roles', () => {
    expect(y).toMatch(/^ {4}preDeployCommand: node tools\/db-preflight\.mjs && node tools\/migrate\.mjs && node tools\/provision-db\.mjs$/m);
  });
  it('secrets are placeholders only (sync: false or from the database), never values', () => {
    for (const k of ['SESSION_SECRET', 'CLINICAL_FIELD_KEY', 'ORIGIN', 'PG_URL_OPERATIONAL', 'PG_URL_CLINICAL', 'PG_URL_ANALYTICS', 'PG_URL_AUDIT', 'PG_URL_CHANNEL', 'PG_URL_MONITOR']) {
      const b = envBlock(k);
      expect(b, k).not.toBeNull();
      expect(b, k).toMatch(/sync: false/);
      expect(b, k).not.toMatch(/value:/);
    }
    expect(envBlock('PG_URL_OWNER')).toMatch(/fromDatabase:/);
  });
  it('the client address header is set, and the database takes no internet connections', () => {
    expect(envBlock('ADDRESS_HEADER')).toMatch(/value: CF-Connecting-IP/);
    expect(y).toMatch(/^ {4}ipAllowList: \[\]/m);
  });
  it('L930b: the crisis-path settings are pinned: adults only, demo clinical rules, AI off, the audit queue on the disk, TLS to the owner', () => {
    expect(envValue('AGE_POLICY')).toMatch(/^18_PLUS\b/);
    expect(envValue('CLINICAL_RULES_MODE')).toMatch(/^demo\b/);
    expect(envValue('AI_MODE')).toMatch(/^"off"/);
    expect(y).toMatch(/^ {6}mountPath: \/data\b/m);
    expect(envValue('AUDIT_QUEUE_PATH')).toMatch(/^\/data\//);
    expect(envValue('PGSSLMODE')).toMatch(/^require\b/);
  });
});
