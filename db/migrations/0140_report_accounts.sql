-- F218 (25 Dec 2026): PR-54 a professional gives his side of a report. OPERATIONAL store, enforcement only. Both texts are encrypted (AES-256-GCM, as contact_notes): his answer may touch on what a man told him.
-- `what_enc` is written by staff for him to read; who reported it is never copied here. report_id empties if the reporter deletes his account (s24), and it then reads as closed.
-- Rollback: DROP TABLE operational.report_accounts;
CREATE TABLE operational.report_accounts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id uuid NOT NULL REFERENCES operational.accounts(id) ON DELETE CASCADE,
  report_id uuid UNIQUE REFERENCES operational.reports(id) ON DELETE SET NULL,
  asked_by uuid REFERENCES operational.accounts(id) ON DELETE SET NULL,
  asked_at timestamptz NOT NULL DEFAULT now(),
  what_enc bytea NOT NULL,
  answer_enc bytea,
  answered_at timestamptz,
  source text NOT NULL DEFAULT 'app',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0',
  CHECK ((answer_enc IS NULL) = (answered_at IS NULL))
);
CREATE INDEX report_accounts_his ON operational.report_accounts (account_id, asked_at DESC);
CREATE INDEX report_accounts_asker ON operational.report_accounts (asked_by) WHERE asked_by IS NOT NULL;
