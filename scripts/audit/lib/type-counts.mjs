/** What type-ratchet counts in one file (L121), apart from it so that a test can ask (L1015). */
export const anyCount = (/** @type {string} */ t) => (t.match(/:\s*any\b|\bas any\b|<any>|\bany\[\]/g) || []).length;

/** `any` inside another type: Record<string, any>, A | any. The count above never saw these. */
export function hiddenAny(/** @type {string} */ t) {
  const code = t.replace(/\/\*[\s\S]*?\*\/|(^|[^:\\])\/\/[^\n]*|'(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*"/g, '$1 ');
  return (code.match(/(?<=[<,|&]\s*)any\b(?=\s*[>,|&;)\]=])|(?<==\s*)any\b(?=\s*[|&])/g) || []).length - (code.match(/<any>/g) || []).length;
}

/** a request handler that reads a body and never holds it against a schema; JSON.parse only reads, it checks nothing */
export function readsUnchecked(/** @type {string} */ rel, /** @type {string} */ t) {
  const handler = (/\+server\.ts$/.test(rel) && /export const (POST|PUT|PATCH|DELETE)\b/.test(t)) || (/\+page\.server\.ts$/.test(rel) && /export const actions\b/.test(t));
  return handler && /request\.(json|formData|text)\(/.test(t) && !/(?<!\bJSON)\.(safeParse|parse)\(/.test(t);
}
