type Me = { accountId: string; role: string };
/** the first bytes of a PDF, and nothing about anybody */
export const LETTER = Buffer.from('%PDF-1.4\n% made-up ethics letter for a test\n');
/** F400: a study opens only after its letter is there and the admin who opens it has opened that letter */
export async function letterRead(writer: Me, opener: Me, study: string): Promise<void> {
  const L = await import('../../src/lib/server/study-letter'), r = await L.putLetter(writer, study, LETTER);
  if (!r.ok) throw new Error(r.reason); if (!(await L.openLetter(opener, study))) throw new Error('no letter');
}
