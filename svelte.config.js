import adapter from '@sveltejs/adapter-node';

/** @type {import('@sveltejs/kit').Config} */
const config = {
  kit: {
    adapter: adapter(),
    // L63: a default of 'self' for every resource type, each named. Scripts stay 'self' + SvelteKit's
    // per-response nonce, never 'unsafe-inline' (CLAUDE.md §4). Styles allow inline because the design
    // is ~600 inline style attributes (the converted mock-up); style injection cannot run script.
    // No third party anywhere: no CDN, font, analytics or frame host is allowed, by construction.
    csp: {
      directives: {
        'default-src': ['self'],
        'script-src': ['self'],
        'style-src': ['self', 'unsafe-inline'],
        'img-src': ['self'],
        'font-src': ['self'],
        'connect-src': ['self'],
        'worker-src': ['self'],
        'manifest-src': ['self'],
        'form-action': ['self'],
        'frame-ancestors': ['none'],
        'object-src': ['none'],
        'base-uri': ['self']
      }
    }
  }
};

export default config;
