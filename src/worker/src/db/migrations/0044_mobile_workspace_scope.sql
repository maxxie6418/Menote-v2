ALTER TABLE mobile_sessions
  ADD COLUMN workspace_read INTEGER NOT NULL DEFAULT 0 CHECK (workspace_read IN (0, 1));
