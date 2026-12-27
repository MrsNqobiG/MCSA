// G21: the deploy release step, without a shell (the distroless runtime image has none).
// First the settings: the check the server makes at its first request, and that there is a field key (src/lib/server/env.ts, bundled by `npm run build`), so a
// release with a wrong key ring or a missing setting stops here and the version that works stays up. It prints setting names only.
// Then runs the migrations, then provisions the store roles — the same two steps, in the same order, that fly.toml's
// release_command used to chain with `&&`. Stops at the first failure with that step's exit code.
// Last, whether these keys open what is stored (L942): a well-formed but wrong key would otherwise go live and close every man's words.
// It prints how many keys, never which value. A person who has read the runbook can let it through: RELEASE_WITH_KEY_PROBLEMS=true.
import { execFileSync } from 'node:child_process';

try {
  (await import('../build/tools/settings.mjs')).releaseEnv();
} catch (e) {
  console.error(String(e?.message).startsWith('REFUSING TO START') ? e.message : `release: the settings could not be checked (${e?.code ?? 'no code'})`);
  process.exit(1);
}

for (const step of ['tools/migrate.mjs', 'tools/provision-db.mjs']) {
  try {
    execFileSync(process.execPath, [step], { stdio: 'inherit' });
  } catch (e) {
    console.error(`release: ${step} failed`);
    process.exit(typeof e.status === 'number' && e.status > 0 ? e.status : 1);
  }
}

const LIMIT_MS = 60_000;
const late = new Promise((_, no) => setTimeout(() => no(new Error('late')), LIMIT_MS).unref());
let k = null;
try { k = await Promise.race([(await import('../build/tools/field-reseal.mjs')).keyProblems(), late]); } catch { /* said below */ }
if (!k || k.unchecked) console.error('release: NOT CHECKED: whether the keys open what is stored could not be asked for every column. Look at "key problems" on the monitor after this release.');
const faults = !k ? [] : [k.noKey && 'this server has no field key', k.missing.length && `stored values need ${k.missing.length} key(s) that are not in FIELD_KEYS`, k.wrong.length && `${k.wrong.length} key(s) do not open the staff values under them (another key under that id, or a damaged value)`, k.oldFormat && 'older values are stored, and ALLOW_LEGACY_FIELD_FORMAT=false keeps them closed'].filter(Boolean);
for (const f of faults) console.error(`release: ${f}`);
if (faults.length) console.error('release: see "Values that do not open" in docs/runbooks/field-key-rotation.md.');
const letThrough = process.env.RELEASE_WITH_KEY_PROBLEMS === 'true';
if (faults.length && letThrough) console.error('release: RELEASE_WITH_KEY_PROBLEMS=true, so it goes on. Take that setting away again after this release.');
process.exit(faults.length && !letThrough ? 1 : 0); // said out loud: the check leaves database connections open, and the release would wait for them
