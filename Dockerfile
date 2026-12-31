# MCSA — production image (SvelteKit adapter-node). Built by CI on every run so it cannot drift.
# No secrets in the image: everything arrives as environment at run time (CLAUDE.md §4).
FROM node:22-trixie-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
# L716: npm 10 (this image's own) refuses the lockfile; npm 11 resolves it. Pinned.
RUN npm install -g npm@11.21.3 --no-audit --no-fund && npm ci --no-audit --no-fund
COPY . .
# gen-tokens / gen-i18n / gen-crisis-card run inside `npm run build`
RUN npm run build && npm prune --omit=dev
# G21: distroless has no shell, so the runtime's writable /data dir is made here and copied over with its owner
RUN mkdir -p /data-empty

# G21 (operator, 20 Dec 2026: "Switch to distroless"): the runtime is Google's distroless Node 22. No shell, no package
# manager, no npm/corepack: the bookworm-slim runtime carried 10 unfixable Debian findings and the bundled npm's 35.
# G22: Debian 13 (trivy: 0 HIGH/CRITICAL on 21 Dec 2026; the Debian 12 image still shipped glibc/OpenSSL builds older
# than Debian's fixes), and the build stage is Debian 13 too, so argon2's glibc prebuild meets the C library it expects.
# Pinned by digest (tag nonroot, read from gcr.io 21 Dec 2026); bump the digest deliberately, never float the tag.
# ENTRYPOINT is cleared and node named by its absolute path, so a release or ssh command (fly.toml, docs/DEPLOY.md)
# runs exactly what it says. Runs as the image's built-in non-root user 65532.
FROM gcr.io/distroless/nodejs22-debian13:nonroot@sha256:985b7a195968208e02e7af9713e0941b395b71a0cc861f218991076a73a28533
# BODY_SIZE_LIMIT is 6 MB for one thing only, a professional's paper (5 MB, experts.ts); body-cap.ts holds everything else at 1 MB
ENV NODE_ENV=production PORT=8080 HOST=0.0.0.0 BODY_SIZE_LIMIT=6291456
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
# F231: a professional's papers live on the same volume; inside the container they would be lost at every deploy
ENV CREDENTIAL_DIR=/data/credentials
USER 65532:65532
EXPOSE 8080
ENTRYPOINT []
CMD ["/nodejs/bin/node", "build/index.js"]
