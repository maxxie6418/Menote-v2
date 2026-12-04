export interface MobileClipJob {
  item_id: string;
  user_id: string;
  source_hash: string;
  fallback_title: string | null;
  claimed_at: number;
}

export function enqueueMobileClip(
  db: SqlDatabase, itemId: string, userId: string, sourceHash: string, fallbackTitle: string | null,
): SqlStatement {
  return db.prepare("INSERT INTO mobile_clip_queue (item_id, user_id, source_hash, fallback_title) VALUES (?, ?, ?, ?)")
    .bind(itemId, userId, sourceHash, fallbackTitle);
}

export function claimMobileClip(db: SqlDatabase, now: number): Promise<MobileClipJob | null> {
  return db.prepare(
    `UPDATE mobile_clip_queue SET claimed_at = ?
     WHERE rowid = (
       SELECT rowid FROM mobile_clip_queue WHERE claimed_at IS NULL OR claimed_at <= ? ORDER BY rowid LIMIT 1
     )
     RETURNING item_id, user_id, source_hash, fallback_title, claimed_at`,
  ).bind(now, now - 60_000).first<MobileClipJob>();
}

export function guardMobileClipClaim(db: SqlDatabase, job: MobileClipJob): SqlStatement {
  return db.prepare(
    `SELECT CASE WHEN EXISTS (
       SELECT 1 FROM mobile_clip_queue WHERE item_id = ? AND user_id = ? AND claimed_at = ?
     ) THEN 1 ELSE json_extract('[]', '$mobile_clip_claim_changed') END`,
  ).bind(job.item_id, job.user_id, job.claimed_at);
}

export function finishMobileClip(db: SqlDatabase, job: MobileClipJob): SqlStatement {
  return db.prepare("DELETE FROM mobile_clip_queue WHERE item_id = ? AND user_id = ? AND claimed_at = ?")
    .bind(job.item_id, job.user_id, job.claimed_at);
}
