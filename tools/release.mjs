// G21: the deploy release step, without a shell (the distroless runtime image has none).
// First the settings: the check the server makes at its first request, and that there is a field key (src/lib/server/env.ts, bundled by `npm run build`), so a
// release with a wrong key ring or a missing setting stops here and the version that works stays up. It prints setting names only.
// Then runs the migrations, then provisions the store roles — the same two steps, in the same order, that fly.toml's
// release_command used to chain with `&&`. Stops at the first failure with that step's exit code.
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
