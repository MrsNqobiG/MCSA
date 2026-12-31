// G21: the deploy release step, without a shell (the distroless runtime image has none).
// First the settings: the check the server makes at its first request, and that there is a field key (src/lib/server/env.ts, bundled by `npm run build`), so a
// release with a wrong key ring or a missing setting stops here and the version that works stays up. It prints setting names only.
// Then the migrations. Then whether these keys open what is stored (L942): a well-formed but wrong key would otherwise go live and close
// every man's words. Last the store roles: that step sets this release's database passwords, and a release that stops after it would lock out the
// version that stays up. Stops at the first failure with that step's exit code, and also when the key check could not finish. The key check prints how many keys, never which value. A person who has read the runbook can let it through, for the one reason he names:
// RELEASE_WITH_KEY_PROBLEMS=not-checked (nothing wrong was found, but not every column could be asked) or =wrong-keys (a key is missing or wrong).
import { execFileSync } from 'node:child_process';

try {
  const e = (await import('../build/tools/settings.mjs')).releaseEnv();
  // not a fault: right for a server that already holds words, until Step 0 of the runbook. Said, because nothing else would show that it was forgotten
  if (e?.FIELD_WRITE_FORMAT !== 'mcs2') console.log('release: FIELD_WRITE_FORMAT is not mcs2, so new values are still written in the old form, which is not tied to its row. A new server should have mcs2 from the start; for a server that already holds words see Step 0 in docs/runbooks/field-key-rotation.md.');
} catch (e) {
  console.error(String(e?.message).startsWith('REFUSING TO START') ? e.message : `release: the settings could not be checked (${e?.code ?? 'no code'})`);
  process.exit(1);
}

const run = (step, ...how) => {
  try {
    execFileSync(process.execPath, [step, ...how], { stdio: 'inherit' });
  } catch (e) {
    console.error(`release: ${step} failed`);
    process.exit(e.status > 0 ? e.status : 1);
  }
};
run('tools/migrate.mjs');

/** as the database owner, who has just run the migrations: the store logins may not exist yet, or not have this release's passwords */
const owner = Object.fromEntries(['PG_URL_OPERATIONAL', 'PG_URL_CLINICAL'].filter((n) => process.env[n] && process.env.PG_URL_OWNER).map((n) => [n, process.env.PG_URL_OWNER]));
const LIMIT_MS = 60_000;
let k = null;
try { k = JSON.parse(execFileSync(process.execPath, ['tools/key-check.mjs'], { env: { ...process.env, ...owner }, stdio: ['ignore', 'pipe', 'ignore'], timeout: LIMIT_MS, killSignal: 'SIGKILL', encoding: 'utf8' })); } catch { /* said below */ }
if (k?.badEntries) console.error(`release: ${k.badEntries} wrong entry or entries in config/field-values-lost.v0.json were left out: a mistyped column, hash or date. Those values still count as not opened.`);
const faults = !k ? [] : [k.noKey && 'this server has no field key', k.missing && `stored values need ${k.missing} key(s) that are not in FIELD_KEYS`, k.wrong && `${k.wrong} key(s) do not open the staff values under them (another key under that id, or a damaged value)`, k.oldFormat && 'older values are stored, and ALLOW_LEGACY_FIELD_FORMAT=false keeps them closed'].filter(Boolean);
// not checked is not right: a wrong key would go live unseen. It says so in its own words, so nobody goes looking for a wrong key
const notAsked = !k || Boolean(k.unchecked);
for (const f of faults) console.error(`release: ${f}`);
if (notAsked) console.error('release: NOT CHECKED: whether the keys open what is stored could not be asked for every column (the database was slow or did not answer). This does not say that a key is wrong. Run the release again. If it stays, look at the database first.');
if (faults.length) console.error('release: see "Values that do not open" in docs/runbooks/field-key-rotation.md.');
const said = process.env.RELEASE_WITH_KEY_PROBLEMS, needs = faults.length ? 'wrong-keys' : notAsked ? 'not-checked' : '';
if (said && !['not-checked', 'wrong-keys'].includes(said)) console.error('release: RELEASE_WITH_KEY_PROBLEMS knows two words, not-checked and wrong-keys. Any other lets nothing through.');
if (needs && said !== needs) process.exit(1);
if (needs) console.error(`release: RELEASE_WITH_KEY_PROBLEMS=${said}, so it goes on. Look for an open \`field_keys\` incident on the monitor.`);
if (said) console.error('release: RELEASE_WITH_KEY_PROBLEMS is still set. Take it away after this release, or it lets the next one through too.');

run('tools/provision-db.mjs', '--set-passwords'); // meant: these settings are the live ones
