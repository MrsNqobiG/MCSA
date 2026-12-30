import { describe, it, expect, vi } from 'vitest';
import { keepWords, NO_ANSWER } from '../../src/lib/keep-words.js';

describe('a form that got no answer keeps the page and his words', () => {
  const send = async (type: string) => { const say = vi.fn(), update = vi.fn(async () => {}); await keepWords(say)()({ result: { type }, update }); return [say.mock.calls.flat(), update.mock.calls.length]; };
  it('no answer: the line, and the page is left as it is', async () => expect(await send('error')).toEqual([['', NO_ANSWER], 0]));
  it.each(['success', 'failure', 'redirect'])('%s: as always, and the old line goes', async (t) => expect(await send(t)).toEqual([[''], 1]));
  it('no form of ours leaves a lost answer to the error page', async () => {
    const { readdirSync, readFileSync } = await import('node:fs'), bare = readdirSync('src/routes', { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('.svelte') && /use:enhance(?!=)/.test(readFileSync(`src/routes/${f}`, 'utf8')));
    expect(bare.filter((f) => !/kitForm\([^)]*onNoAnswer/s.test(readFileSync(`src/routes/${f}`, 'utf8')))).toEqual(['showcase/kit/+page.svelte']); // the kit's own sample page
  });
});
