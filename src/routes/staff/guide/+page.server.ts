import type { PageServerLoad } from './$types';
import { requireStaff } from '$lib/server/authz';
import { HOUSE_RULES } from '$lib/server/fireside-community';
import cfg from '../../../../config/moderator-guide.v0.json';
import mod from '../../../../config/moderation.v0.json';

// plain page: the app's own code is not loaded here
export const csr = false;

/** MD-19 (F170). Text only: no man's data. ?q= keeps the lines that hold every word he looks for. */
export const load: PageServerLoad = ({ locals, url }) => {
  requireStaff(locals, ['moderator', 'admin'], 'moderator role', { learning: true });
  const q = (url.searchParams.get('q') ?? '').trim().slice(0, 60), words = q.toLowerCase().split(/\s+/).filter(Boolean);
  const all = [
    { title: 'House rules', lines: [...HOUSE_RULES] },
    { title: 'What a man reads when you remove something', lines: mod.rules.map((r) => `${r.label}: "${r.words}"`) },
    ...cfg.guide
  ];
  return { q, parts: all.map((p) => ({ title: p.title, lines: p.lines.filter((l) => words.every((w) => `${p.title} ${l}`.toLowerCase().includes(w))) })).filter((p) => p.lines.length) };
};
