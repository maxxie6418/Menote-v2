ALTER TABLE mobile_sessions
  ADD COLUMN workspace_write INTEGER NOT NULL DEFAULT 0 CHECK (workspace_write IN (0, 1));
