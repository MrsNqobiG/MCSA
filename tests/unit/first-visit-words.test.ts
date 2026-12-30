import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import { EXPERT_WORDS } from '../../src/lib/mockup/expert-words.js';
import { STEPS } from '../../src/lib/mockup/lesson-steps.js';

/** L1112: the words of the lessons and the sample experts come with their own screen, never with Home; and each still finds its words. */
describe('what the first visit no longer carries', () => {
  const logic = fs.readFileSync('src/lib/mockup/logic.js', 'utf8');
  it('leaves the words out of the first visit', () => {
    expect(logic).not.toMatch(/kicker:'Step|bio:'|avatars\/parts\/\$\{cat\}/);
    const importers = (name: string) => fs.globSync('src/**/*.{svelte,js,ts}').filter((f) => fs.readFileSync(f, 'utf8').includes(`mockup/${name}`)).map((f) => f.replaceAll('\\', '/'));
    expect(importers('lesson-steps')).toEqual(['src/lib/screens/LessonScreen.svelte']);
    expect(importers('expert-words')).toEqual(['src/lib/screens/ExpertProfileScreen.svelte']);
  });
  it('has every step and every sample expert the first visit counts', () => {
    const tracks = [...logic.matchAll(/\{id:'(\w+)', title:.* steps:Array\((\d+)\)/g)];
    expect(tracks.map((t) => [t[1], Number(t[2])])).toEqual(Object.entries(STEPS).map(([id, s]) => [id, s.length]));
    expect(Object.values(STEPS).flat().every((s) => s.kicker && s.title && s.body)).toBe(true);
    expect([...logic.matchAll(/words:'(\w+)'/g)].map((m) => m[1])).toEqual(Object.keys(EXPERT_WORDS));
  });
});
