// L821: start for a host whose plan has no separate release step (Render's free plan, render.yaml). The image has no
// shell, so one script does both: the release step (migrations, then the store logins; both safe to repeat), then the
// server in this same process, so a stop signal reaches it. If the release step fails, no server starts.
import { execFileSync } from 'node:child_process';

try {
  execFileSync(process.execPath, ['tools/release.mjs'], { stdio: 'inherit' });
} catch {
  process.exit(1); // release.mjs has said which step
}
// The owner login can read every store. The server never needs it, so it does not get it.
delete process.env.PG_URL_OWNER;
await import('../build/index.js');
