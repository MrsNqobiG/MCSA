// semgrep --test fixture for the two consent-before-special-write rules (never imported by the app)
declare const pool: { query: (sql: string | { text: string; values: unknown[] }, args?: unknown[]) => Promise<unknown> };
declare function hasConsent(a: string, p: string): Promise<boolean>;
declare function log(): void;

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
