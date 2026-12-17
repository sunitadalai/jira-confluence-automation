CREATE TABLE IF NOT EXISTS dashboard_snapshot (
  slot SMALLINT PRIMARY KEY CHECK (slot = 1),
  board_id TEXT NOT NULL,
  board_name TEXT NOT NULL,
  sprint_id TEXT NOT NULL,
  sprint_name TEXT NOT NULL,
  fetched_at TIMESTAMPTZ NOT NULL,
  payload JSONB NOT NULL
);
