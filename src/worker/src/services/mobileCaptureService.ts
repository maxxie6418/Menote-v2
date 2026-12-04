import {
  MOBILE_CAPTURE_MAX_CHARS,
  type Item, type MobileCaptureRequest, type MobileCaptureResult,
} from "@menote/shared";
import { z } from "zod";
import { enqueueMobileClip } from "../db/mobileClipQueue";
import { AuthError, sessionStorageId } from "./authService";
import { canClipMobileUrl } from "./mobileClipAdapters";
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

function noteMarkdown(input: MobileCaptureRequest, title: string, url: URL | undefined, text: string): string {
  const metadata = ["---", `page_title: ${JSON.stringify(title)}`];
  if (url) metadata.push(`source_url: ${JSON.stringify(url.href)}`);
  metadata.push(`clipped_at: ${JSON.stringify(new Date(input.capturedAt).toISOString())}`, "---", "");
  const body = [];
  if (url) body.push(`[打开原链接 · ${url.hostname}](<${url.href.replace(/[<>]/g, value => encodeURIComponent(value))}>)`);
  if (text) body.push(text.split(/\r\n|\r|\n/).map(line => "> " + line.replace(/[\\`*_[\]<>~]/g, "\\$&")).join("\n"));
  return `${metadata.join("\n")}\n${body.join("\n\n")}\n`;
}

export async function captureMobile(
  db: SqlDatabase, header: string | undefined, body: unknown, now: number,
): Promise<MobileCaptureResult> {
  const userId = await requireMobileUser(db, header, now, "capture");
  const parsed = captureSchema.safeParse(body);
  if (!parsed.success) throw new AuthError(400, "invalid_capture");
  const input = parsed.data;
  const lines = input.text.split(/\r\n|\r|\n/);
  const urlLines = lines.flatMap((line, index) => {
    const url = sharedUrl(line.trim());
    return url ? [{ url, index }] : [];
  });
  const link = urlLines.length === 1 ? urlLines[0] : undefined;
  const text = link ? lines.filter((_, index) => index !== link.index).join("\n").trim() : input.text;
  const fallbackTitle = link && !text ? `来自 ${link.url.hostname.slice(0, 110)} 的链接` : null;
  const title = fallbackTitle ?? Array.from(text.split(/\r\n|\r|\n/, 1)[0]!).slice(0, 120).join("");
  const markdown = noteMarkdown(input, title, link?.url, text);
  const item: Item = {
    id: input.operationId, userId, type: "note", topicId: null, groupId: null, title,
    content: { scope: "plain", markdown }, tags: [], status: null, attachmentHashes: [],
    source: "mobile", rev: 1, metaRev: 1, contentHash: await sessionStorageId(markdown),
    pinned: false, starred: false, createdAt: now, updatedAt: now, deletedAt: null,
  };
  try {
    const clipWrites = link && canClipMobileUrl(link.url)
      ? [enqueueMobileClip(db, item.id, userId, await sessionStorageId(link.url.href), fallbackTitle)] : [];
    return await insertServerItem({ db, userId, deviceId: "mobile", now }, item, input.operationId, clipWrites);
  } catch (error) {
    if (error instanceof Error && error.message === "operation_conflict") throw new AuthError(409, error.message);
    throw error;
  }
}
