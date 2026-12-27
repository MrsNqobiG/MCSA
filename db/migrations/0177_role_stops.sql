-- F359 (27 Dec 2026): PR-47, MD-25, AD-05. A staff role can stop for now (paused, or a registration that lapsed), not only end. OPERATIONAL store, on the
-- same row, so it goes with his account. back_*: how the stop was lifted: by an admin, or by a newer paper he sent. Neither gives the role back by itself.
-- Rollback: ALTER TABLE operational.role_removals DROP COLUMN kind, DROP COLUMN back_at, DROP COLUMN back_by, DROP COLUMN back_how, DROP COLUMN back_reason;
ALTER TABLE operational.role_removals
  ADD COLUMN kind text NOT NULL DEFAULT 'ended' CHECK (kind IN ('ended', 'paused', 'lapsed')),
  ADD COLUMN back_at timestamptz,
  ADD COLUMN back_by uuid REFERENCES operational.accounts(id) ON DELETE SET NULL,
  ADD COLUMN back_how text CHECK (back_how IN ('lifted', 'paper')),
  ADD COLUMN back_reason text CHECK (length(back_reason) BETWEEN 1 AND 300),
  ADD CONSTRAINT lapsed_is_a_professional CHECK (kind <> 'lapsed' OR was = 'expert'),
  ADD CONSTRAINT back_whole CHECK ((back_at IS NULL) = (back_how IS NULL) AND (back_reason IS NULL OR back_how = 'lifted') AND (back_how IS DISTINCT FROM 'lifted' OR back_reason IS NOT NULL)),
  ADD CONSTRAINT back_only_from_a_stop CHECK (back_how IS NULL OR kind <> 'ended'),
  ADD CONSTRAINT back_by_paper CHECK (back_how IS DISTINCT FROM 'paper' OR kind = 'lapsed');
