// semgrep --test fixture for mcsa-consent-before-special-write (never imported by the app)
declare const pool: { query: (sql: string, args?: unknown[]) => Promise<unknown> };
declare function hasConsent(a: string, p: string): Promise<boolean>;

export async function gatedEarly(a: string) {
  if (!(await hasConsent(a, 'special_info_feelings'))) return { ok: false };
  // ok: mcsa-consent-before-special-write
  await pool.query(`INSERT INTO clinical.checkins (account_ref) VALUES ($1)`, [a]);
}

export async function gatedBlock(a: string) {
  if (await hasConsent(a, 'crisis_features')) {
    // ok: mcsa-consent-before-special-write
    await pool.query(`INSERT INTO clinical.review_items (account_ref) VALUES ($1)`, [a]);
  }
}

export async function ungated(a: string) {
  // ruleid: mcsa-consent-before-special-write
  await pool.query(`INSERT INTO clinical.checkins (account_ref) VALUES ($1)`, [a]);
}

export async function checkedAfter(a: string) {
  // ruleid: mcsa-consent-before-special-write
  await pool.query(`INSERT INTO clinical.review_items (account_ref) VALUES ($1)`, [a]);
  await hasConsent(a, 'crisis_features');
}

export async function otherTable(a: string) {
  // ok: mcsa-consent-before-special-write
  await pool.query(`INSERT INTO clinical.ticket_events (ticket_id) VALUES ($1)`, [a]);
}
