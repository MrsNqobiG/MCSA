// N37 / MS-14: his real blocked list. A failure or timeout is an 'error' state, never an empty list or a false "unblocked".
const TIMEOUT_MS = 12_000;
export type Blocks = { state: 'ok'; handles: string[] } | { state: 'signed_out' } | { state: 'error' };

export async function loadBlocks(fetchFn: typeof fetch, ms = TIMEOUT_MS): Promise<Blocks> {
  try {
    const r = await fetchFn('/api/dm/blocks', { signal: AbortSignal.timeout(ms) });
    if (r.status === 401) return { state: 'signed_out' };
    const j = await r.json();
    if (!r.ok || !j?.ok || !Array.isArray(j.handles)) return { state: 'error' };
    return { state: 'ok', handles: j.handles.filter((h: unknown): h is string => typeof h === 'string') };
  } catch {
    return { state: 'error' };
  }
}

/** True only when the server says the block is gone. */
export async function unblock(fetchFn: typeof fetch, handle: string, ms = TIMEOUT_MS): Promise<boolean> {
  try {
    const r = await fetchFn('/api/dm', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ block: handle, on: false }), signal: AbortSignal.timeout(ms) });
    const j = await r.json();
    return r.ok && j?.ok === true && j.blocked === false;
  } catch {
    return false;
  }
}
