/**
 * L634 (A5, operator 22 Nov: "See"): where a help request came from, as the on-call expert sees it. Read from the ticket's
 * 'created' event meta (routing metadata, nothing decrypted; never in analytics or logs). Only this fixed whitelist reaches
 * a page; the rest of that meta (other kinds carry staff ids) never does.
 */
export function originOf(raw: unknown): 'composer' | null {
  return raw === 'composer' ? 'composer' : null;
}
