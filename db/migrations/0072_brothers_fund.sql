-- F15 (BM-45, BM-46, AD-17): the brother's fund. OPERATIONAL store. A man asks for himself, or privately names a brother;
-- only an admin sees it and a person decides. No money moves here: fund_money is what staff say a sponsor put in and what
-- was given out, with no man's name or request beside an amount, so the balance stays right when an account is deleted.
-- Rollback: DROP TABLE operational.fund_requests; DROP TABLE operational.fund_money;
CREATE TABLE operational.fund_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  asker_id uuid NOT NULL REFERENCES operational.accounts(id) ON DELETE CASCADE,
  nominee_id uuid REFERENCES operational.accounts(id) ON DELETE CASCADE, -- null: he asks for himself
  what text NOT NULL CHECK (what IN ('ticket', 'course')),
  note_enc bytea,
  outcome text CHECK (outcome IN ('funded', 'declined')),
  answer_enc bytea, -- what the admin wrote, for the man it is about
  decided_by uuid REFERENCES operational.accounts(id) ON DELETE SET NULL,
  decided_at timestamptz,
  source text NOT NULL DEFAULT 'app',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0',
  CHECK (nominee_id IS DISTINCT FROM asker_id),
  CHECK ((outcome IS NULL) = (decided_at IS NULL))
);
-- one open request for himself, and one for each brother he names
CREATE UNIQUE INDEX fund_requests_open ON operational.fund_requests (asker_id, COALESCE(nominee_id, asker_id)) WHERE outcome IS NULL;
CREATE INDEX fund_requests_nominee ON operational.fund_requests (nominee_id);
CREATE TABLE operational.fund_money (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  rand integer NOT NULL CHECK (rand <> 0),
  client_ref uuid UNIQUE, -- the page's one-time reference, so an entry sent again after a lost answer counts once
  entered_by uuid REFERENCES operational.accounts(id) ON DELETE SET NULL,
  source text NOT NULL DEFAULT 'admin',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0'
);
