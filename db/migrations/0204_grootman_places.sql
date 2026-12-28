-- F382 (28 Dec 2026): GM-41 how many men one grootman may walk with, when an admin set fewer than the start number (config/grootman.v0.json). OPERATIONAL store.
-- No row: the start number. The app holds the number to that ceiling; the table only keeps it sane.
-- Rollback: DROP TABLE operational.grootman_places;
CREATE TABLE operational.grootman_places (
  grootman_id uuid PRIMARY KEY REFERENCES operational.accounts(id) ON DELETE CASCADE,
  places int NOT NULL CHECK (places BETWEEN 1 AND 9),
  set_by uuid REFERENCES operational.accounts(id) ON DELETE SET NULL,
  set_at timestamptz NOT NULL DEFAULT now(),
  source text NOT NULL DEFAULT 'app',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0'
);
CREATE INDEX grootman_places_by ON operational.grootman_places (set_by) WHERE set_by IS NOT NULL;
