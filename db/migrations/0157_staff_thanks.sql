-- F247 (26 Dec 2026): PR-44 a thank-you, with or without an award, from an admin to a professional. OPERATIONAL store.
-- Never shown to men, and never made from a rating. Rollback: DROP TABLE operational.staff_thanks;
CREATE TABLE operational.staff_thanks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  to_id uuid NOT NULL REFERENCES operational.accounts(id) ON DELETE CASCADE,
  from_id uuid REFERENCES operational.accounts(id) ON DELETE SET NULL,
  words text NOT NULL CHECK (char_length(words) BETWEEN 3 AND 500),
  award text CHECK (char_length(award) BETWEEN 3 AND 40),
  source text NOT NULL DEFAULT 'staff',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0',
  CHECK (from_id IS DISTINCT FROM to_id)
);
CREATE INDEX staff_thanks_to ON operational.staff_thanks (to_id, captured_at DESC);
