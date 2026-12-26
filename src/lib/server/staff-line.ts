import { isStaff, needsMfaEnrolment } from './authz';
import { statusLine } from './staff-status';

/**
 * X-24 (F257) — the line every staff page carries. Only for staff who are let in: a man who still asks to join, or who has no second
 * step yet, gets nothing. The status page says it all itself. A slow part never holds a staff page: after half a second (stand-in) the
 * line says it can't tell, and the answer is there for the next page.
 */
const PATIENCE_MS = 500;
type Line = { well: boolean; text: string };
export async function staffLine({ locals, url }: { locals: App.Locals; url: URL }, look: () => Promise<Line> = statusLine): Promise<{ staffStatus: Line | null }> {
  const here = url.pathname; // read first, so the line is asked for again on every page he opens
  if (here === '/staff/status' || !isStaff(locals.session, ['expert', 'moderator', 'admin']) || needsMfaEnrolment(locals.session)) return { staffStatus: null };
  let t: ReturnType<typeof setTimeout>;
  const late = new Promise<Line>((r) => { t = setTimeout(() => r({ well: false, text: "We can't tell how MCSA is doing right now." }), PATIENCE_MS); });
  return { staffStatus: await Promise.race([look(), late]).finally(() => clearTimeout(t)) };
}
