// K1 (13 Dec): seeded synthetic data for demo seeds and tests (CLAUDE.md ground rule 6: synthetic only). Faker gives
// repeatable randomness (same seed, same data) — dates, counts, picks and shuffles over the project's OWN word lists.
// It never makes a person's name, a phone number, an address, an email or filler text: those would look real (or look
// templated) — tests/unit/synthetic.test.ts holds that line. Dev-only: never imported by app code.
import { Faker, en } from '@faker-js/faker';

/** @param {number} seed */
export function makeSynth(seed) {
  const f = new Faker({ locale: [en] });
  f.seed(seed);
  const ref = new Date('2026-12-01T08:00:00Z'); // fixed reference so a seed gives the same dates on every machine
  return {
    /** @template T @param {readonly T[]} list */ pick: (list) => f.helpers.arrayElement(list),
    /** @template T @param {readonly T[]} list @param {number} n */ some: (list, n) => f.helpers.arrayElements(list, n),
    /** @template T @param {T[]} list */ shuffle: (list) => f.helpers.shuffle(list),
    /** @param {number} min @param {number} max */ int: (min, max) => f.number.int({ min, max }),
    /** @param {number} p 0..1 */ chance: (p) => f.datatype.boolean({ probability: p }),
    /** a time within `days` before the reference date */ recent: (days = 14) => f.date.recent({ days, refDate: ref }),
    /** a time within `days` after the reference date */ soon: (days = 14) => f.date.soon({ days, refDate: ref }),
    /** a demo handle: always marked _demo, never a person's name @param {number} i */ handle: (i) => `Member${String(i).padStart(3, '0')}_demo`,
    /** an id that looks like nothing real */ id: () => f.string.alphanumeric({ length: 12, casing: 'lower' })
  };
}
