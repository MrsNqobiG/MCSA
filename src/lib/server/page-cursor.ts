/**
 * Keyset page cursors, one shape for every paged list (GCF-02 /moderate reports, F-08 room posts):
 * "<created_at as ISO with microseconds>|<row uuid>" of the last row shown. Microseconds, because a millisecond
 * JavaScript Date would skip or repeat rows written in the same millisecond. Anything else is refused, so a cursor
 * from the address bar never reaches SQL as it was typed.
 */
const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3,6}Z$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function parseCursor(cursor: string, what = 'page'): { at: string; id: string } {
  const [at, id, extra] = cursor.split('|');
  if (extra !== undefined || !ISO.test(at ?? '') || Number.isNaN(Date.parse(at)) || !UUID.test(id ?? '')) throw new Error(`bad ${what} cursor`);
  return { at, id };
}

/** The SQL expression that renders a timestamptz column as the cursor's time part (UTC, microseconds). */
export const cursorAtSql = (col: string) => `to_char(${col} AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"')`;
export const makeCursor = (at: string, id: string) => `${at}|${id}`;
/** A light pre-check for a cursor arriving in a URL (length and alphabet), before parseCursor. */
export const looksLikeCursor = (s: string) => s.length <= 100 && /^[0-9TZ:.-]+\|[0-9a-f-]{36}$/i.test(s);
