#!/usr/bin/env node
/**
 * Bundles src/lib/server/field-reseal.ts for plain Node, so tools/rekey-fields.mjs runs in the production image, which has
 * neither src/ nor Vite. Part of `npm run build`. The app's own config is not loaded and no server is started: SvelteKit's
 * dev server writes every secret it is given to a file on disk. The bundle holds code only; settings are read from the
 * process when the tool runs (the same settings the server reads, never a .env file).
 */
import { build } from 'vite';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
await build({
  root, configFile: false, envFile: false, publicDir: false, logLevel: 'error',
  resolve: { alias: { $lib: `${root}src/lib` } },
  plugins: [{
    name: 'settings-from-the-process', enforce: 'pre',
    resolveId: (id) => (/(^|\/)private-env\.js$/.test(id) ? '\0private-env' : null),
    load: (id) => (id === '\0private-env' ? 'export const env = process.env;' : null)
  }],
  build: { ssr: 'src/lib/server/field-reseal.ts', outDir: 'build/tools', emptyOutDir: false, copyPublicDir: false, rollupOptions: { output: { entryFileNames: 'field-reseal.mjs', chunkFileNames: 'field-reseal-[hash].mjs' } } }
});
