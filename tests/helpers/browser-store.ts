/** The browser's store, stood in for, with the one rule that counts: a transaction that writes waits for every earlier one on the same tables. */
type Req = { result?: unknown; error?: unknown; transaction?: unknown; onsuccess?: () => void; onerror?: () => void; onupgradeneeded?: () => void; addEventListener: (k: string, f: () => void) => void };
type Box = { rows: Map<unknown, unknown>; next: number; keyPath?: string; auto?: boolean };
type Store = { boxes: Map<string, Box>; version: number };
/** holds a transaction back until something else is done, so the bad moment is made on purpose */
export const hold: { before: (names: string[], mode: string) => Promise<unknown> | undefined; step: (what: string) => Promise<unknown> | undefined } = { before: () => undefined, step: () => undefined };
/** step: makes one kind of step (databases, open, mend (open with a version), get, getAll, count, add, put, delete, commit (what was written is really kept)) wait for this; a promise that never settles is a store that never answers, one that fails is a step that fails */
export const NEVER = new Promise<never>(() => {});
/** how many connections are open now */
export const connections = { open: 0 };

export function browserStore() {
  const dbs = new Map<string, Store>(), running: { names: string[]; mode: string; over: Promise<void> }[] = [];
  const request = () => { const heard: [string, () => void][] = []; const r: Req = { addEventListener: (k, f) => void heard.push([k, f]) }; return { r, tell: (k: 'success' | 'error' | 'upgradeneeded') => { r[`on${k}` as 'onsuccess']?.(); for (const [n, f] of heard) if (n === k) f(); } }; };
  const connection = ({ boxes, version }: Store) => { let shut = false; connections.open++; return {
    version, close() { if (!shut) connections.open--; shut = true; }, objectStoreNames: Object.assign([...boxes.keys()], { contains: (n: string) => boxes.has(n) }),
    createObjectStore: (n: string, o?: { keyPath?: string; autoIncrement?: boolean }) => { if (boxes.has(n)) throw new Error('ConstraintError'); boxes.set(n, { rows: new Map(), next: 1, keyPath: o?.keyPath, auto: o?.autoIncrement }); },
    transaction(which: string | string[], mode = 'readonly') {
      if (shut) throw new Error('InvalidStateError'); // as a browser does once the connection is closed
      if (mode !== 'readonly' && mode !== 'readwrite') throw new TypeError('no such mode');
      const names = [which].flat(), asks: (() => Promise<void>)[] = []; let open = true, end = () => {};
      const ahead = running.filter((t) => t.names.some((n) => names.includes(n)) && (mode !== 'readonly' || t.mode !== 'readonly')).map((t) => t.over);
      const me = { names, mode, over: new Promise<void>((ok) => { end = ok; }) }, held = hold.before(names, mode);
      const go = async () => {
        await held; if (!held) await Promise.all(ahead);
        for (let quiet = 0; quiet < 3; ) { const next = asks.shift(); if (next) { quiet = 0; await next(); if (!open) return; } else quiet++; await new Promise((ok) => setImmediate(ok)); } // over once nothing more is asked of it
        try { if (before.size) await hold.step('commit'); } catch (e) { undo(e); return; }
        if (!open) return; close(); tx.oncomplete?.();
      };
      const close = () => { if (!open) return; open = false; asks.length = 0; const i = running.indexOf(me); if (i >= 0) running.splice(i, 1); end(); };
      /** each table as it was before this transaction wrote to it */
      const before = new Map<Box, Map<unknown, unknown>>(), undo = (e: unknown) => { if (!open) return; for (const [b, rows] of before) b.rows = rows; close(); tx.error = e; queueMicrotask(() => tx.onabort?.()); };
      if (!held) running.push(me);
      const tx: { error?: unknown; oncomplete?: () => void; onabort?: () => void; abort: () => void; objectStore: (n: string) => Record<string, (...a: any[]) => Req> } = { abort: () => { if (!open) throw new Error('InvalidStateError'); undo(null); }, objectStore: (n: string) => {
        const b = boxes.get(n)!, ask = (what: string, f: () => unknown) => { if (!open) throw new Error('TransactionInactiveError'); const { r, tell } = request(); r.transaction = tx; asks.push(async () => { const slow = hold.step(what); try { if (mode === 'readonly' && ['add', 'put', 'delete'].includes(what)) throw new Error('ReadOnlyError'); if (slow) { await slow; if (!open) return; } if (['add', 'put', 'delete'].includes(what) && !before.has(b)) before.set(b, new Map(b.rows)); r.result = f(); tell('success'); } catch (e) { r.error = e; tell('error'); undo(e); } }); return r; };
        return {
          get: (k: unknown) => ask('get', () => b.rows.get(k)), getAll: () => ask('getAll', () => [...b.rows.values()]), count: () => ask('count', () => b.rows.size), delete: (k: unknown) => ask('delete', () => void b.rows.delete(k)), put: (v: unknown, k?: unknown) => ask('put', () => void b.rows.set(b.keyPath ? (v as Record<string, unknown>)[b.keyPath] : k, v)),
          add: (v: object, k?: unknown) => ask('add', () => { if (b.keyPath) { if (!b.auto) throw new Error('DataError'); const id = b.next++; b.rows.set(id, { ...v, [b.keyPath]: id }); return id; } if (b.rows.has(k)) throw new Error('ConstraintError'); b.rows.set(k, v); return k; })
        };
      } };
      void go();
      return tx;
    }
  }; };
  return {
    /** a store as something else left it, with these tables only */
    left: (name: string, tables: string[]) => { const boxes = new Map<string, Box>(); dbs.set(name, { boxes, version: 1 }); for (const t of tables) boxes.set(t, { rows: new Map(), next: 1, ...(t === 'keys' ? {} : { keyPath: 'id', auto: true }) }); },
    /** what is there now, seen from outside: each store's version and the rows of its tables */
    seen: (name: string) => { const d = dbs.get(name); return d && { version: d.version, tables: [...d.boxes.keys()].sort() }; },
    /** the keys of the rows in each of its tables */
    rows: (name: string) => Object.fromEntries([...dbs.get(name)!.boxes].map(([t, b]) => [t, [...b.rows.keys()]])),
    value: (name: string, table: string, key: unknown) => dbs.get(name)!.boxes.get(table)!.rows.get(key),
    /** another tab writes a value */
    write: (name: string, table: string, key: unknown, value: unknown) => void dbs.get(name)!.boxes.get(table)!.rows.set(key, value),
    databases: async () => { await hold.step('databases'); return [...dbs].map(([name, d]) => ({ name, version: d.version })); },
    open(name: string, wanted?: number) {
      const { r, tell } = request(), fail = (e: unknown) => { r.result = undefined; r.error = e; tell('error'); };
      setImmediate(async () => {
        try { await hold.step(wanted ? 'mend' : 'open'); } catch (e) { fail(e); return; }
        const had = dbs.get(name), version = wanted ?? had?.version ?? 1;
        if (had && version < had.version) { fail(new Error('VersionError')); return; }
        if (had && version === had.version) { r.result = connection(had); tell('success'); return; }
        const now: Store = { boxes: new Map(had?.boxes), version }, made = connection(now); let over = false;
        dbs.set(name, now); r.result = made; r.transaction = { abort: () => { over = true; } };
        try { tell('upgradeneeded'); } catch { over = true; } // a table that is there already can't be made: the step is undone
        r.transaction = null;
        if (!over) { tell('success'); return; }
        made.close(); if (had) dbs.set(name, had); else dbs.delete(name); fail(new Error('AbortError'));
      });
      return r;
    }
  };
}
