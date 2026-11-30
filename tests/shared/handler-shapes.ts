/**
 * L395 (gate TR-11): ONE reading of "what is a handler in a SvelteKit route file", shared by the unit source check
 * (tests/unit/admin-handlers.test.ts) and the browser walk (tests/e2e/admin-gate.spec.ts), so a new handler shape cannot be
 * found by one and missed by the other. A route file with an export neither knows fails both (unclassifiedExports).
 */
export const strip = (t: string): string => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');

const HANDLER_SRC = String.raw`export (?:const|async function|function) (?:load|GET|POST|PUT|PATCH|DELETE|HEAD|OPTIONS|fallback)\b|^\s+\w+: (?:async\s*)?\([^()]*\)\s*(?::\s*[^=]+)?=>|^\s+(?:async )?(?!(?:if|for|while|switch|catch|with|function|return)\b)\w+\s*\([^()]*\)\s*\{`;
/** Start index of every handler: load, endpoint methods, fallback, and each form action (arrow or method form). */
export const handlerStarts = (src: string): number[] => [...src.matchAll(new RegExp(HANDLER_SRC, 'gm'))].map((m) => m.index ?? 0);

export const ENDPOINT_METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS', 'fallback'] as const;
/** Endpoint methods a +server.ts exports, async or not. */
export const endpointMethodNames = (src: string): string[] =>
  [...strip(src).matchAll(/export (?:const|async function|function) (GET|POST|PUT|PATCH|DELETE|HEAD|OPTIONS|fallback)\b/g)].map((m) => m[1]);
/** Form action names in a +page.server.ts: `name: async (`, `name: (`, `async name(` and `name(` all count. */
export function actionNames(src: string): string[] {
  const s = strip(src);
  const i = s.indexOf('export const actions');
  if (i < 0) return [];
  return [...s.slice(i).matchAll(/^\s+(?:(\w+): (?:async\s*)?\(|(?:async )?(?!(?:if|for|while|switch|catch|with|function|return)\b)(\w+)\s*\([^()]*\)\s*\{)/gm)].map((m) => m[1] ?? m[2]);
}
const KNOWN = new Set(['load', 'actions', 'prerender', 'ssr', 'csr', 'trailingSlash', 'config', 'entries', ...ENDPOINT_METHODS]);
/** Exported names a route file holds that neither reading classifies. Must be empty. */
export const unclassifiedExports = (src: string): string[] =>
  [...strip(src).matchAll(/export (?:const|let|async function|function|class) (\w+)/g)].map((m) => m[1]).filter((n) => !KNOWN.has(n));
