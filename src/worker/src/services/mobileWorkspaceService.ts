import type { MobileWorkspacePage } from "@menote/shared";
import { AuthError } from "./authService";
import { requireMobileUser } from "./mobileSessionService";
import { buildSyncPage } from "./syncService";

export async function readMobileWorkspace(
  db: SqlDatabase, authorization: string | undefined, cursor: string, now: number,
): Promise<MobileWorkspacePage> {
  const userId = await requireMobileUser(db, authorization, now, "workspace");
  if (!/^(?:full:)?\d{1,16}$/.test(cursor) || !Number.isSafeInteger(Number(cursor.replace(/^full:/, "")))) {
    throw new AuthError(400, "invalid_cursor");
  }
  const { items, topics, tombstones, nextCursor, hasMore, fullResync } = await buildSyncPage(db, userId, cursor, now);
  return { items, topics, tombstones, nextCursor, hasMore, fullResync };
}
