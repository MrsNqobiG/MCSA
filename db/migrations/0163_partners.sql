-- F268 (26 Dec 2026): N123, CP-01, CP-02, CP-03, CP-05 community partners: joining by a link, the listing, the agreement, an admin's check. OPERATIONAL store.
-- What is in the listing is meant for everybody to read. The account behind it is never shown to anybody, not to an admin. No copy of an identity document is kept: only how it was checked.
-- partner_opens: how often a listing or a lesson was opened, per day. A count, never by whom.
-- Rollback: DROP TABLE operational.partner_opens; ALTER TABLE operational.pro_lessons DROP COLUMN partner_id; (delete those lessons first) DROP TABLE operational.partner_invites, operational.partners;
CREATE TABLE operational.partners (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id uuid UNIQUE REFERENCES operational.accounts(id) ON DELETE CASCADE, -- empty: an admin typed this listing in
  name text NOT NULL CHECK (length(name) BETWEEN 1 AND 80),
  kind text NOT NULL DEFAULT '',
  offer text NOT NULL DEFAULT '' CHECK (length(offer) <= 400),
  cost text NOT NULL DEFAULT '' CHECK (length(cost) <= 80),
  province text NOT NULL DEFAULT '',
  languages text[] NOT NULL DEFAULT '{}',
  body text NOT NULL DEFAULT '' CHECK (length(body) <= 120), -- the body he is registered or ordained with, if there is one; admins only
  version int NOT NULL DEFAULT 1,
  agreed_wording text, agreed_version int, agreed_at timestamptz,
  trained_wording text, trained_at timestamptz,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'waiting', 'returned', 'live', 'off')),
  sent_at timestamptz,
  checked_who text NOT NULL DEFAULT '' CHECK (length(checked_who) <= 300), -- how an admin checked that he is who he says
  checked_body text NOT NULL DEFAULT '' CHECK (length(checked_body) <= 300),
  note text NOT NULL DEFAULT '' CHECK (length(note) <= 500),
  decided_by uuid REFERENCES operational.accounts(id) ON DELETE SET NULL,
  decided_at timestamptz,
  source text NOT NULL DEFAULT 'partner',
  captured_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0',
  CHECK (status <> 'live' OR (checked_who <> '' AND decided_at IS NOT NULL AND agreed_at IS NOT NULL AND trained_at IS NOT NULL AND kind <> '' AND offer <> '' AND cost <> '' AND province <> '' AND cardinality(languages) > 0)),
  CHECK (status <> 'live' OR body = '' OR checked_body <> ''),
  CHECK (status NOT IN ('returned', 'off') OR note <> '')
);
CREATE INDEX partners_status ON operational.partners (status, updated_at);
CREATE TABLE operational.partner_invites (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code_hash text NOT NULL UNIQUE,
  name text NOT NULL CHECK (length(name) BETWEEN 1 AND 80),
  made_by uuid REFERENCES operational.accounts(id) ON DELETE SET NULL,
  runs_out_at timestamptz NOT NULL,
  outcome text CHECK (outcome IN ('used', 'taken_back', 'wrong_person')),
  ended_at timestamptz,
  partner_id uuid REFERENCES operational.partners(id) ON DELETE SET NULL,
  source text NOT NULL DEFAULT 'admin',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0'
);
ALTER TABLE operational.pro_lessons ADD COLUMN partner_id uuid REFERENCES operational.partners(id) ON DELETE CASCADE;
ALTER TABLE operational.pro_lessons ADD CONSTRAINT pro_lessons_partner_named CHECK (partner_id IS NULL OR partner IS NOT NULL);
CREATE INDEX pro_lessons_partner ON operational.pro_lessons (partner_id) WHERE partner_id IS NOT NULL;
CREATE TABLE operational.partner_opens (
  partner_id uuid NOT NULL REFERENCES operational.partners(id) ON DELETE CASCADE,
  what uuid NOT NULL, -- the partner's own id for the listing, or a lesson's
  day date NOT NULL,
  n int NOT NULL CHECK (n > 0),
  source text NOT NULL DEFAULT 'app',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0',
  PRIMARY KEY (what, day)
);
