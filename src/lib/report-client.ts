// F30 (N9): every Report button files through here: kept on his phone first, then sent, so a report is never lost to a bad line.
import { actSafe, whoHere, type Safe } from './message-store';
import { reportOutcome } from './safety-tools.js';

type About = Extract<Safe, { kind: 'report' }>['about'];
/** `who`: his handle when the page already knows it */
export async function fileReport(f: typeof fetch, about: About, ref: string, roomId: string | null, reason: string | null, who?: string): Promise<ReturnType<typeof reportOutcome>> {
  const r = await actSafe(f, { kind: 'report', who: who || await whoHere(f), at: Date.now(), about, ref, roomId, reason });
  return reportOutcome(r.state, r.reason, r.body);
}
