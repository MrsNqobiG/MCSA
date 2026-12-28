import { randomBytes } from 'node:crypto';
/** A random tag of letters only. A tag of hex digits comes out as eight figures now and then, and the app refuses that as a phone number, so the test fails by chance (F367). */
export const letters = (n = 8): string => [...randomBytes(n)].map((x) => String.fromCharCode(97 + (x % 26))).join('');
