/**
 * L1602: adapter-node hands every request straight to the app. As the server is built, its one line for that goes through firstLook() first
 * (src/lib/server/first-look.ts). If the line is not found, the build stops. Guards: tests/unit/first-look.test.ts, tests/tier1/sent-is-finished.test.ts.
 */
const LINES = "return handler(req, res, () => {\n\t\tres.statusCode = 404;\n\t\tres.end();\n\t});";

/** @param {string} code */
export function addFirstLook(code) {
  if (code.split(LINES).length !== 2) throw new Error('first-look: adapter-node no longer has the request line this changes; look at it again (L1602)');
  return `import { firstLook } from '$lib/server/first-look';\n` + code.replace(LINES, () => LINES.replace('return handler', 'return firstLook(req, res, () => handler').replace(/\);$/, '));'));
}

/** @returns {import('vite').Plugin} */
export function firstLookPlugin() {
  return { name: 'mcsa-first-look', apply: 'build', transform: (code, id) => (/@sveltejs\/adapter-node\/src\/index\.js$/.test(id.replaceAll('\\', '/')) ? { code: addFirstLook(code), map: null } : null) };
}
