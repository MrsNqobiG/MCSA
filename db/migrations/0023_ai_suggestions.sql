-- L75 — the moderator assistant's suggestions (operator/OPERATOR_AI_v1.md). OPERATIONAL store, beside the
-- reports they belong to: the enforcement queue only, never the clinical store (scripts/audit/ai-boundary.mjs).
-- A row is a SUGGESTION a moderator asked for; it decides nothing. The moderator's decision stays on
-- operational.reports (decided_by, decision_note); `followed` records afterwards whether it matched.
-- No reporter, no handle, no post text is stored here — only the model's short output and why a request
-- was skipped. Retention: config/retention.v0.json (LEGAL-UNSIGNED).
--
-- ROLLBACK: DROP TABLE operational.ai_suggestions;
CREATE TABLE operational.ai_suggestions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  report_id uuid NOT NULL REFERENCES operational.reports(id) ON DELETE CASCADE,
  requested_by uuid REFERENCES operational.accounts(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  status text NOT NULL CHECK (status IN ('suggested', 'skipped', 'unavailable')),
  skip_reason text CHECK (skip_reason IS NULL OR skip_reason IN ('not_a_post', 'post_gone', 'synthetic_only', 'possible_distress', 'ai_off')),
  model text,
  prompt_version text,
  category text CHECK (category IS NULL OR category IN ('spam', 'scam', 'harassment', 'hate', 'sexual', 'threat', 'other', 'unclear')),
  suggested_decision text CHECK (suggested_decision IS NULL OR suggested_decision IN ('removed', 'kept')),
  draft_note text CHECK (draft_note IS NULL OR length(draft_note) <= 300),
  reason text CHECK (reason IS NULL OR length(reason) <= 300),
  followed boolean,                                  -- set when a moderator decides: did the decision match?
  -- a suggestion has content; a skip or an unavailable answer has none
  CHECK (status = 'suggested' OR (category IS NULL AND suggested_decision IS NULL AND draft_note IS NULL AND reason IS NULL)),
  CHECK (status <> 'skipped' OR skip_reason IS NOT NULL),
  source text NOT NULL DEFAULT 'ai_assist',
  captured_at timestamptz NOT NULL DEFAULT now(),
  pipeline_version text NOT NULL DEFAULT 'v0'
);
CREATE INDEX ai_suggestions_report_idx ON operational.ai_suggestions (report_id, created_at DESC);
