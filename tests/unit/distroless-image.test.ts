import { describe, it, expect } from 'vitest';
import fs from 'node:fs';

/**
 * G21 (operator, 20 Dec 2026: "Switch to distroless"). The runtime image has no shell and no node on PATH, so:
 * no RUN step after its FROM, the base is pinned by digest, and every command that runs inside the image
 * (CMD, fly.toml's release_command, the ssh step in docs/DEPLOY.md) names /nodejs/bin/node and a file that exists.
 */
const docker = fs.readFileSync('Dockerfile', 'utf8');
const runtime = docker.slice(docker.lastIndexOf('\nFROM '));

describe('distroless runtime image (G21)', () => {
  it('the runtime stage is distroless Node 22 on Debian 13, pinned by digest, built on the same Debian', () => {
    expect(runtime).toMatch(/^\nFROM gcr\.io\/distroless\/nodejs22-debian13:nonroot@sha256:[0-9a-f]{64}\n/);
    expect(docker).toMatch(/^FROM node:22-trixie-slim AS build$/m);
  });
  it('has no RUN step (there is no shell to run it) and runs as the non-root user', () => {
    expect(runtime).not.toMatch(/^RUN /m);
    expect(runtime).toMatch(/^USER 65532:65532$/m);
  });
  it('clears the entrypoint and starts the server with node named by its absolute path', () => {
    expect(runtime).toMatch(/^ENTRYPOINT \[\]$/m);
    expect(runtime).toMatch(/^CMD \["\/nodejs\/bin\/node", "build\/index\.js"\]$/m);
  });
  it('every command run inside the image uses /nodejs/bin/node, needs no shell, and its script exists', () => {
    const fly = fs.readFileSync('fly.toml', 'utf8');
    const deploy = fs.readFileSync('docs/DEPLOY.md', 'utf8');
    const cmds = [
      ...[...fly.matchAll(/^\s*release_command = "([^"]+)"/gm)].map((m) => m[1]),
      ...[...deploy.matchAll(/fly ssh console -C "([^"]+)"/g)].map((m) => m[1])
    ];
    expect(cmds.length).toBeGreaterThanOrEqual(2);
    for (const c of cmds) {
      expect(c, c).toMatch(/^\/nodejs\/bin\/node \S+\.mjs$/);
      expect(c, c).not.toMatch(/&&|\|\||;|\|/);
      expect(fs.existsSync(c.split(' ')[1]), c).toBe(true);
    }
  });
  it('everything the runtime stage copies from the build stage is made there', () => {
    expect(docker).toMatch(/RUN mkdir -p \/data-empty/);
  });
});

/** F231 — what the app writes to disk must be on the mounted volume: anything inside the container is lost at the next release. */
it('the log queue and the papers of professionals are kept on the volume, not in the container', () => {
  const mount = /destination = "([^"]+)"/.exec(fs.readFileSync('fly.toml', 'utf8'))![1];
  for (const name of ['AUDIT_QUEUE_PATH', 'CREDENTIAL_DIR']) expect(new RegExp(`^ENV ${name}=(\\S+)$`, 'm').exec(runtime)?.[1] ?? '', name).toMatch(new RegExp(`^${mount}/`));
});
