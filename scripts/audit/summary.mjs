/**
 * L156: the one line that says how the audits went, counted from the list that ran. Strict (CI, or --strict) treats a
 * SKIP as a failure: an audit that did not run proves nothing. An empty list is never a pass.
 * @param {[string, string][]} results [name, 'PASS' | 'FAIL' | 'SKIP']
 * @param {{ strict?: boolean }} opts
 * @returns {{ line: string, exit: number }}
 */
export function summarise(results, { strict = false }) {
  const n = (/** @type {string} */ s) => results.filter(([, x]) => x === s).length;
  const [pass, fail, skip] = [n('PASS'), n('FAIL'), n('SKIP')];
  const line = `${pass} of ${results.length} audits PASS` + (fail ? `, ${fail} FAIL` : '') + (skip ? `, ${skip} SKIP` : '');
  return { line, exit: !results.length || fail || (strict && skip) ? 1 : 0 };
}
