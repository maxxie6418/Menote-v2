import {
  MOBILE_CAPTURE_MAX_CHARS,
  type Item, type MobileCaptureRequest, type MobileCaptureResult,
} from "@menote/shared";
import { z } from "zod";
import { AuthError, sessionStorageId } from "./authService";
import { requireMobileUser } from "./mobileSessionService";
import { insertServerItem } from "./syncService";

const captureSchema: z.ZodType<MobileCaptureRequest> = z.object({
  operationId: z.uuid(),
  text: z.string().trim().min(1).max(MOBILE_CAPTURE_MAX_CHARS).refine(value => !value.includes("\0")),
  capturedAt: z.number().int().min(0).max(8_640_000_000_000_000),
});

function sharedUrl(text: string): URL | undefined {
  if (/\s/.test(text)) return;
  try {
    const url = new URL(text);
    if (["https:", "http:"].includes(url.protocol) && !url.username && !url.password) return url;
  } catch { /* Shared plain text is expected here. */ }
}

function noteMarkdown(input: MobileCaptureRequest, title: string, url: URL | undefined): string {
  const metadata = ["---", `page_title: ${JSON.stringify(title)}`];
  if (url) metadata.push(`source_url: ${JSON.stringify(url.href)}`);
  metadata.push(`clipped_at: ${JSON.stringify(new Date(input.capturedAt).toISOString())}`, "---", "");
  const body = url ? `<${url.href.replace(/[<>]/g, value => encodeURIComponent(value))}>`
    : input.text.split(/\r\n|\r|\n/).map(line => "> " + line.replace(/[\\`*_[\]<>~]/g, "\\$&")).join("\n");
  return `${metadata.join("\n")}\n${body}\n`;
}

export async function captureMobile(
  db: SqlDatabase, header: string | undefined, body: unknown, now: number,
): Promise<MobileCaptureResult> {
  const userId = await requireMobileUser(db, header, now, "capture");
  const parsed = captureSchema.safeParse(body);
  if (!parsed.success) throw new AuthError(400, "invalid_capture");
  const input = parsed.data;
  const url = sharedUrl(input.text);
  const title = Array.from(input.text.split(/\r\n|\r|\n/, 1)[0]!).slice(0, 120).join("");
  const markdown = noteMarkdown(input, title, url);
  const item: Item = {
    id: input.operationId, userId, type: "note", topicId: null, groupId: null, title,
    content: { scope: "plain", markdown }, tags: [], status: null, attachmentHashes: [],
    source: "mobile", rev: 1, metaRev: 1, contentHash: await sessionStorageId(markdown),
    pinned: false, starred: false, createdAt: now, updatedAt: now, deletedAt: null,
  };
  try {
    return await insertServerItem({ db, userId, deviceId: "mobile", now }, item, input.operationId);
  } catch (error) {
    if (error instanceof Error && error.message === "operation_conflict") throw new AuthError(409, error.message);
    throw error;
  }
}
