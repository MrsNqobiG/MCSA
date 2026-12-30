// F108 (HP-30): the card under words a man chose to share. The server keeps a fixed mark, never an address:
// 'help', or 'tool:<id>'. Here the mark becomes the link. A mark this build does not know gives null, so nothing shows.
import { toolById, toolHref } from './better-man-tools.js';

export const CARD = /^(help|tool:[a-z0-9-]{1,40})$/;
/** F386 (N110): in a private message only, a professional's card too: 'pro:<handle>'. F442: 'sticker' says the words are a sticker. */
export const DM_CARD = /^(help|sticker|tool:[a-z0-9-]{1,40}|pro:[A-Za-z0-9_]{3,24})$/;
/** @param {unknown} card @returns {string | null} the professional's handle */
export const proOf = (card) => (typeof card === 'string' && card.startsWith('pro:') && DM_CARD.test(card) ? card.slice(4) : null);

/** @param {unknown} card @returns {card is string} only 'help' or a tool this build has */
export function knownCard(card) {
  return typeof card === 'string' && CARD.test(card) && (card === 'help' || toolById(card.slice(5)) !== null);
}

/** @param {unknown} card @returns {{ href: string, label: string, help: boolean, pro?: boolean } | null} */
export function cardLink(card) {
  const pro = proOf(card);
  if (pro) return { href: `/pros/${pro}`, label: `See ${pro}, a professional`, help: false, pro: true };
  if (!knownCard(card)) return null;
  if (card === 'help') return { href: '/help', label: 'Help is here', help: true };
  const t = toolById(card.slice(5));
  return t ? { href: toolHref(t), label: `Try it: ${t.name}`, help: false } : null;
}
