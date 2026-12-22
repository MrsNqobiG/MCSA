-- L94 — Step-up item 4 (operator 29 Oct; ASVS L84 "rate limits run per process"): one shared count per limit key, so a
-- limit holds across every server process. The key is stored as a keyed hash (HMAC-SHA-256 with the server's own
-- secret), never as the handle, account id or address it was made from. Rows hold a count and a window end — nothing
-- else. The help path is never limited (src/routes/api/crisis/tickets/+server.ts); only marked (src/lib/server/flood.ts).
-- Old windows are removed by the run-once sweep (Step-up item 5).
-- Operational store: the keys are derived from identity (account ids, handles, addresses), which lives only there.
-- Rollback: DROP TABLE operational.rate_buckets;
CREATE TABLE operational.rate_buckets (
  key_hash bytea PRIMARY KEY,
  n integer NOT NULL,
  reset_at timestamptz NOT NULL
);
CREATE INDEX rate_buckets_reset_idx ON operational.rate_buckets (reset_at);
