/** Older phones have no AbortSignal.timeout: the call throws before anything is sent, so every send with a time limit would fail there and look like a
 *  lost answer. Brought in once by the app (hooks.client.ts) and once by the service worker. */
if (typeof AbortSignal !== 'undefined' && !AbortSignal.timeout) AbortSignal.timeout = (ms) => { const c = new AbortController(); setTimeout(() => c.abort(), ms); return c.signal; };
