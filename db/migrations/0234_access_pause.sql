-- MD-25 (L982, 27 Dec 2026): an admin pauses a moderator's access. OPERATIONAL store, on the same line as a role taken away, so his page, his data copy
-- and his second look hold it too, and it goes with his account. While `pause` is 'open' he has no staff role at all. The database refuses that the admin who paused gives it back.
-- Rollback: first end each open pause (UPDATE operational.role_removals SET pause = NULL makes each a role that ended), then
--   ALTER TABLE operational.role_removals DROP COLUMN pause, DROP COLUMN pause_by, DROP COLUMN pause_done_at;
ALTER TABLE operational.role_removals
  ADD COLUMN pause text CHECK (pause IN ('open', 'back', 'ended')),
  ADD COLUMN pause_by uuid REFERENCES operational.accounts(id) ON DELETE SET NULL,
  ADD COLUMN pause_done_at timestamptz,
  ADD CONSTRAINT pause_moderator CHECK (pause IS NULL OR was = 'moderator'),
  ADD CONSTRAINT pause_done CHECK ((pause IN ('back', 'ended')) IS NOT DISTINCT FROM (CASE WHEN pause IS NULL THEN NULL ELSE pause_done_at IS NOT NULL END)),
  ADD CONSTRAINT pause_back_by_another CHECK (pause IS DISTINCT FROM 'back' OR pause_by IS NULL OR removed_by IS NULL OR pause_by <> removed_by);
CREATE UNIQUE INDEX role_removals_one_pause ON operational.role_removals (account_id) WHERE pause = 'open';
