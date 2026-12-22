import { describe, it, expect, vi, afterEach } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { ConvenienceMetadataService, MetadataService } from '@simplewebauthn/server';

/**
 * L729: since 14.1 @simplewebauthn/server looks up "passkey provider metadata" inside verifyRegistrationResponse. The
 * lookup can download from the FIDO Alliance's servers, but only once an app calls initialize() on one of its two
 * metadata services. MCSA has no third-party calls, so neither may be started, and an unstarted one must stay silent
 * (a later version that starts itself fails here).
 */
const walk = (d: string): string[] =>
  fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));

afterEach(() => vi.unstubAllGlobals());

describe('staff passkeys never call an outside server (L729)', () => {
  it('a lookup with neither service started makes no request and finds nothing', async () => {
    const fetchSpy = vi.fn(() => Promise.reject(new Error('no outbound call is allowed')));
    vi.stubGlobal('fetch', fetchSpy);
    const aaguid = '00000000-0000-0000-0000-000000000000';
    expect(await ConvenienceMetadataService.getProviderMetadata(aaguid)).toBeUndefined();
    expect(await MetadataService.getProviderMetadata(aaguid)).toBeUndefined();
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('no app or tool code touches either metadata service', () => {
    const using = [...walk('src'), ...walk('tools')]
      .filter((f) => /\.(ts|js|mjs|cjs|svelte)$/.test(f))
      .filter((f) => /MetadataService/.test(fs.readFileSync(f, 'utf8')));
    expect(using).toEqual([]);
  });
});
