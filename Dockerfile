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
WORKDIR /app
RUN groupadd -r mcsa && useradd -r -g mcsa mcsa && mkdir -p /data && chown mcsa:mcsa /data
# G20: the runtime only runs `node build/index.js`. The npm, npx and corepack the base image bundles are never used here
# and carried every Node finding trivy reported in the image (brace-expansion, cross-spawn, tar), so they are removed.
RUN rm -rf /usr/local/lib/node_modules/npm /usr/local/lib/node_modules/corepack /usr/local/bin/npm /usr/local/bin/npx /usr/local/bin/corepack /usr/local/bin/yarn /usr/local/bin/yarnpkg /usr/local/bin/pnpm /usr/local/bin/pnpx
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
