-- F10 (N11). OPERATIONAL store. The weekly Fireside runs only when its moderator is there: he opens it, and may close it early.
-- One row for each room and day (the South African date the hour starts on). Who came is not stored.
-- Rollback: DROP TABLE operational.fireside_ritual_opens;
CREATE TABLE operational.fireside_ritual_opens (
  room_id text NOT NULL REFERENCES operational.rooms(id) ON DELETE CASCADE,
  day date NOT NULL,
  opened_by uuid REFERENCES operational.accounts(id) ON DELETE SET NULL,
  opened_at timestamptz NOT NULL,
  closed_at timestamptz CHECK (closed_at >= opened_at),
  source text NOT NULL DEFAULT 'app', captured_at timestamptz NOT NULL DEFAULT now(), derived_from text, pipeline_version text NOT NULL DEFAULT 'v0',
  PRIMARY KEY (room_id, day)
);
