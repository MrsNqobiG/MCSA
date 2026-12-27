import { it, expect, vi } from 'vitest';
import { attachPaper } from '../../src/lib/phone-errands';

it('a paper of 5 MB has the time it needs on a slow line (200 kbit/s up)', async () => {
  const t = vi.spyOn(AbortSignal, 'timeout'), f = vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('{"ok":true}'));
  try {
    expect(await attachPaper('certificate', new File([new Uint8Array(9)], 'c.png'))).toBe('');
    expect(t.mock.calls[0][0]).toBeGreaterThanOrEqual((5 * 1024 * 1024 * 8) / 200);
  } finally { t.mockRestore(); f.mockRestore(); }
});
