/**
 * L885 — is this svelte-check line about something that isn't there: a name, a file, or an export? Such a line is never let off,
 * however far the total is below its baseline: two branches can join without a clash while one deletes a function and the other calls it.
 */
/** @param {string} line */
export const unknownName = (line) => / ERROR "/.test(line) && /Cannot find name |Cannot find module |has no exported member|but it is not exported|has no default export|No value exists in scope/.test(line);
