CREATE TABLE mobile_clip_queue (
  item_id TEXT PRIMARY KEY NOT NULL REFERENCES items (id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users (id),
  source_hash TEXT NOT NULL,
  fallback_title TEXT,
  claimed_at INTEGER
);
