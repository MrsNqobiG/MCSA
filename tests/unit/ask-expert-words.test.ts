// F139 (the supervisor's review of PR 64): words that were not sent always come back, in every state the page can be in, and the
// page says they are "in the box" only when there is a box. Rendered on the server, as the plain form's answer is.
import { describe, it, expect } from 'vitest';
import { render } from 'svelte/server';
import Ask from '../../src/routes/ask-expert/+page.svelte';
import Answer from '../../src/routes/expert/questions/[id]/+page.svelte';

const WORDS = 'My synthetic question, typed once.';
const BOX = /<textarea[^>]*name="text"[^>]*>([^<]*)<\/textarea>/;
const body = (page: unknown, data: object, form: object | null) => render(page as typeof Ask, { props: { data, form } as never }).body;

describe('Ask an expert: his words come back', () => {
  const data = { signedIn: true, down: false, pros: [] as object[], openKinds: [], agreed: false, to: '', ref: 'r-new' };
  const pro = { handle: 'synthetic_gp', profession: 'GP', kind: 'gp', languages: [] };
  const form = { to: 'synthetic_gp', text: WORDS, message: "MCSA didn't answer. Your words are still in the box." };
  it('the page could not load after a failed send: the box is there with his words, and he can send it again to the same professional', () => {
    const b = body(Ask, { ...data, down: true }, form);
    expect(b.match(BOX)?.[1]).toBe(WORDS);
    expect(b).toMatch(/<input[^>]*type="hidden"[^>]*name="to"[^>]*value="synthetic_gp"|<input[^>]*name="to"[^>]*type="hidden"[^>]*value="synthetic_gp"/);
    expect(b).toContain('Send question');
  });
  it('nobody can be asked any more: the box is there with his words, and nothing offers to send them', () => {
    const b = body(Ask, data, { ...form, message: "Not sent: that professional can't be asked now." });
    expect(b.match(BOX)?.[1]).toBe(WORDS);
    expect(b).not.toContain('Send question');
  });
  it('signed out: his words are shown', () => expect(body(Ask, { ...data, signedIn: false }, form)).toContain(WORDS));
  it('the same send again carries the same reference, so it counts once', () => {
    expect(body(Ask, { ...data, pros: [pro] }, { ...form, ref: 'r-first' })).toMatch(/name="ref"[^>]*value="r-first"/);
    expect(body(Ask, { ...data, pros: [pro] }, null)).toMatch(/name="ref"[^>]*value="r-new"/);
  });
  it('nothing typed: a page that could not load, and one with nobody to ask, show no box', () => {
    expect(body(Ask, { ...data, down: true }, null)).not.toMatch(BOX);
    expect(body(Ask, data, null)).not.toMatch(BOX);
  });
});

describe('the professional\'s answer comes back', () => {
  const form = { text: WORDS, message: "MCSA didn't answer. Your words are still in the box." };
  it('the page could not load: the box is there with the answer, and it can be sent again', () => {
    const b = body(Answer, { down: true, askedAt: null }, form);
    expect(b.match(BOX)?.[1]).toBe(WORDS); expect(b).toContain('Send answer');
  });
  it('the question is gone or already answered: the answer is shown, with nothing to send it to', () => {
    const b = body(Answer, { down: false, askedAt: null }, { ...form, message: 'Not sent: this question already has your answer.' });
    expect(b.match(BOX)?.[1]).toBe(WORDS); expect(b).not.toContain('Send answer');
  });
  it('opening the question again sends the draft along, so it comes back', () => {
    const b = body(Answer, { down: false, askedAt: '2026-12-25T08:00:00.000Z' }, form);
    const f = b.split('<form').find((x) => x.includes('name="text"'))!;
    expect(f).toContain('formaction="?/open"');
  });
});
