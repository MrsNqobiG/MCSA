// L1013 — a defect may not close without a guard, or without a reason why there is none.
import { describe, expect, it } from 'vitest';
import { caught, clean, sandbox } from './gate-sandbox';

const entry = (lines: string) => sandbox('ratchet', { 'BUILD_LEDGER.md': '# Log\n', 'ledger/L1.md': `## L1 — made up\n\n${lines}\n`, 'tests/a.test.ts': '' }, { copy: ['tools/ledger.mjs'] });
const F = '`'.repeat(3);

describe('ratchet: planted entries', () => {
  it('passes a defect with a guard, one with a reason, and an entry without a defect', () => {
    clean(entry('- **DEFECT:** x\nGUARD: `tests/a.test.ts`'));
    clean(entry('- **DEFECT:** x\nGUARD: none possible — only a person on a phone can hear this'));
    clean(entry('Nothing was wrong.'));
  });
  it.each([
    ['no guard', '- **DEFECT:** x'],
    ['no guard, in plain capitals', 'DEFECT: x'],
    ['no reason', '- **DEFECT:** x\nGUARD: none possible —'],
    ['no reason and no dash', '- **DEFECT:** x\nGUARD: none possible'],
    ['a reason that says nothing', '- **DEFECT:** x\nGUARD: none possible — n/a'],
    ['a guard quoted as an example', `- **DEFECT:** x\n${F}\nGUARD: \`tests/a.test.ts\`\n${F}`],
    ['a guard that is not there', '- **DEFECT:** x\nGUARD: `tests/gone.test.ts`']
  ])('catches %s', (_, lines) => caught(entry(lines), 'L1'));
});
