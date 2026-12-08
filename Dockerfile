# MCSA — production image (SvelteKit adapter-node). Built by CI on every run so it cannot drift.
# No secrets in the image: everything arrives as environment at run time (CLAUDE.md §4).
FROM node:22-bookworm-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
# gen-tokens / gen-i18n / gen-crisis-card run inside `npm run build`
RUN npm run build && npm prune --omit=dev

FROM node:22-bookworm-slim
ENV NODE_ENV=production PORT=8080 HOST=0.0.0.0 BODY_SIZE_LIMIT=1048576
# L927: on SIGTERM, adapter-node drains HTTP for up to SHUTDOWN_TIMEOUT s, then background ticks get up to 8 s
# (src/lib/server/background.ts): 18 s in all, inside the platform's stop grace (checked in tests/tier1/graceful-shutdown.test.ts)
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
