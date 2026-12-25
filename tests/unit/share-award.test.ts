import { afterEach, describe, expect, it, vi } from 'vitest';
import { shareAward } from '../../src/lib/share-award';

// F47: the share is his tap, never names the crew, and never fails in silence
describe('sharing an award', () => {
  afterEach(() => vi.unstubAllGlobals());
  const no = (name: string) => Object.assign(new Error(name), { name });
  it('says nothing when the phone shared it or he closed the sheet, and says so when it could not', async () => {
    const share = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal('navigator', { share });
    expect(await shareAward('Best listener')).toBe('');
    expect(share).toHaveBeenCalledWith({ text: 'My crew gave me this: "Best listener". Men\'s Conference SA' });
    share.mockRejectedValue(no('AbortError')); expect(await shareAward('x')).toBe('');
    share.mockRejectedValue(no('NotAllowedError')); expect(await shareAward('x')).toBe("Your phone didn't let us share it.");
    vi.stubGlobal('navigator', {}); expect(await shareAward('x')).toBe("Your phone didn't let us share it.");
  });
});
