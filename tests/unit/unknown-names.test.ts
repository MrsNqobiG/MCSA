import { describe, it, expect } from 'vitest';
import { unknownName } from '../../scripts/audit/unknown-names.mjs';

/** L885: the type check lets a branch have fewer errors than its baseline, so one new one can hide. These kinds never may. */
const line = (message: string, kind = 'ERROR') => `1798326883094 ${kind} "src/lib/private-store.js" 209:18 "${message}"`;
describe('something used that is not there', () => {
  it.each(["Cannot find name 'phoneMark'.", "Cannot find name 'phoneMark'. Did you mean 'phoneMarks'?", "Cannot find module './gone.js' or its corresponding type declarations.",
    'Module \\"./a.js\\" has no exported member \'b\'.', 'Module \\"./a.js\\" declares \'b\' locally, but it is not exported.', 'Module \\"./a.js\\" has no default export.', "No value exists in scope for the shorthand property 'mark'. Either declare one or provide an initializer."])('%s', (m) => { expect(unknownName(line(m))).toBe(true); });
  it('other errors stay with the count, and a warning or a file name is not one', () => {
    expect(unknownName(line("Property 'x' does not exist on type '{}'."))).toBe(false);
    expect(unknownName(line("Cannot find name 'x'.", 'WARNING'))).toBe(false);
    expect(unknownName('1798326883094 START "/home/Cannot find name x"')).toBe(false);
  });
});
