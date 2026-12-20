# MCSA — production image (SvelteKit adapter-node). Built by CI on every run so it cannot drift.
# No secrets in the image: everything arrives as environment at run time (CLAUDE.md §4).
FROM node:22-bookworm-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
# gen-tokens / gen-i18n / gen-crisis-card run inside `npm run build`
RUN npm run build && npm prune --omit=dev
# G21: distroless has no shell, so the runtime's writable /data dir is made here and copied over with its owner
RUN mkdir -p /data-empty

# G21 (operator, 20 Dec 2026: "Switch to distroless"): the runtime is Google's distroless Node 22 on Debian 12 — the
# same Debian as the build stage, so argon2's glibc prebuild runs against the C library it was built for. No shell, no
# package manager, no npm/corepack: the bookworm-slim runtime carried 10 unfixable Debian findings and the bundled npm's
# 35. Pinned by digest (tag nonroot, read from gcr.io 20 Dec 2026); bump the digest deliberately, never float the tag.
# ENTRYPOINT is cleared and node named by its absolute path, so a release or ssh command (fly.toml, docs/DEPLOY.md)
# runs exactly what it says. Runs as the image's built-in non-root user 65532.
FROM gcr.io/distroless/nodejs22-debian12:nonroot@sha256:13593b7570658e8477de39e2f4a1dd25db2f836d68a0ba771251572d23bb4f8e
ENV NODE_ENV=production PORT=8080 HOST=0.0.0.0 BODY_SIZE_LIMIT=1048576
WORKDIR /app
COPY --from=build --chown=65532:65532 /data-empty /data
COPY --from=build --chown=65532:65532 /app/build ./build
COPY --from=build --chown=65532:65532 /app/node_modules ./node_modules
COPY --from=build --chown=65532:65532 /app/package.json ./package.json
COPY --from=build --chown=65532:65532 /app/db ./db
COPY --from=build --chown=65532:65532 /app/tools ./tools
COPY --from=build --chown=65532:65532 /app/config ./config
COPY --from=build --chown=65532:65532 /app/docs/extracted ./docs/extracted
# AD1: the durable audit-write queue lives on a mounted volume, not in the container's ephemeral disk
ENV AUDIT_QUEUE_PATH=/data/audit-queue.jsonl
USER 65532:65532
EXPOSE 8080
ENTRYPOINT []
CMD ["/nodejs/bin/node", "build/index.js"]
