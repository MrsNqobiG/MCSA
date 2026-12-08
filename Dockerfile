# MCSA — production image (SvelteKit adapter-node). Built by CI on every run so it cannot drift.
# No secrets in the image: everything arrives as environment at run time (CLAUDE.md §4).
# L929: the base image is pinned by digest (Docker Hub's index for node:22-bookworm-slim, read 8 Dec 2026); Dependabot
# (.github/dependabot.yml) proposes the next digest as a PR, through CI.
FROM node:22-bookworm-slim@sha256:be979e5523c76fa4d5ca4ebd3099078f220aa47ec39c48ad5b5df9314debd6eb AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --ignore-scripts --no-audit --no-fund
COPY . .
# gen-tokens / gen-i18n / gen-crisis-card run inside `npm run build`
RUN npm run build && npm prune --omit=dev

FROM node:22-bookworm-slim@sha256:be979e5523c76fa4d5ca4ebd3099078f220aa47ec39c48ad5b5df9314debd6eb
ENV NODE_ENV=production PORT=8080 HOST=0.0.0.0 BODY_SIZE_LIMIT=1048576
# L927/L928c: on SIGTERM adapter-node drains HTTP for up to SHUTDOWN_TIMEOUT s, then ticks get 8 s and pools 2 s: 20 s,
# under fly.toml's kill_timeout (30 s; Fly's default is only 5 s, docs/deploy/fly-facts-2026-12-08.md) and under the proposed
# render.yaml's fixed 30 s (docs/deploy/render-facts-2026-12-08.md), with margin (test: graceful-shutdown)
ENV SHUTDOWN_TIMEOUT=10
WORKDIR /app
RUN groupadd -r mcsa && useradd -r -g mcsa mcsa && mkdir -p /data && chown mcsa:mcsa /data
COPY --from=build --chown=mcsa:mcsa /app/build ./build
COPY --from=build --chown=mcsa:mcsa /app/node_modules ./node_modules
COPY --from=build --chown=mcsa:mcsa /app/package.json ./package.json
COPY --from=build --chown=mcsa:mcsa /app/db ./db
COPY --from=build --chown=mcsa:mcsa /app/tools ./tools
COPY --from=build --chown=mcsa:mcsa /app/config ./config
COPY --from=build --chown=mcsa:mcsa /app/docs/extracted ./docs/extracted
# AD1: the durable audit-write queue lives on a mounted volume, not in the container's ephemeral disk
ENV AUDIT_QUEUE_PATH=/data/audit-queue.jsonl
USER mcsa
EXPOSE 8080
CMD ["node", "build/index.js"]
