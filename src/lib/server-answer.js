/**
 * A try that was not settled: may it have arrived all the same? Not when the phone itself was offline before it, and not when
 * it was turned away: a 4xx, or our own server's 503. A time limit, a line cut on the way, a 500 or a page from something in between: it may have.
 * @param {{ aborted: boolean, online: boolean, status?: number, json?: unknown }} t `online`: read before the try, since a line that drops after it has left also reads offline
 */
export const mayHaveArrived = ({ aborted, online, status, json }) =>
  aborted || (status === undefined ? online : !((status >= 400 && status < 500) || (status === 503 && /** @type {{ ok?: unknown } | null | undefined} */ (json)?.ok === false)));

/**
 * Did OUR server settle this request, or must the phone try again? (Light gate L141-148 blocker: a 429, 404 or 413
 * from the demo link's proxy counted as answered, and the kept help request was deleted.)
 * Only our own app settles a kept request:
 *  - 'sent': a 2xx whose JSON says ok:true;
 *  - 'refused': one of the app's DEFINITE refusals, where trying again can never help — a 400 with JSON ok:false (a
 *    malformed request), a 403 'consent_required' (he withdrew the switch), a 409 'queued_by_someone_else' (not his).
 * Everything else is 'retry', and the kept copy stays on the phone: a proxy's page, a rate limit, a gateway or server
 * error, a signed-out 401, and our own CSRF 403 'cross_origin' (a set-up fault such as a wrong ORIGIN, never his
 * refusal: step 4 review, 9 Nov).
 * @param {number} status @param {unknown} json the parsed body, or null when it was not JSON
 * @returns {'sent' | 'refused' | 'retry'}
 */
export function classifyAnswer(status, json) {
  const body = json && typeof json === 'object' ? /** @type {{ ok?: unknown, reason?: unknown }} */ (json) : null;
  if (status >= 200 && status < 300 && body?.ok === true) return 'sent';
  if (body?.ok !== false) return 'retry';
  if (status === 400) return 'refused';
  if (status === 403 && body.reason === 'consent_required') return 'refused';
  if (status === 409 && body.reason === 'queued_by_someone_else') return 'refused';
  return 'retry';
}
