import { describe, expect, it } from 'vitest';
import { ago } from '../../src/lib/ago.js';

describe('how long ago', () => {
  it('rounds down, and a clock that runs ahead never gives a minus', () => {
    const at = (min: number) => ago(0, min * 60_000);
    expect([-5, 0.9, 1, 59, 60, 119, 120, 2879, 2880].map(at)).toEqual(['less than a minute ago', 'less than a minute ago', '1 minute ago', '59 minutes ago', '1 hour ago', '1 hour ago', '2 hours ago', '47 hours ago', '2 days ago']);
  });
});
