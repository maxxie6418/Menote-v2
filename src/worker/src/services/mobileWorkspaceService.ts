import {
  MOBILE_RECORD_MAX_CHARS, MOBILE_RECORD_TITLE_MAX_CHARS, mobileRecordItem,
  type MobileCaptureResult, type MobileRecordRequest, type MobileWorkspacePage,
} from "@menote/shared";
import { z } from "zod";
import { AuthError, sessionStorageId } from "./authService";
import { requireMobileUser } from "./mobileSessionService";
import { buildSyncPage, insertServerItem } from "./syncService";

const draftFields = {
  operationId: z.uuid(),
  markdown: z.string().max(MOBILE_RECORD_MAX_CHARS).refine(value => !value.includes("\0")),
  createdAt: z.number().int().min(0).max(8_640_000_000_000_000),
};
const recordSchema: z.ZodType<MobileRecordRequest> = z.discriminatedUnion("kind", [
  z.object({ ...draftFields, kind: z.literal("memo"), title: z.null() })
    .refine(value => value.markdown.trim().length > 0),
  z.object({ ...draftFields, kind: z.literal("note"), title: z.string().trim().min(1).max(MOBILE_RECORD_TITLE_MAX_CHARS) })
    .refine(value => value.title !== "无标题" || value.markdown.trim().length > 0),
]);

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

export async function createMobileRecord(
  db: SqlDatabase, authorization: string | undefined, body: unknown, now: number,
): Promise<MobileCaptureResult> {
  const userId = await requireMobileUser(db, authorization, now, "write");
  const parsed = recordSchema.safeParse(body);
  if (!parsed.success) throw new AuthError(400, "invalid_record");
  const request = parsed.data;
  const item = mobileRecordItem(userId, request, await sessionStorageId(request.markdown));
  try {
    return await insertServerItem({ db, userId, deviceId: "mobile", now }, item, request.operationId);
  } catch (error) {
    if (error instanceof Error && error.message === "operation_conflict") throw new AuthError(409, error.message);
    throw error;
  }
}
