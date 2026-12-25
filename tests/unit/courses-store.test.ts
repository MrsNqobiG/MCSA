import { describe, it, expect } from 'vitest';
import { doneIn, nextUp, dueAgain, againAt, AGAIN_DAYS } from '../../src/lib/courses-store.js';

const course = { id: 'c', lessons: [{ id: 'l1' }, { id: 'l2' }] };
describe('F14: which lessons he finished', () => {
  it('counts only this course, and only lessons it still has', () => {
    const done = [{ course: 'c', lesson: 'l2', at: 1 }, { course: 'other', lesson: 'l1', at: 1 }, { course: 'c', lesson: 'removed', at: 1 }];
    expect(doneIn(done, course)).toBe(1);
    expect(nextUp(done, course)?.id).toBe('l1');
    expect(nextUp([...done, { course: 'c', lesson: 'l1', at: 1 }], course)).toBeNull();
  });
  it('a lesson he asked to see again shows from its day on, not before', () => {
    const at = againAt(1000), done = [{ course: 'c', lesson: 'l1', at: 1, again: at }, { course: 'c', lesson: 'l2', at: 1 }];
    expect(at - 1000).toBe(AGAIN_DAYS * 86_400_000);
    expect(dueAgain(done, at - 1)).toEqual([]);
    expect(dueAgain(done, at)).toHaveLength(1);
  });
});
