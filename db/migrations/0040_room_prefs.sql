-- L607 (session C, W6: A18 Room settings). His switches per room, saved. Operational store (no health content: the
-- mood-ring switch holds only WHETHER he would show his colour in that room, never a mood). Defaults follow the design's
-- switches, except the colour, which is OFF by default (operator, 10 Nov 2026: mood ring "Hidden by default").
-- A row exists only once he moves a switch; no row = the defaults. Deleted with his account (FK cascade); exported (s23).
-- Rollback: DROP TABLE operational.room_prefs (nothing else references it).
CREATE TABLE operational.room_prefs (
  account_id uuid NOT NULL REFERENCES operational.accounts(id) ON DELETE CASCADE,
  room_id text NOT NULL REFERENCES operational.rooms(id) ON DELETE CASCADE,
  notify boolean NOT NULL DEFAULT true,
  mood_ring boolean NOT NULL DEFAULT false,
  show_on_profile boolean NOT NULL DEFAULT true,
  updated_at timestamptz NOT NULL DEFAULT now(),
  source text NOT NULL DEFAULT 'app',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0',
  PRIMARY KEY (account_id, room_id)
);
