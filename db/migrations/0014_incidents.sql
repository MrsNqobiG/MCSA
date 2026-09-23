-- AD5/AD6 (resilience addendum v1.1): the monitor RECORDS, a person DECIDES.
-- An incident opens automatically when a net-health detector fires in production, carrying the
-- alert's metadata — never content. The ratchet (RT) keeps it open until an approved guard exists.
-- An evidence pack opens automatically on a chain break, a decryption burst or a containment action,
-- with a visible clock for the operator: POPIA s22 requires notifying the Regulator and the affected
-- people "as soon as reasonably possible" — the system prepares and times; it never decides that a
-- breach occurred and never notifies anyone.
-- Both live in the monitor schema: the monitor credential may write here and nowhere else.
CREATE TABLE monitor.incidents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  opened_at timestamptz NOT NULL DEFAULT now(),
  detector text NOT NULL,
  class text NOT NULL,
  severity text NOT NULL,
  alert_summary jsonb NOT NULL,           -- counts, rates, thresholds only (the whitelisted alert keys)
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'guarded', 'closed')),
  guard text,                             -- the test / audit / detector that closes it (a human writes this)
  ledger_ref text,                        -- the BUILD_LEDGER entry that records the guard
  closed_at timestamptz,
  CHECK (status = 'open' OR guard IS NOT NULL)
);
CREATE INDEX incidents_open_idx ON monitor.incidents (status, detector);

CREATE TABLE monitor.evidence_packs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  opened_at timestamptz NOT NULL DEFAULT now(),  -- the s22 clock starts here: time elapsed is shown, no deadline is invented
  trigger text NOT NULL CHECK (trigger IN ('audit_chain_broken', 'decrypt_volume', 'containment')),
  alert_history jsonb NOT NULL,           -- the trigger detector's alerts over the preceding 24 h (metadata)
  affected_record_ids jsonb NOT NULL DEFAULT '[]'::jsonb, -- e.g. the first broken audit row id; never content
  containment_actions jsonb NOT NULL DEFAULT '[]'::jsonb, -- AD3 is not built: always empty for now
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'assessed', 'closed')),
  decision text,                          -- a person's: 'breach' | 'no breach', with their note
  decided_by text,
  decided_at timestamptz,
  CHECK (status = 'open' OR (decision IS NOT NULL AND decided_by IS NOT NULL AND decided_at IS NOT NULL))
);
CREATE INDEX evidence_packs_open_idx ON monitor.evidence_packs (status, trigger);
