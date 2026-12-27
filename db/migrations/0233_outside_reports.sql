-- L980 (27 Dec 2026): N55, facts a person may have to report outside MCSA, and what a person decided. OPERATIONAL store. MCSA sends nothing.
-- facts_enc, why_enc, by_enc: encrypted. No man is named in a column; report_id is the report it came from. A colleague who leaves takes his name out, not the facts.
-- How long, who may ask to see it, and what a man is told: OPEN (lawyer).
-- Rollback: DROP TABLE operational.outside_reports;
CREATE TABLE operational.outside_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  kind text NOT NULL CHECK (kind IN ('child', 'vulnerable', 'sexual', 'child_images')),
  facts_enc bytea NOT NULL,
  report_id uuid REFERENCES operational.reports(id) ON DELETE SET NULL,
  noted_by uuid REFERENCES operational.accounts(id) ON DELETE SET NULL,
  noted_at timestamptz NOT NULL DEFAULT now(),
  decision text CHECK (decision IN ('report', 'no_report')),
  why_enc bytea,
  by_enc bytea,                                  -- who reports it, when the decision is to report
  decided_by uuid REFERENCES operational.accounts(id) ON DELETE SET NULL,
  decided_at timestamptz,
  source text NOT NULL DEFAULT 'staff',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0',
  CHECK ((decision IS NULL) = (decided_at IS NULL) AND (decision IS NULL) = (why_enc IS NULL)),
  CHECK ((decision = 'report') IS NOT DISTINCT FROM (by_enc IS NOT NULL) OR (decision IS NULL AND by_enc IS NULL))
);
CREATE INDEX outside_reports_waiting ON operational.outside_reports (noted_at) WHERE decision IS NULL;
