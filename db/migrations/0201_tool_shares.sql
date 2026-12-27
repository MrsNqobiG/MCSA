-- F364 (28 Dec 2026): PR-52 and "Share with my pro" on BM-41. CLINICAL store. How often a man finished each tool in the last weeks, as he sent it (sealed),
-- for one professional only. The newest takes the place of the one before. The use itself stays on his phone.
-- Rollback: DROP TABLE clinical.tool_shares; DROP FUNCTION clinical.tool_share_stays();
CREATE TABLE clinical.tool_shares (
  id uuid PRIMARY KEY,
  man_ref uuid NOT NULL,
  pro_ref uuid NOT NULL,
  body_enc bytea NOT NULL,
  sent_at timestamptz NOT NULL DEFAULT now(),
  source_system text NOT NULL DEFAULT 'app',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text NOT NULL DEFAULT 'tool use on his phone',
  pipeline_version text NOT NULL DEFAULT 'v0',
  UNIQUE (man_ref, pro_ref),
  CHECK (man_ref <> pro_ref)
);
CREATE INDEX tool_shares_pro_idx ON clinical.tool_shares (pro_ref, sent_at);
CREATE FUNCTION clinical.tool_share_stays() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN RAISE EXCEPTION 'tool_shares: what he sent never changes; a new one takes its place' USING ERRCODE = 'check_violation'; END $$;
CREATE TRIGGER tool_share_rules BEFORE UPDATE ON clinical.tool_shares FOR EACH ROW EXECUTE FUNCTION clinical.tool_share_stays();
