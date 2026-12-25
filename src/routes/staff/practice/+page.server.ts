import type { PageServerLoad } from './$types';
import { requireStaff } from '$lib/server/authz';
import cfg from '../../../../config/moderator-guide.v0.json';
import mod from '../../../../config/moderation.v0.json';

// plain page: the app's own code is not loaded here
export const csr = false;

/**
 * MD-20 (F170). Made-up reports only. Nothing is stored and no real queue is read: his picks travel in the address (`a`, one letter each),
 * so a practice item can't end up in a real queue, or a real one here. Nobody sees how he did.
 */
const PICK = { k: 'keep', r: 'remove', l: 'leave' } as const;
export const load: PageServerLoad = ({ locals, url }) => {
  requireStaff(locals, ['moderator', 'admin'], 'moderator role');
  const items = cfg.practice, a = [...(url.searchParams.get('a') ?? '')].filter((c): c is keyof typeof PICK => c in PICK).slice(0, items.length);
  const label = (id?: string) => mod.rules.find((r) => r.id === id)?.label ?? null;
  const answer = (i: number) => ({ kind: items[i].kind, text: items[i].text, picked: PICK[a[i]], best: items[i].best, why: items[i].why, rule: label((items[i] as { rule?: string }).rule) });
  const next = items[a.length];
  return { a: a.join(''), of: items.length, last: a.length ? answer(a.length - 1) : null, item: next ? { kind: next.kind, text: next.text, reason: next.reason } : null, all: next ? [] : a.map((_, i) => answer(i)) };
};
