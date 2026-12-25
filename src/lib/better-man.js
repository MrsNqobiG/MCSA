// Better Man home (N114): the five parts, in the decided order (Screens List N114, Δ180): My plans (N91) · Tools (BM-35)
// · Journal (N119) · Courses (L1) · Pros (BM-40). Tools and help actions never earn Man Power (Coping Toolkit §5).
// Plans are his encrypted goals (goals-store.js) and the journal is the encrypted /journal (journal-store.js).

/**
 * @typedef {{
 *   id: 'plans' | 'tools' | 'journal' | 'courses' | 'pros',
 *   code: string,
 *   title: string,
 *   summary: string,
 *   href: string,
 *   worksOffline: boolean,
 *   earnsManPowerDirectly: boolean
 * }} BetterManPart
 */

export const BETTER_MAN_TITLE = 'Better Man';
export const BETTER_MAN_SUBTITLE = 'Learn something. Put it to work. Look back.';

/** @type {readonly BetterManPart[]} */
export const BETTER_MAN_PARTS = Object.freeze([
  {
    id: 'plans',
    code: 'N91',
    title: 'My plans',
    summary: 'Small goals, the next tiny step, and solo challenges.',
    href: '/better-man/plans',
    worksOffline: true,
    earnsManPowerDirectly: false
  },
  {
    id: 'tools',
    code: 'BM-35',
    title: 'Tools',
    summary: 'Short skills to steady yourself, 1 to 5 minutes.',
    href: '/better-man/tools',
    worksOffline: true,
    earnsManPowerDirectly: false
  },
  {
    id: 'journal',
    code: 'N119',
    title: 'Journal',
    summary: 'Private, kept encrypted on this phone only.',
    href: '/journal',
    worksOffline: true,
    earnsManPowerDirectly: false
  },
  {
    id: 'courses',
    code: 'L1',
    title: 'Courses',
    summary: 'Short lessons and recorded talks.',
    href: '/better-man/courses',
    worksOffline: true,
    earnsManPowerDirectly: false
  },
  {
    id: 'pros',
    code: 'BM-40',
    title: 'Pros',
    summary: 'Seeing a professional is part of growing too.',
    href: '/better-man/pros',
    worksOffline: false,
    earnsManPowerDirectly: false
  }
]);
