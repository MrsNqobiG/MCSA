// G21: the deploy release step, without a shell (the distroless runtime image has none).
// Runs the migrations, then provisions the store roles — the same two steps, in the same order, that fly.toml's
// release_command used to chain with `&&`. Stops at the first failure with that step's exit code.
import { execFileSync } from 'node:child_process';

for (const step of ['tools/migrate.mjs', 'tools/provision-db.mjs']) {
  try {
    execFileSync(process.execPath, [step], { stdio: 'inherit' });
  } catch (e) {
    console.error(`release: ${step} failed`);
    process.exit(typeof e.status === 'number' && e.status > 0 ? e.status : 1);
  }
}
