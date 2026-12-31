// semgrep --test fixture for the two consent-before-special-write rules (never imported by the app)
declare const pool: { query: (sql: string | { text: string; values: unknown[] }, args?: unknown[]) => Promise<unknown> };
declare function hasConsent(a: string, p: string): Promise<boolean>;
declare function log(): void;
declare function q(sql: string, params: unknown[]): Promise<unknown>;
declare function withTx(fn: (c: typeof pool) => Promise<unknown>): Promise<unknown>;
const MODULE_SQL = `INSERT INTO clinical.checkins (account_ref) VALUES ($1)`;

export async function gatedEarly(a: string) {
  if (!(await hasConsent(a, 'special_info_feelings'))) return { ok: false };
  // ok: mcsa-consent-before-checkin-write
  await pool.query(`INSERT INTO clinical.checkins (account_ref) VALUES ($1)`, [a]);
}

export async function gatedEarlyBareReturn(a: string) {
  if (!(await hasConsent(a, 'special_info_feelings'))) return;
  // ok: mcsa-consent-before-checkin-write
  await pool.query(`INSERT INTO clinical.checkins (account_ref) VALUES ($1)`, [a]);
}

export async function gatedThrow(a: string) {
  if (!(await hasConsent(a, 'special_info_feelings'))) throw new Error('consent_required');
  // ok: mcsa-consent-before-checkin-write
  await pool.query(`INSERT INTO clinical.checkins (account_ref) VALUES ($1)`, [a]);
}

export async function gatedBlock(a: string) {
  if (await hasConsent(a, 'crisis_features')) {
    // ok: mcsa-consent-before-review-item-write
    await pool.query(`INSERT INTO clinical.review_items (account_ref) VALUES ($1)`, [a]);
  }
}

export async function ungated(a: string) {
  // ruleid: mcsa-consent-before-checkin-write
  await pool.query(`INSERT INTO clinical.checkins (account_ref) VALUES ($1)`, [a]);
}

export async function checkedAfter(a: string) {
  // ruleid: mcsa-consent-before-review-item-write
  await pool.query(`INSERT INTO clinical.review_items (account_ref) VALUES ($1)`, [a]);
  await hasConsent(a, 'crisis_features');
}

export async function insideTheRefusal(a: string) {
  if (!(await hasConsent(a, 'special_info_feelings'))) {
    // ruleid: mcsa-consent-before-checkin-write
    await pool.query(`INSERT INTO clinical.checkins (account_ref) VALUES ($1)`, [a]);
  }
}

export async function refusalThatDoesNotStop(a: string) {
  if (!(await hasConsent(a, 'special_info_feelings'))) { log(); }
  // ruleid: mcsa-consent-before-checkin-write
  await pool.query(`INSERT INTO clinical.checkins (account_ref) VALUES ($1)`, [a]);
}

export async function inTheElse(a: string) {
  if (await hasConsent(a, 'crisis_features')) {
    log();
  } else {
    // ruleid: mcsa-consent-before-review-item-write
    await pool.query(`INSERT INTO clinical.review_items (account_ref) VALUES ($1)`, [a]);
  }
}

export async function wrongPurposeForCheckin(a: string) {
  if (!(await hasConsent(a, 'crisis_features'))) return;
  // ruleid: mcsa-consent-before-checkin-write
  await pool.query(`INSERT INTO clinical.checkins (account_ref) VALUES ($1)`, [a]);
}

export async function wrongPurposeForReviewItem(a: string) {
  if (await hasConsent(a, 'special_info_feelings')) {
    // ruleid: mcsa-consent-before-review-item-write
    await pool.query(`INSERT INTO clinical.review_items (account_ref) VALUES ($1)`, [a]);
  }
}

export async function lowerCaseAndQuoted(a: string) {
  // ruleid: mcsa-consent-before-checkin-write
  await pool.query(`insert into "clinical"."checkins" (account_ref) values ($1)`, [a]);
}

export async function queryObject(a: string) {
  // ruleid: mcsa-consent-before-checkin-write
  await pool.query({ text: `INSERT INTO clinical.checkins (account_ref) VALUES ($1)`, values: [a] });
}

export async function otherTable(a: string) {
  // ok: mcsa-consent-before-checkin-write
  await pool.query(`INSERT INTO clinical.ticket_events (ticket_id) VALUES ($1)`, [a]);
}

// L903c: an INSERT built as a template literal WITH ${...} interpolation is still an INSERT
export async function interpolatedCheckin(a: string, cols: string) {
  // ruleid: mcsa-consent-before-checkin-write
  await pool.query(`INSERT INTO clinical.checkins (account_ref, ${cols}) VALUES ($1)`, [a]);
}

export async function interpolatedReviewItemObject(a: string, cols: string) {
  // ruleid: mcsa-consent-before-review-item-write
  await pool.query({ text: `INSERT INTO clinical.review_items (account_ref, ${cols}) VALUES ($1)`, values: [a] });
}

export async function reviewItemObject(a: string) {
  // ruleid: mcsa-consent-before-review-item-write
  await pool.query({ text: `INSERT INTO clinical.review_items (account_ref) VALUES ($1)`, values: [a] });
}

export async function interpolatedInTheElse(a: string, cols: string) {
  if (await hasConsent(a, 'special_info_feelings')) {
    log();
  } else {
    // ruleid: mcsa-consent-before-checkin-write
    await pool.query(`INSERT INTO clinical.checkins (account_ref, ${cols}) VALUES ($1)`, [a]);
  }
}

export async function interpolatedGated(a: string, cols: string) {
  if (!(await hasConsent(a, 'special_info_feelings'))) return;
  // ok: mcsa-consent-before-checkin-write
  await pool.query(`
    INSERT INTO clinical.checkins (account_ref, ${cols}) VALUES ($1)`, [a]);
}

// L903c: each early-exit and block form, for each table, is an OK case of its own (deleting one exclusion must fail --test)
export async function checkinInBlock(a: string) {
  if (await hasConsent(a, 'special_info_feelings')) {
    // ok: mcsa-consent-before-checkin-write
    await pool.query(`INSERT INTO clinical.checkins (account_ref) VALUES ($1)`, [a]);
  }
}

export async function reviewItemEarly(a: string) {
  if (!(await hasConsent(a, 'crisis_features'))) return { ok: false };
  // ok: mcsa-consent-before-review-item-write
  await pool.query(`INSERT INTO clinical.review_items (account_ref) VALUES ($1)`, [a]);
}

export async function reviewItemEarlyBare(a: string) {
  if (!(await hasConsent(a, 'crisis_features'))) return;
  // ok: mcsa-consent-before-review-item-write
  await pool.query(`INSERT INTO clinical.review_items (account_ref) VALUES ($1)`, [a]);
}

export async function reviewItemThrow(a: string) {
  if (!(await hasConsent(a, 'crisis_features'))) throw new Error('consent_required');
  // ok: mcsa-consent-before-review-item-write
  await pool.query(`INSERT INTO clinical.review_items (account_ref) VALUES ($1)`, [a]);
}

// L903d (gate): the ELSE branch holding some OTHER query is fine; only the target INSERT there is a finding (pins the inner regex)
export async function elseOtherTable(a: string) {
  if (await hasConsent(a, 'special_info_feelings')) {
    log();
  } else {
    // ok: mcsa-consent-before-checkin-write
    await pool.query(`INSERT INTO clinical.ticket_events (ticket_id) VALUES ($1)`, [a]);
  }
}

export async function elseSelectReviewItems(a: string) {
  if (await hasConsent(a, 'crisis_features')) {
    log();
  } else {
    // ok: mcsa-consent-before-review-item-write
    await pool.query(`SELECT 1 FROM clinical.review_items WHERE account_ref = $1`, [a]);
  }
}

// L903g (gate minors 6/9/13/14): SQL in a module or local const, a query wrapper, an UPDATE of checkins
export async function moduleConst(a: string) {
  // ruleid: mcsa-consent-before-checkin-write
  await pool.query(MODULE_SQL, [a]);
}

export async function localConst(a: string) {
  const SQL = `INSERT INTO clinical.review_items (account_ref) VALUES ($1)`;
  // ruleid: mcsa-consent-before-review-item-write
  await pool.query(SQL, [a]);
}

export async function viaWrapper(a: string) {
  // ruleid: mcsa-consent-before-checkin-write
  await q(`INSERT INTO clinical.checkins (account_ref) VALUES ($1)`, [a]);
}

export async function updateCheckin(a: string) {
  // ruleid: mcsa-consent-before-checkin-write
  await pool.query(`UPDATE clinical.checkins SET mood_enc = $2 WHERE account_ref = $1`, [a, 'x']);
}

export async function moduleConstGated(a: string) {
  if (!(await hasConsent(a, 'special_info_feelings'))) return;
  // ok: mcsa-consent-before-checkin-write
  await pool.query(MODULE_SQL, [a]);
}

export async function wrapperGated(a: string) {
  if (await hasConsent(a, 'special_info_feelings')) {
    // ok: mcsa-consent-before-checkin-write
    await q(`INSERT INTO clinical.checkins (account_ref) VALUES ($1)`, [a]);
  }
}

// L903h: a gated INSERT inside a closure handed to a wrapper: only the inner call is judged
export async function inTransaction(a: string) {
  // ok: mcsa-consent-before-checkin-write
  await withTx(async (c) => {
    if (!(await hasConsent(a, 'special_info_feelings'))) return;
    // ok: mcsa-consent-before-checkin-write
    await c.query(`INSERT INTO clinical.checkins (account_ref) VALUES ($1)`, [a]);
  });
}

export async function inTransactionUngated(a: string) {
  // ok: mcsa-consent-before-checkin-write
  await withTx(async (c) => {
    // ruleid: mcsa-consent-before-checkin-write
    await c.query(`INSERT INTO clinical.checkins (account_ref) VALUES ($1)`, [a]);
  });
}

export async function inTransactionFunctionForm(a: string) {
  // ok: mcsa-consent-before-checkin-write
  await withTx(async function (c) {
    if (!(await hasConsent(a, 'special_info_feelings'))) return;
    // ok: mcsa-consent-before-checkin-write
    await c.query(`INSERT INTO clinical.checkins (account_ref) VALUES ($1)`, [a]);
  });
}

export async function theMapsOwnMark(id: string) {
  // ok: mcsa-consent-before-checkin-write
  await pool.query(`UPDATE clinical.checkins c SET on_map = true WHERE c.id = $1`, [id]);
}
export async function aFeelingBehindTheMapsMark(id: string) {
  // ruleid: mcsa-consent-before-checkin-write
  await pool.query(`UPDATE clinical.checkins c SET value = $2, on_map = true WHERE c.id = $1`, [id, 1]);
}
