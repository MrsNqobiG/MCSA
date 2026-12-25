import { svelte } from '@sveltejs/vite-plugin-svelte';
export default { plugins: [svelte({ compilerOptions: { css: 'injected' } })], build: { ssr: 'entry.js', outDir: 'dist' }, ssr: { noExternal: true } };
