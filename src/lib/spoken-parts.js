/** F100, F146: a text in pieces the phone's voice can say, in its own words and order, nothing added.
 *  One piece per sentence or line: Android Chrome can cut one long utterance short. A very long sentence is cut at a
 *  space. Empty lines are dropped. */
/** @param {string} text @param {number} [max] @returns {string[]} */
export function spokenParts(text, max = 180) {
  const out = [];
  for (const line of String(text ?? '').split(/\n+/)) {
    for (const sentence of line.match(/[^.!?]+[.!?]*\s*/g) ?? []) {
      let rest = sentence.trim();
      while (rest.length > max) {
        const cut = rest.lastIndexOf(' ', max);
        const at = cut > 0 ? cut : max;
        out.push(rest.slice(0, at).trim());
        rest = rest.slice(at).trim();
      }
      if (rest) out.push(rest);
    }
  }
  return out;
}
