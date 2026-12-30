import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';

/** tools/mutation-check.mjs plants known bugs and asks whether the tests notice. It stops before the first one when the code it looks for has
 *  moved, so it had been judging nothing (C3, C4, E2). Here a moved line fails in the ordinary run. */
const tool = readFileSync('tools/mutation-check.mjs', 'utf8'), a = tool.indexOf('const MUTANTS = ['), list = tool.slice(a + 'const MUTANTS = '.length, tool.indexOf('\n];', a) + 2);
const MUTANTS = new Function(`return ${list}`)() as [string, string, string, string, string][];

describe('every bug the tool plants still has its place in the code', () => {
  it('there are some', () => { expect(MUTANTS.length).toBeGreaterThan(15); });
  it.each(MUTANTS.map((m) => [m[0], m[1], m[2], m[3]]))('%s in %s', (_id, file, find, plant) => {
    expect(readFileSync(file, 'utf8').split(find)).toHaveLength(2); expect(plant).not.toBe(find);
  });
});
