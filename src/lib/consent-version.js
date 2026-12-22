/**
 * SG2: the version of the consent words on his screen, worked out on the phone the way consent-wording.ts does on the
 * server, so the record points at the words he saw and not at the server's words of the moment it arrived.
 * @param {string} purpose @param {string} words @returns {Promise<string>}
 */
export async function wordingVersion(purpose, words) {
  const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${purpose}\n${words}`));
  return Array.from(new Uint8Array(h).slice(0, 8), (b) => b.toString(16).padStart(2, '0')).join('');
}
