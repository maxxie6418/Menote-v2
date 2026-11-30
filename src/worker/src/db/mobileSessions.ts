export async function storeMobileSession(
  db: SqlDatabase, hash: string, userId: string, expiresAt: number, now: number, workspaceRead: boolean, workspaceWrite: boolean,
): Promise<void> {
  await db.batch([
    db.prepare("DELETE FROM mobile_sessions WHERE expires_at <= ?").bind(now),
    db.prepare("INSERT INTO mobile_sessions (token_hash, user_id, expires_at, workspace_read, workspace_write) VALUES (?, ?, ?, ?, ?)")
      .bind(hash, userId, expiresAt, workspaceRead ? 1 : 0, workspaceWrite ? 1 : 0),
  ]);
}

export function readMobileSession(db: SqlDatabase, hash: string, now: number) {
  return db.prepare("SELECT user_id, workspace_read, workspace_write FROM mobile_sessions WHERE token_hash = ? AND expires_at > ?")
    .bind(hash, now).first<{ user_id: string; workspace_read: number; workspace_write: number }>();
}

export async function deleteMobileSession(db: SqlDatabase, hash: string): Promise<void> {
  await db.prepare("DELETE FROM mobile_sessions WHERE token_hash = ?").bind(hash).run();
}
