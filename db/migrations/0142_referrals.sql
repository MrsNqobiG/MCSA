-- F222 (25 Dec 2026): PR-33, PR-34 a professional passes a man on to a colleague, only if the man says yes. OPERATIONAL store.
-- No reason, no note and nothing he said is stored: two professionals, the man, his answer, when, and which wording he said yes to.
-- Rollback: DROP TABLE operational.referrals;
CREATE TABLE operational.referrals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id uuid NOT NULL REFERENCES operational.bookings(id) ON DELETE CASCADE,
  member_id uuid NOT NULL REFERENCES operational.accounts(id) ON DELETE CASCADE,
  from_id uuid NOT NULL REFERENCES operational.accounts(id) ON DELETE CASCADE,
  to_id uuid NOT NULL REFERENCES operational.accounts(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'waiting' CHECK (status IN ('waiting', 'agreed', 'refused', 'closed')),
  asked_at timestamptz NOT NULL DEFAULT now(),
  answered_at timestamptz,
  wording_version text,
  opened_at timestamptz,
  source text NOT NULL DEFAULT 'app',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0',
  CHECK (from_id <> to_id AND member_id <> from_id AND member_id <> to_id),
  CHECK (status <> 'agreed' OR (answered_at IS NOT NULL AND wording_version IS NOT NULL))
);
-- a man is asked once per session: a second ask only after the first was taken back before he answered
CREATE UNIQUE INDEX referrals_one_ask ON operational.referrals (booking_id) WHERE status <> 'closed' OR answered_at IS NOT NULL;
CREATE INDEX referrals_member ON operational.referrals (member_id, asked_at DESC);
CREATE INDEX referrals_from ON operational.referrals (from_id, asked_at DESC);
CREATE INDEX referrals_to ON operational.referrals (to_id) WHERE status = 'agreed';
