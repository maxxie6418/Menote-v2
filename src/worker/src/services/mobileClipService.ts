import type { Item } from "@menote/shared";
import { parseDocument } from "yaml";
import { claimMobileClip, finishMobileClip, guardMobileClipClaim, type MobileClipJob } from "../db/mobileClipQueue";
import {
  appendSyncLogStatement, commitWrites, guardItemSyncWrite, isItemSyncGuardFailure, readItems,
  readItemState, updateItemContentStatement, updateItemMetaStatement,
} from "../db/sync";
import { sessionStorageId } from "./authService";
import { fetchMobileClipPage, type MobileClipPage } from "./mobileClipAdapters";

const DEVICE = "mobile-clip";

async function readClipNote(db: SqlDatabase, job: MobileClipJob) {
  const [item] = await readItems(db, job.user_id, [job.item_id]);
  if (item?.type !== "note" || item.deletedAt !== null || item.content.scope !== "plain" || item.source !== "mobile") return;
  const markdown = item.content.markdown;
  const header = /^---\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/.exec(markdown);
  if (!header) return;
  const metadata = parseDocument(header[1]!);
  const source = metadata.get("source_url");
  if (metadata.errors.length || typeof source !== "string" || await sessionStorageId(source) !== job.source_hash) return;
  return { item, markdown, header: header[0], metadata, source };
}

async function saveClip(db: SqlDatabase, job: MobileClipJob, page: MobileClipPage): Promise<boolean> {
  const userId = job.user_id;
  const operationId = crypto.randomUUID();
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const state = await readItemState(db, userId, job.item_id);
    if (!state) return false;
    const note = await readClipNote(db, job);
    if (!note) return false;
    const { item, metadata, header } = note;
    if (item.rev !== state.rev || item.metaRev !== state.metaRev || item.contentHash !== state.contentHash) continue;

    const title = page.title && item.title === job.fallback_title ? page.title : item.title;
    let markdown = note.markdown;
    let updateMetadata = false;
    if (page.title && job.fallback_title !== null && metadata.get("page_title") === job.fallback_title) {
      metadata.set("page_title", page.title);
      updateMetadata = true;
    }
    if (page.description && !metadata.has("description")) {
      metadata.set("description", page.description);
      updateMetadata = true;
    }
    if (updateMetadata) markdown = "---\n" + metadata.toString({ lineWidth: 0 }) + "---\n" + markdown.slice(header.length);
    if (page.markdown) markdown += "\n\n" + page.markdown + "\n";
    if (title === item.title && markdown === note.markdown) return false;

    const now = Math.max(Date.now(), item.updatedAt);
    const contentChanged = markdown !== note.markdown;
    const updated: Item = {
      ...item, title, updatedAt: now, rev: item.rev + Number(contentChanged), metaRev: item.metaRev + Number(title !== item.title),
      content: { scope: "plain", markdown },
      contentHash: contentChanged ? await sessionStorageId(markdown) : item.contentHash,
    };
    try {
      await commitWrites(db, [
        guardMobileClipClaim(db, job),
        guardItemSyncWrite(db, userId, item.id, operationId, state),
        ...(contentChanged ? [updateItemContentStatement(db, userId, DEVICE, updated, updated.rev)] : []),
        ...(title !== item.title ? [updateItemMetaStatement(db, userId, DEVICE, updated, updated.metaRev)] : []),
        appendSyncLogStatement(db, userId, "item", item.id, "upsert", updated.rev, updated.metaRev, now),
        finishMobileClip(db, job),
      ]);
      return true;
    } catch (error) {
      if (!isItemSyncGuardFailure(error)) throw error;
    }
  }
  return false;
}

export async function runMobileClipQueue(db: SqlDatabase, fetchPage: typeof fetch = fetch): Promise<void> {
  const job = await claimMobileClip(db, Date.now());
  if (!job) return;
  const note = await readClipNote(db, job);
  if (note) {
    const page = await fetchMobileClipPage(new URL(note.source), fetchPage);
    if (page && await saveClip(db, job, page)) return;
  }
  await finishMobileClip(db, job).run();
}
