import { describe, expect, it } from 'vitest';
import { TOPICS, withTopic } from '../../src/lib/expert-topics.js';
import cfg from '../../config/expert-topics.v0.json';

/** F344: one topic, only from what the expert ticked himself */
const all = [{ h: 'a', profession: 'Counsellor', topics: ['Sleep', 'Anger'] }, { h: 'b', profession: 'Counsellor', topics: ['Sleep'] }, { h: 'c', profession: 'Trauma counsellor' }], who = (t: string) => withTopic(all, t).map((e) => e.h);
describe('looking for one topic', () => {
  it('shows who ticked it, in the same order; anything shows everyone', () => { expect(who('Sleep')).toEqual(['a', 'b']); expect(who('Anger')).toEqual(['a']); expect(who('')).toEqual(['a', 'b', 'c']); });
  it('nobody when nobody ticked it: a profession is not a topic', () => { expect(who('Trauma')).toEqual([]); });
  it('F346: only who said so himself; one who left it open is never shown as a man', () => { const some = [{ h: 'a', man: true, topics: ['Sleep'] }, { h: 'b', man: false, topics: ['Sleep'] }, { h: 'c' }]; expect(withTopic(some, '', true).map((e) => e.h)).toEqual(['a']); expect(withTopic(some, 'Anger', true)).toEqual([]); expect(withTopic(some, '')).toHaveLength(3); });
  it('the phone and the server have the same list', () => { expect(TOPICS).toEqual(cfg.topics.map((t) => t.label)); });
});
