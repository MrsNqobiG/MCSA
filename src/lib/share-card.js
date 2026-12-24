// F108 (HP-30): the card under words a man chose to share. The server keeps a fixed mark, never an address:
// 'help', or 'tool:<id>'. Here the mark becomes the link. A mark this build does not know gives null, so nothing shows.
import { toolById, toolHref } from './better-man-tools.js';

export const CARD = /^(help|tool:[a-z0-9-]{1,40})$/;

/** @param {unknown} card @returns {card is string} only 'help' or a tool this build has */
export function knownCard(card) {
  return typeof card === 'string' && CARD.test(card) && (card === 'help' || toolById(card.slice(5)) !== null);
}

/** @param {unknown} card @returns {{ href: string, label: string, help: boolean } | null} */
export function cardLink(card) {
  if (!knownCard(card)) return null;
  if (card === 'help') return { href: '/help', label: 'Help is here', help: true };
  const t = toolById(card.slice(5));
  return t ? { href: toolHref(t), label: `Try it: ${t.name}`, help: false } : null;
}
