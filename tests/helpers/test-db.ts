/** A file that rewrites or locks a whole database runs only where EVERY address it may use is a test database on this machine: one wrong login is enough. */
const STORES = ['OPERATIONAL', 'CLINICAL', 'AUDIT', 'OWNER', 'MONITOR'] as const;
const isTest = (url: string | undefined, ci: boolean) => {
  if (!url || !URL.canParse(url)) return false;
  const u = new URL(url);
  return ['localhost', '127.0.0.1'].includes(u.hostname) && (/[/_-](test|fault|disposable)([_-]|$)/.test(u.pathname) || (ci && u.pathname === '/mcsa'));
};
export const everyStoreIsTest = (env: Record<string, string | undefined>): boolean => STORES.every((s) => isTest(env[`PG_URL_${s}`], env.GITHUB_ACTIONS === 'true'));
/** Said at the top of every such file, before any connection: docs/HANDOVER.md names the words a disposable database's name must hold. */
export function onlyOnTestDb(haveDb: boolean, file: string, env: Record<string, string | undefined> = process.env): void {
  if (haveDb && !everyStoreIsTest(env)) throw new Error(`${file}: not a test database on this machine (its name must hold "test", "fault" or "disposable", in every PG_URL_*); nothing was run`);
}
