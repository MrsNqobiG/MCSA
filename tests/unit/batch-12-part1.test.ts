// Better Man courses and lesson → Plan (better-man-core.js; BM-02, L2, BM-03, BM-04, N115). Reviewed 19 Dec 2026.
import { describe, it, expect } from 'vitest';
import { BETTER_MAN_CORE, courseById, lessonOf, nextLesson, templatesFor, templateGoalInput } from '../../src/lib/better-man-core.js';
import { newGoal, ifThen, THEMES } from '../../src/lib/goals.js';

describe('better-man-core: courses', () => {
  it('finds courses and lessons by id and refuses unknown ones', () => {
    const c = courseById('fatherhood-steady');
    expect(c?.lessons.length).toBeGreaterThan(0);
    expect(courseById('nope')).toBeNull();
    expect(courseById(undefined)).toBeNull();
    expect(lessonOf(c!, 'l1')?.title).toBe('Listen before fixing');
    expect(lessonOf(c!, 'zz')).toBeNull();
  });

  it('walks to the next lesson and stops at the end', () => {
    const c = courseById('fatherhood-steady')!;
    const last = c.lessons[c.lessons.length - 1];
    expect(nextLesson(c, c.lessons[0].id)?.id).toBe(c.lessons[1].id);
    expect(nextLesson(c, last.id)).toBeNull();
    expect(nextLesson(c, 'missing')).toBeNull();
  });

  it('is labelled as demo copy and makes no Man Power or reviewer claim it cannot keep', () => {
    expect(BETTER_MAN_CORE.status).toMatch(/DEMO/);
    expect(BETTER_MAN_CORE.demoNote).toMatch(/not yet written or reviewed/);
    expect(BETTER_MAN_CORE.manPowerNote).toMatch(/this course does not yet, so nothing was added/);
    expect(JSON.stringify(BETTER_MAN_CORE)).not.toMatch(/Reviewed by a second verified expert|Signed off by/);
  });
});

describe('better-man-core: N115 templates are real goals', () => {
  it('every template becomes a valid goal (goals.js newGoal) with an if-then step', () => {
    for (const c of BETTER_MAN_CORE.courses) {
      expect(templatesFor(c.id).length).toBeGreaterThan(0);
      for (const t of templatesFor(c.id)) {
        expect(THEMES.some((th) => th.id === t.theme), t.id).toBe(true);
        const g = newGoal(templateGoalInput(t), 0);
        expect(g.status).toBe('active');
        expect(ifThen(g.step)).toMatch(/^When .+, I will .+\.$/);
      }
    }
    expect(templatesFor('nope')).toEqual([]);
  });

  it('his edited version still goes through the same rules (empty step refused)', () => {
    const t = templatesFor('money-pressure')[0];
    expect(() => newGoal(templateGoalInput({ ...t, will: '  ' }))).toThrow();
  });
});
