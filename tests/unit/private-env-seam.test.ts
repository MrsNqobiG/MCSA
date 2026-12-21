import { describe, it, expect, vi, afterEach } from 'vitest';

/**
 * L722 (SvelteKit 3): tests swap the environment by mocking the seam `$lib/server/private-env.js`; the app imports it
 * as `./private-env.js` (src/lib/server/env.ts) and `$lib/server/private-env.js` (routes). If the two specifiers ever
 * resolved to different modules, every such mock would be silently bypassed and the refusal tests would run against
 * the real environment. This proves both reach the mocked module, and that the validator reads through it.
 */
describe('the private-env seam is the module the tests mock (L722)', () => {
  afterEach(() => { vi.doUnmock('$lib/server/private-env.js'); vi.resetModules(); });

  it('both import paths see the mock', async () => {
    vi.resetModules();
    vi.doMock('$lib/server/private-env.js', () => ({ env: { __SEAM_SENTINEL__: 'mocked' } }));
    const viaAlias = await import('$lib/server/private-env.js');
    const viaPath = await import('../../src/lib/server/private-env');
    expect(viaAlias.env.__SEAM_SENTINEL__).toBe('mocked');
    expect(viaPath.env.__SEAM_SENTINEL__).toBe('mocked');
  });

  it('the startup validator reads the mocked environment (it refuses an AGE_POLICY the real one does not have)', async () => {
    vi.resetModules();
    vi.doMock('$lib/server/private-env.js', () => ({ env: { AGE_POLICY: 'NOT_A_POLICY', SESSION_SECRET: 'x'.repeat(40), CLINICAL_RULES_MODE: 'demo' } }));
    const { env } = await import('../../src/lib/server/env');
    expect(() => env()).toThrow(/REFUSING TO START: AGE_POLICY/);
  });
});
