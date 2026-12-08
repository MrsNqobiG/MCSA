/**
 * sql-scan.mjs — L924d: one SQL scanner shared by the migration runner (tools/migrate.mjs) and its lint
 * (scripts/audit/migration-lint.mjs), so both read a file the same way: comments removed; '…', E'…' (backslash
 * escapes), "…" and $tag$…$tag$ kept whole and never read as SQL; statements split at top-level semicolons.
 * L924e (gate): block comments nest, as in PostgreSQL; a $tag$ opens a quote only where it does not continue an
 * identifier ($ is an identifier character: a$b$ is one name); a semicolon inside parentheses (CREATE RULE … DO (a; b))
 * does not split. Not handled: a SQL-standard BEGIN ATOMIC … END body is split at its semicolons, and txnControl refuses
 * it outright rather than guess (write the function with a $$ body).
 */
/** True where a $ at i can open a dollar quote: not in the middle of an identifier. */
function dollarAt(s, i) { return !/[\p{L}\p{N}_$]/u.test(s[i - 1] ?? ''); }
/** An E'…' string: the quote follows E or e that is not the end of a longer identifier. */
function isEString(s, i) { return /[eE]/.test(s[i - 1] ?? '') && !/[\w$]/.test(s[i - 2] ?? ''); }

/** Split SQL into statements: [{ lead: leading `--` lines, code: the statement with comments removed }]. */
export function statements(text) {
  const out = [];
  let code = '';
  let lead = [];
  let atStart = true;
  let paren = 0;
  for (let i = 0; i < text.length;) {
    const c = text[i];
    const n = text[i + 1];
    if (c === '-' && n === '-') {
      const e = text.indexOf('\n', i);
      const end = e < 0 ? text.length : e;
      if (atStart) lead.push(text.slice(i, end).trim());
      i = end;
      continue;
    }
    if (c === '/' && n === '*') {
      let depth = 1;
      let j = i + 2;
      while (j < text.length && depth) { if (text[j] === '/' && text[j + 1] === '*') { depth++; j += 2; } else if (text[j] === '*' && text[j + 1] === '/') { depth--; j += 2; } else j++; }
      i = j; code += ' '; continue;
    }
    if (c === "'" || c === '"') {
      const esc = c === "'" && isEString(text, i);
      let j = i + 1;
      while (j < text.length) { if (esc && text[j] === '\\') { j += 2; continue; } if (text[j] === c) { if (text[j + 1] === c) { j += 2; continue; } break; } j++; }
      code += text.slice(i, j + 1); i = j + 1; atStart = false; continue;
    }
    if (c === '$' && dollarAt(text, i)) {
      const m = /^\$(?:[A-Za-z_]\w*)?\$/.exec(text.slice(i, i + 64));
      if (m) {
        const e = text.indexOf(m[0], i + m[0].length);
        const end = e < 0 ? text.length : e + m[0].length;
        code += text.slice(i, end); i = end; atStart = false; continue;
      }
    }
    if (c === '(') paren++;
    if (c === ')') paren = Math.max(0, paren - 1);
    if (c === ';' && !paren) { if (code.trim()) out.push({ lead, code: code.trim() }); code = ''; lead = []; atStart = true; i++; continue; }
    if (!/\s/.test(c)) atStart = false;
    code += c; i++;
  }
  if (code.trim()) out.push({ lead, code: code.trim() });
  return out;
}

/** Same length as `code`: string literals and $$ bodies blanked; with `parens`, everything inside (…) blanked too. */
export function blank(code, parens) {
  let o = '';
  let depth = 0;
  for (let i = 0; i < code.length;) {
    const c = code[i];
    if (c === "'" || (c === '$' && dollarAt(code, i) && /^\$(?:[A-Za-z_]\w*)?\$/.test(code.slice(i, i + 64)))) {
      let end;
      if (c === "'") { const esc = isEString(code, i); let j = i + 1; while (j < code.length) { if (esc && code[j] === '\\') { j += 2; continue; } if (code[j] === "'") { if (code[j + 1] === "'") { j += 2; continue; } break; } j++; } end = Math.min(j + 1, code.length); }
      else { const tag = /^\$(?:[A-Za-z_]\w*)?\$/.exec(code.slice(i, i + 64))[0]; const e = code.indexOf(tag, i + tag.length); end = e < 0 ? code.length : e + tag.length; }
      o += ' '.repeat(end - i); i = end; continue;
    }
    if (c === '"') { const e = code.indexOf('"', i + 1); const end = e < 0 ? code.length : e + 1; o += depth && parens ? ' '.repeat(end - i) : code.slice(i, end); i = end; continue; }
    if (c === '(') { depth++; o += parens && depth > 1 ? ' ' : '('; i++; continue; }
    if (c === ')') { o += parens && depth > 1 ? ' ' : ')'; depth = Math.max(0, depth - 1); i++; continue; }
    o += parens && depth ? ' ' : c; i++;
  }
  return o;
}

/** L924d: a top-level statement that controls the transaction would end the runner's bounded transaction early. */
export function txnControl(code) {
  const b = blank(code, true);
  return /^\s*(?:BEGIN|COMMIT|END|ROLLBACK|ABORT|SAVEPOINT|RELEASE|START\s+TRANSACTION|PREPARE\s+TRANSACTION)\b/i.test(b) || /\bBEGIN\s+ATOMIC\b/i.test(b);
}

/** L924f/L928c: a top-level SET / RESET of the bounds the runner sets for each file (or RESET ALL), any set_config()
 * call and any write to pg_settings would lift them (quoted names too; any mention of pg_settings is refused). Bodies of DO blocks and functions (EXECUTE '…', a function's own
 * SET clause) are NOT scanned: the per-statement timeout and the watchdog still end the file within its budget. */
const unquoted = (code) => blank(code).replace(/"/g, '');
const BOUNDS = '"?(?:lock_timeout|statement_timeout|idle_in_transaction_session_timeout|transaction_timeout)"?';
export function boundsReset(code) {
  const b = blank(code, true);
  return new RegExp(`^\\s*(?:SET\\s+(?:SESSION\\s+|LOCAL\\s+)?|RESET\\s+)${BOUNDS}(?![\\w"])`, 'i').test(b)
    || /^\s*RESET\s+ALL\b/i.test(b)
    // L928d: quotes stripped, so "set_config"( and "pg_settings" are the same names they are to PostgreSQL; any mention of
    // pg_settings at all is refused (UPDATE ONLY, MERGE, a CTE…): a migration has no reason to name it. Fail-closed.
    || /\bset_config\s*\(/i.test(unquoted(code))
    || /\bpg_settings\b/i.test(unquoted(code))
    // L928e: a Unicode-escaped name (U&"set\005fconfig", U&'…') hides the plain name from every check above: refused
    || /\bU&\s*["']/i.test(code.replace(/'(?:[^']|'')*'/g, (m) => (/^'/.test(m) ? "''" : m)).replace(/--[^\n]*/g, ''));
}
