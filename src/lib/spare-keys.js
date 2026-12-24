/**
 * N3 Your spare keys (F115): what "Copy all" hands the phone and what "Read them aloud" says. Pure, so both are tested
 * without a phone. The codes themselves are never changed, kept or sent anywhere by this file.
 */

/** One code a line and nothing else: a note he pastes these into must not say what they open. @param {readonly string[]} codes */
export const asText = (codes) => codes.join('\n');

/**
 * Read one character at a time, in fours, with which code it is first. A dash is a pause, never a word.
 * @param {readonly string[]} codes @returns {string[]}
 */
export function spokenLines(codes) {
  if (!codes.length) return [];
  const lines = [];
  for (const [i, code] of codes.entries()) {
    lines.push(`Code ${i + 1} of ${codes.length}.`);
    const chars = [...String(code)].filter((c) => /[A-Za-z0-9]/.test(c));
    for (let at = 0; at < chars.length; at += 4) lines.push(chars.slice(at, at + 4).join(', ') + '.');
  }
  lines.push('That was the last code.');
  return lines;
}
