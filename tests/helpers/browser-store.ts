/** The browser's store, stood in for, with the one rule that counts: a transaction that writes waits for every earlier one on the same tables. */
type Req = { result?: unknown; error?: unknown; transaction?: unknown; onsuccess?: () => void; onerror?: () => void; onupgradeneeded?: () => void; addEventListener: (k: string, f: () => void) => void };
type Box = { rows: Map<unknown, unknown>; next: number; keyPath?: string };
/** holds a transaction back until something else is done, so the bad moment is made on purpose */
export const hold: { before: (names: string[], mode: string) => Promise<unknown> | undefined } = { before: () => undefined };

export function browserStore() {
  const dbs = new Map<string, Map<string, Box>>(), running: { names: string[]; mode: string; over: Promise<void> }[] = [];
  const request = () => { const heard: [string, () => void][] = []; const r: Req = { addEventListener: (k, f) => void heard.push([k, f]) }; return { r, tell: (k: 'success' | 'error' | 'upgradeneeded') => { r[`on${k}` as 'onsuccess']?.(); for (const [n, f] of heard) if (n === k) f(); } }; };
  const connection = (boxes: Map<string, Box>) => { let shut = false; return {
    version: 1, close() { shut = true; }, objectStoreNames: Object.assign([...boxes.keys()], { contains: (n: string) => boxes.has(n) }),
    createObjectStore: (n: string, o?: { keyPath?: string }) => { const b: Box = { rows: new Map(), next: 1, keyPath: o?.keyPath }; boxes.set(n, b); },
    transaction(which: string | string[], mode = 'readonly') {
      if (shut) throw new Error('InvalidStateError'); // as a browser does once the connection is closed
      const names = [which].flat(), asks: (() => void)[] = []; let open = true, end = () => {};
      const ahead = running.filter((t) => t.names.some((n) => names.includes(n)) && (mode !== 'readonly' || t.mode !== 'readonly')).map((t) => t.over);
      const me = { names, mode, over: new Promise<void>((ok) => { end = ok; }) }, held = hold.before(names, mode);
      const go = async () => {
        await held; if (!held) await Promise.all(ahead);
        for (let quiet = 0; quiet < 3; ) { const next = asks.shift(); if (next) { quiet = 0; next(); } else quiet++; await new Promise((ok) => setImmediate(ok)); } // over once nothing more is asked of it
        open = false; running.splice(running.indexOf(me), 1); end();
      };
      if (!held) running.push(me);
      void go();
      return { objectStore: (n: string) => {
        const b = boxes.get(n)!, ask = (f: () => unknown) => { if (!open) throw new Error('TransactionInactiveError'); const { r, tell } = request(); asks.push(() => { try { r.result = f(); tell('success'); } catch (e) { r.error = e; tell('error'); } }); return r; };
        return {
          get: (k: unknown) => ask(() => b.rows.get(k)), getAll: () => ask(() => [...b.rows.values()]), count: () => ask(() => b.rows.size), delete: (k: unknown) => ask(() => void b.rows.delete(k)), put: (v: unknown, k?: unknown) => ask(() => void b.rows.set(b.keyPath ? (v as Record<string, unknown>)[b.keyPath] : k, v)),
          add: (v: object, k?: unknown) => ask(() => { if (b.keyPath) { const id = b.next++; b.rows.set(id, { ...v, [b.keyPath]: id }); return id; } if (b.rows.has(k)) throw new Error('ConstraintError'); b.rows.set(k, v); return k; })
        };
      } };
    }
  }; };
  return {
    databases: async () => [...dbs.keys()].map((name) => ({ name, version: 1 })),
    open(name: string) {
      const { r, tell } = request();
      setImmediate(() => { const made = !dbs.has(name); if (made) dbs.set(name, new Map()); r.result = connection(dbs.get(name)!); if (made) { tell('upgradeneeded'); r.result = connection(dbs.get(name)!); } tell('success'); });
      return r;
    }
  };
}
