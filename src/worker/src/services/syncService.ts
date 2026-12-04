import {
  AI_SETTING_KEY, PROPERTY_TEMPLATES_SETTING_KEY, RAINDROP_SETTING_KEY, TABLE_VIEW_SETTING_KEY,
  normalizeAiSettings, normalizeRaindropSettings, normalizeTableViewSettings,
  type Item, type TopicNode, type UserSetting,
} from "@menote/shared";
import type { MemoComment } from "@menote/shared";
import type { OutboxOperation, SyncConflictDetail, SyncOperationResult, SyncPage } from "@menote/shared";
import { realignAttachmentStatements } from "../db/attachments";
import {
  markMemoCommentDeletedStatement, readMemoCommentChildren, readMemoCommentParentState, readMemoCommentState,
  readMemoOwnerState, upsertMemoCommentStatement,
} from "../db/memoComments";
import { itemWrapStatements, topicWrapStatements, readItemWrapGroups, readTopicWrapGroups } from "../db/keyWraps";
import { purgeDeletedItems } from "../db/trash";
import { guardMemoryOwnerBinding, isMemoryStateChanged, readMemoryBinding, readMemoryTable } from "../db/memory";
import { MemoryTableError, mergeOwnerMemoryEdit } from "./memoryTable";
import {
  appendSyncLog, appendSyncLogStatement, commitWrites, deleteSyncOperation, guardItemSyncWrite, insertItemRowStatement,
  isItemSyncGuardFailure, markItemDeletedStatement, purgeSyncOperations, readAllItemsPage, readAllTopics,
  readItems, readItemState, readLogPage, readSettings, readSyncOperation, type ItemState,
  readTopics, readMemoComments, readAllMemoComments, recordSyncOperation, recordSyncOperationStatement, toTombstone, updateItemContentStatement, updateItemMetaStatement, upsertItemRowStatement, upsertTopicRowStatement,
  readSettingState, writeSetting,
} from "../db/sync";

/**
 * 同步引擎服务端编排（G6，按 G2 定稿：管理线计划「专项设计 — 同步契约与边界」）。
 * 逐操作独立 D1 batch 事务；幂等 (user_id, operation_id)；冲突不回滚批内其他操作。
 * 拉取分页（G2 §4 游标 = sync_log.seq）与回收站永久清除（G8）同在本层编排。
 * SQL 一律在 db 层（db/sync.ts、db/attachments.ts、db/trash.ts、db/keyWraps.ts）。
 */

export interface ApplyContext {
  db: SqlDatabase;
  userId: string;
  deviceId: string;
  now: number;
  requireLivePlainItem?: boolean;
}

/** Server-created items always insert. A retry can confirm its previous write without updating an existing item. */
export async function insertServerItem(ctx: ApplyContext, item: Item, operationId: string, additionalWrites: SqlStatement[] = []) {
  const duplicate = async () => {
    const previous = await readSyncOperation(ctx.db, ctx.userId, operationId);
    if (!previous) return null;
    if (previous.entity !== "item" || previous.entityId !== item.id || previous.result !== "applied") {
      throw new Error("operation_conflict");
    }
    return { itemId: item.id, rev: previous.rev, result: "duplicate" as const };
  };
  const previous = await duplicate();
  if (previous) return previous;
  try {
    await commitWrites(ctx.db, [
      insertItemRowStatement(ctx.db, ctx.userId, ctx.deviceId, item),
      appendSyncLogStatement(ctx.db, ctx.userId, "item", item.id, "upsert", item.rev, item.metaRev, ctx.now),
      recordSyncOperationStatement(ctx.db, ctx.userId, operationId, "item", item.id, "applied", item.rev, item.metaRev, item.contentHash, ctx.now, "strict_insert"),
      ...item.attachmentHashes.flatMap((hash) => realignAttachmentStatements(ctx.db, ctx.userId, hash, ctx.now)),
      ...additionalWrites,
    ]);
  } catch (error) {
    const raced = await duplicate();
    if (raced) return raced;
    throw error;
  }
  return { itemId: item.id, rev: item.rev, result: "applied" as const };
}

class SyncRejected extends Error {
  constructor(readonly code: string) {
    super(code);
  }
}

function conflictResult(operationId: string, state: { rev: number; metaRev: number; contentHash: string }): SyncOperationResult {
  const detail: SyncConflictDetail = { rev: state.rev, metaRev: state.metaRev, contentHash: state.contentHash };
  return { operationId, result: "conflict", detail };
}

function attachmentWrites(ctx: ApplyContext, hashes: string[]): SqlStatement[] {
  return [...new Set(hashes)].filter((sha256) => /^[0-9a-f]{64}$/.test(sha256))
    .flatMap((sha256) => realignAttachmentStatements(ctx.db, ctx.userId, sha256, ctx.now));
}

function itemAttachmentHashes(current: ItemState | null): string[] {
  try { return JSON.parse(current?.attachmentHashesJson ?? "[]") as string[]; } catch { return []; }
}

function commitItemWrites(
  ctx: ApplyContext, operation: OutboxOperation, current: ItemState | null, statements: SqlStatement[],
): Promise<void> {
  return commitWrites(ctx.db, [
    guardItemSyncWrite(ctx.db, ctx.userId, operation.entityId, operation.operationId, current),
    ...statements,
  ]);
}

async function applyMemoryOwnerSave(ctx: ApplyContext, operation: OutboxOperation, item: Item, current: ItemState): Promise<SyncOperationResult | null> {
  const binding = await readMemoryBinding(ctx.db, ctx.userId);
  if (!binding.bindingId || binding.tableId !== item.id || item.content.scope !== "plain") return null;
  if (ctx.requireLivePlainItem) throw new SyncRejected("memory_table_bound");
  const target = await readMemoryTable(ctx.db, ctx.userId, item.id);
  if (!target || target.item.content.scope !== "plain") throw new SyncRejected("memory_unavailable");
  if (target.item.rev !== current.rev || target.item.metaRev !== current.metaRev || target.item.contentHash !== current.contentHash) throw new MemoryTableError("snapshot_retry");

  const serverMarkdown = target.item.content.markdown;
  const base = (operation.payload as { memoryBaseMarkdown?: unknown }).memoryBaseMarkdown;
  if (typeof base !== "string" && current.rev !== operation.baseRev) {
    await recordConflict(ctx, operation, current);
    return conflictResult(operation.operationId, current);
  }
  let merged: ReturnType<typeof mergeOwnerMemoryEdit>;
  try {
    merged = mergeOwnerMemoryEdit(typeof base === "string" ? base : serverMarkdown, serverMarkdown, item.content.markdown, ctx.now);
  } catch (error) {
    if (!(error instanceof MemoryTableError)) throw error;
    if (error.code !== "row_conflict") throw new SyncRejected(`memory_${error.code}`);
    await recordConflict(ctx, operation, current);
    return conflictResult(operation.operationId, current);
  }
  const { markdown, conflict } = merged;
  const guard = guardMemoryOwnerBinding(ctx.db, ctx.userId, binding.bindingId, item.id);
  if (markdown === serverMarkdown) {
    await commitItemWrites(ctx, operation, current, [guard,
      recordSyncOperationStatement(ctx.db, ctx.userId, operation.operationId, "item", item.id, conflict ? "conflict" : "duplicate",
        current.rev, current.metaRev, current.contentHash, ctx.now, "strict_insert"),
      ...(conflict ? [appendSyncLogStatement(ctx.db, ctx.userId, "item", item.id, "upsert", current.rev, current.metaRev, ctx.now)] : []),
    ]);
    return conflict ? conflictResult(operation.operationId, current)
      : { operationId: operation.operationId, result: "duplicate", rev: current.rev, metaRev: current.metaRev, contentHash: current.contentHash };
  }
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(markdown));
  const contentHash = Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
  const rev = current.rev + 1;
  const attachmentHashes = [...new Set([...item.attachmentHashes, ...itemAttachmentHashes(current)])].filter((hash) => markdown.includes(hash));
  const updated = { ...target.item, rev, contentHash, updatedAt: ctx.now, attachmentHashes, content: { scope: "plain" as const, markdown } };
  await commitItemWrites(ctx, operation, current, [guard,
    updateItemContentStatement(ctx.db, ctx.userId, ctx.deviceId, updated, rev),
    appendSyncLogStatement(ctx.db, ctx.userId, "item", item.id, "upsert", rev, current.metaRev, ctx.now),
    recordSyncOperationStatement(ctx.db, ctx.userId, operation.operationId, "item", item.id, conflict ? "conflict" : "applied", rev,
      current.metaRev, contentHash, ctx.now, "strict_insert"),
    ...attachmentWrites(ctx, [...itemAttachmentHashes(current), ...attachmentHashes]),
  ]);
  return conflict ? conflictResult(operation.operationId, updated) : { operationId: operation.operationId, result: "applied", rev, metaRev: current.metaRev };
}

/**
 * 条目 upsert（G2 §1 版本通道 / §5 冲突裁决）：
 * 正文操作（操作层带 contentHash）与元数据操作各走各的版本通道——
 * 正文写只推进 rev、只改正文列；元数据写只推进 meta_rev、只改元数据列。
 * 版本前置条件只看对应通道：同端连续保存、改名后接着改正文都不会被误判成冲突；
 * 真冲突（正文哈希不同且正文版本前置不成立）才返回 409 detail（G2 §5-2）。
 */
async function applyItemUpsert(ctx: ApplyContext, operation: OutboxOperation): Promise<SyncOperationResult> {
  const item = (operation.payload as { item?: Item } | null)?.item;
  // 载荷中的 userId 一律忽略：归属以会话用户为准（FR-USR-3，服务端不信任客户端标识）。
  if (!item || item.id !== operation.entityId) throw new SyncRejected("invalid_payload");
  const current = await readItemState(ctx.db, ctx.userId, item.id);
  if (ctx.requireLivePlainItem && (!current || current.deletedAt !== null || current.encrypted || current.type !== item.type)) {
    return { operationId: operation.operationId, result: "rejected", code: "entity_missing" };
  }
  // 正文操作必带 contentHash（G2 §3 推送协议）；缺省即元数据操作。
  const contentOp = operation.contentHash !== undefined;
  if (contentOp && current?.type === "table" && item.type === "table" && current.deletedAt === null && !current.encrypted) {
    const result = await applyMemoryOwnerSave(ctx, operation, item, current);
    if (result) return result;
  }
  const noteTagsFromContent = contentOp && operation.noteTagsFromContent === true
    && current?.type === "note" && !current.encrypted && item.type === "note" && item.content.scope === "plain";
  if (current && contentOp) {
    // §5-1 正文一致收敛：版本落后也不算冲突，不生成冲突副本。
    const sameContent = item.contentHash === current.contentHash;
    // §5-4 Memo 字段级 LWW：以服务端接收时序为准，不产生冲突副本。
    const memoContent = current.type === "memo" && item.type === "memo";
    if (sameContent || (memoContent && item.updatedAt <= current.updatedAt)) {
      await commitItemWrites(ctx, operation, current, [
        recordSyncOperationStatement(ctx.db, ctx.userId, operation.operationId, "item", item.id, "duplicate",
          current.rev, current.metaRev, current.contentHash, ctx.now, "strict_insert"),
      ]);
      return { operationId: operation.operationId, result: "duplicate", rev: current.rev, metaRev: current.metaRev, contentHash: current.contentHash };
    }
    // §5-2 Note 正文真冲突：正文哈希不同且正文版本前置不成立。
    if (!memoContent && current.rev !== operation.baseRev) {
      await recordConflict(ctx, operation, current);
      return conflictResult(operation.operationId, current);
    }
  }
  if (current && !contentOp) {
    // §5-3 元数据冲突：服务端胜出、不生成副本；客户端按 detail 重拉该实体回填 meta_rev。
    if (current.metaRev !== operation.baseMetaRev) {
      await recordConflict(ctx, operation, current);
      return conflictResult(operation.operationId, current);
    }
  }
  // 版本推进：正文推进 rev，元数据推进 meta_rev；明文笔记的 YAML 标签跟随正文提交。
  const rev = current ? (contentOp ? Math.max(item.rev, current.rev + 1) : current.rev) : Math.max(item.rev, 1);
  const metaRev = current
    ? (contentOp && !noteTagsFromContent ? Math.max(item.metaRev, current.metaRev) : Math.max(item.metaRev, current.metaRev + 1))
    : Math.max(item.metaRev, 1);
  // 客户端的元数据版本落后（他端改过元数据）时，正文照落、元数据保持服务端值（G2 §5-3 服务端胜出）。
  const metadataStale = current ? operation.baseMetaRev !== current.metaRev : false;
  const statements: SqlStatement[] = [];
  if (current && !contentOp) {
    // 元数据写只落元数据列：正文与正文版本号保持服务端原值（避免把尚未上传的正文提前写进服务端）。
    statements.push(updateItemMetaStatement(ctx.db, ctx.userId, ctx.deviceId, item, metaRev));
  } else if (current && metadataStale) {
    // 元数据落后时保留服务端更新；YAML 标签索引属于这次正文写。
    statements.push(updateItemContentStatement(ctx.db, ctx.userId, ctx.deviceId, item, rev, noteTagsFromContent ? metaRev : undefined));
  } else {
    statements.push(upsertItemRowStatement(ctx.db, ctx.userId, ctx.deviceId, item, rev, metaRev));
  }
  if (operation.wraps && operation.wraps.length > 0) {
    statements.push(...itemWrapStatements(ctx.db, ctx.userId, item.id, operation.wraps, ctx.now));
  }
  statements.push(
    appendSyncLogStatement(ctx.db, ctx.userId, "item", item.id, "upsert", rev, metaRev, ctx.now),
    recordSyncOperationStatement(ctx.db, ctx.userId, operation.operationId, "item", item.id, "applied", rev, metaRev,
      current && !contentOp ? current.contentHash : item.contentHash, ctx.now, "strict_insert"),
    ...attachmentWrites(ctx, [...itemAttachmentHashes(current), ...item.attachmentHashes]),
  );
  await commitItemWrites(ctx, operation, current, statements);
  return { operationId: operation.operationId, result: "applied", rev, metaRev };
}

/**
 * 冲突落账：记幂等结果并补一条 sync_log。
 * 补日志是为了让拉取把服务端当前版本送达客户端（G2 §4）——
 * 否则冲突后客户端停留在旧版本号上，下次保存又撞同一条前置条件，冲突副本会反复出现。
 */
async function recordConflict(
  ctx: ApplyContext, operation: OutboxOperation, current: ItemState,
): Promise<void> {
  await commitItemWrites(ctx, operation, current, [
    recordSyncOperationStatement(ctx.db, ctx.userId, operation.operationId, "item", operation.entityId, "conflict",
      current.rev, current.metaRev, current.contentHash, ctx.now, "strict_insert"),
    appendSyncLogStatement(ctx.db, ctx.userId, "item", operation.entityId, "upsert", current.rev, current.metaRev, ctx.now),
  ]);
}

/** 软删：删除不推 rev（与客户端语义一致）；并发编辑胜由后续 upsert 复活（G2 §5-5）。 */
async function applyItemDelete(ctx: ApplyContext, operation: OutboxOperation): Promise<SyncOperationResult> {
  const current = await readItemState(ctx.db, ctx.userId, operation.entityId);
  if (!current) {
    // 删除是幂等操作：条目已物理删除或从未上传时，目标状态已经满足。
    // 记下操作结果以清除客户端 outbox；不追加墓碑，因为当前没有可变更的服务端实体。
    await commitItemWrites(ctx, operation, null, [
      recordSyncOperationStatement(ctx.db, ctx.userId, operation.operationId, "item", operation.entityId,
        "applied", operation.baseRev, operation.baseMetaRev, null, ctx.now, "strict_insert"),
    ]);
    return {
      operationId: operation.operationId,
      result: "applied",
      rev: operation.baseRev,
      metaRev: operation.baseMetaRev,
    };
  }
  // 前置条件只看正文版本 rev：元数据版本与删除无关，不该让一次改名把删除挡成冲突。
  if (current.rev !== operation.baseRev) {
    await recordConflict(ctx, operation, current);
    return conflictResult(operation.operationId, current);
  }
  const deletedAt = (operation.payload as { deletedAt?: number } | null)?.deletedAt ?? ctx.now;
  await commitItemWrites(ctx, operation, current, [
    markItemDeletedStatement(ctx.db, ctx.userId, ctx.deviceId, operation.entityId, deletedAt),
    appendSyncLogStatement(ctx.db, ctx.userId, "item", operation.entityId, "delete", current.rev, current.metaRev, ctx.now),
    recordSyncOperationStatement(ctx.db, ctx.userId, operation.operationId, "item", operation.entityId,
      "applied", current.rev, current.metaRev, current.contentHash, ctx.now, "strict_insert"),
    ...attachmentWrites(ctx, itemAttachmentHashes(current)),
  ]);
  return { operationId: operation.operationId, result: "applied", rev: current.rev, metaRev: current.metaRev };
}

async function applyTopic(ctx: ApplyContext, operation: OutboxOperation): Promise<SyncOperationResult> {
  const topic = (operation.payload as { topic?: TopicNode } | null)?.topic;
  if (!topic || topic.id !== operation.entityId) throw new SyncRejected("invalid_payload");
  const deletedAt = operation.action === "delete" ? topic.deletedAt ?? ctx.now : topic.deletedAt;
  const statements = [upsertTopicRowStatement(ctx.db, ctx.userId, topic, deletedAt)];
  if (operation.wraps && operation.wraps.length > 0 && operation.action === "upsert") {
    statements.push(...topicWrapStatements(ctx.db, ctx.userId, topic.id, operation.wraps, ctx.now));
  }
  statements.push(
    appendSyncLogStatement(ctx.db, ctx.userId, "topic", topic.id, operation.action, 0, 0, ctx.now),
    recordSyncOperationStatement(ctx.db, ctx.userId, operation.operationId, "topic", topic.id, "applied", 0, 0, null, ctx.now),
  );
  await commitWrites(ctx.db, statements);
  return { operationId: operation.operationId, result: "applied", rev: 0, metaRev: 0 };
}

async function applyMemoComment(ctx: ApplyContext, operation: OutboxOperation): Promise<SyncOperationResult> {
  const incoming = (operation.payload as { comment?: MemoComment } | null)?.comment;
  if (!incoming || incoming.id !== operation.entityId || !incoming.memoId || typeof incoming.content !== "string" || (incoming.parentId != null && typeof incoming.parentId !== "string")) {
    throw new SyncRejected("invalid_payload");
  }
  const owner = await readMemoOwnerState(ctx.db, ctx.userId, incoming.memoId);
  if (!owner || owner.type !== "memo" || owner.deleted_at !== null) throw new SyncRejected("memo_unavailable");
  // 回复的父评论结构预检（与 0038 触发器同口径，错误显式化，不依赖 D1 错误文本）：
  // 父不存在可能是根评论操作尚未同步（暂态），按 unavailable 退避重试而不是死信。
  if (incoming.parentId) {
    const parent = await readMemoCommentParentState(ctx.db, ctx.userId, incoming.parentId);
    if (!parent) throw new Error("memo_comment_parent_pending");
    if (parent.memo_id !== incoming.memoId || parent.parent_id !== null
      || (parent.deleted_at !== null && incoming.deletedAt === null)) {
      throw new SyncRejected("invalid_parent");
    }
  }
  const current = await readMemoCommentState(ctx.db, ctx.userId, incoming.id);
  if (operation.action === "delete") {
    if (!current) throw new SyncRejected("entity_missing");
    if (current.deleted_at !== null) return { operationId: operation.operationId, result: "duplicate", rev: current.rev, metaRev: 0, contentHash: null };
    if (current.rev !== operation.baseRev) {
      return { operationId: operation.operationId, result: "conflict", detail: { rev: current.rev, metaRev: 0, contentHash: null } };
    }
    const deletedAt = incoming.deletedAt ?? ctx.now;
    // 删除根评论时同批级联墓碑其全部回复（G8：删父不留活子）；回复墓碑随 sync_log 下发，
    // 其他设备据此清理本地线程。单 batch 保证根与回复的删除原子生效。
    const statements: SqlStatement[] = [
      upsertMemoCommentStatement(ctx.db, { ...incoming, userId: ctx.userId, rev: current.rev + 1, updatedAt: deletedAt, deletedAt }),
      appendSyncLogStatement(ctx.db, ctx.userId, "memo_comment", incoming.id, "delete", current.rev + 1, 0, ctx.now),
    ];
    for (const child of await readMemoCommentChildren(ctx.db, ctx.userId, incoming.id)) {
      statements.push(markMemoCommentDeletedStatement(ctx.db, ctx.userId, child.id, deletedAt));
      statements.push(appendSyncLogStatement(ctx.db, ctx.userId, "memo_comment", child.id, "delete", child.rev + 1, 0, ctx.now));
    }
    statements.push(recordSyncOperationStatement(ctx.db, ctx.userId, operation.operationId, "memo_comment", incoming.id, "applied", current.rev + 1, 0, null, ctx.now));
    await commitWrites(ctx.db, statements);
    return { operationId: operation.operationId, result: "applied", rev: current.rev + 1, metaRev: 0 };
  }
  if (current && (current.rev > incoming.rev || (current.rev === incoming.rev && current.updated_at >= incoming.updatedAt))) {
    return { operationId: operation.operationId, result: "duplicate", rev: current.rev, metaRev: 0, contentHash: null };
  }
  const comment = { ...incoming, parentId: incoming.parentId ?? null, userId: ctx.userId, rev: Math.max(incoming.rev, (current?.rev ?? 0) + 1), deletedAt: null };
  await upsertMemoCommentStatement(ctx.db, comment).run();
  await appendSyncLog(ctx.db, ctx.userId, "memo_comment", comment.id, "upsert", comment.rev, 0, ctx.now);
  await recordSyncOperation(ctx.db, ctx.userId, operation.operationId, "memo_comment", comment.id, "applied", comment.rev, 0, null, ctx.now);
  return { operationId: operation.operationId, result: "applied", rev: comment.rev, metaRev: 0 };
}

const ORDINARY_SETTING_KEYS = new Set(["appearance", "workspace", "attachmentPolicy", AI_SETTING_KEY, RAINDROP_SETTING_KEY, PROPERTY_TEMPLATES_SETTING_KEY, TABLE_VIEW_SETTING_KEY]);

function ordinarySettingValue(key: string, value: unknown): unknown {
  if (key === AI_SETTING_KEY) return normalizeAiSettings(value);
  if (key === RAINDROP_SETTING_KEY) return normalizeRaindropSettings(value);
  if (key === TABLE_VIEW_SETTING_KEY) return normalizeTableViewSettings(value);
  if (key === "attachmentPolicy") {
    const raw = typeof value === "object" && value !== null ? value as { maxBytes?: unknown; allowedExtensions?: unknown } : {};
    const maxBytes = typeof raw.maxBytes === "number" && Number.isFinite(raw.maxBytes) ? Math.max(1, Math.min(20 * 1024 * 1024, Math.floor(raw.maxBytes))) : 20 * 1024 * 1024;
    const allowedExtensions = Array.isArray(raw.allowedExtensions)
      ? [...new Set(raw.allowedExtensions.filter((entry): entry is string => typeof entry === "string").map((entry) => entry.toLowerCase().replace(/^\./, "").trim()).filter((entry) => /^[a-z0-9]{1,12}$/.test(entry)))].slice(0, 64)
      : ["png", "jpg", "jpeg", "gif", "webp", "pdf", "txt", "md"];
    return { maxBytes, allowedExtensions };
  }
  return value;
}

async function applySetting(ctx: ApplyContext, operation: OutboxOperation): Promise<SyncOperationResult> {
  const incoming = (operation.payload as { setting?: UserSetting } | null)?.setting;
  if (!incoming || incoming.key !== operation.entityId || !ORDINARY_SETTING_KEYS.has(incoming.key) || incoming.sensitivity !== "ordinary" ||
      !Number.isSafeInteger(operation.baseRev) || operation.baseRev < 0) throw new SyncRejected("invalid_payload");
  const current = await readSettingState(ctx.db, ctx.userId, incoming.key);
  if ((current?.rev ?? 0) !== operation.baseRev) {
    const rev = current?.rev ?? 0;
    await recordSyncOperation(ctx.db, ctx.userId, operation.operationId, "setting", incoming.key, "conflict", rev, 0, null, ctx.now);
    return { operationId: operation.operationId, result: "conflict", detail: { rev, metaRev: 0, contentHash: null } };
  }
  const next: UserSetting = {
    userId: ctx.userId, key: incoming.key, sensitivity: "ordinary",
    value: ordinarySettingValue(incoming.key, incoming.value),
    rev: operation.baseRev + 1, updatedAt: ctx.now,
  };
  const changed = await writeSetting(ctx.db, next, operation.baseRev, operation.operationId, ctx.now);
  if (changed !== 1) {
    const latest = await readSettingState(ctx.db, ctx.userId, incoming.key);
    const rev = latest?.rev ?? 0;
    await recordSyncOperation(ctx.db, ctx.userId, operation.operationId, "setting", incoming.key, "conflict", rev, 0, null, ctx.now);
    return { operationId: operation.operationId, result: "conflict", detail: { rev, metaRev: 0, contentHash: null } };
  }
  return { operationId: operation.operationId, result: "applied", rev: next.rev, metaRev: 0 };
}

/** 逐操作应用入口；单操作任何确定失败不影响其余操作（G2 §3）。 */
export async function applyOperation(ctx: ApplyContext, operation: OutboxOperation): Promise<SyncOperationResult> {
  // 并发写落库后重新读取，并继续使用请求原有的版本前置条件判定。
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      return await applyOperationOnce(ctx, operation);
    } catch (error) {
      if (!isItemSyncGuardFailure(error) && !isMemoryStateChanged(error) && !(error instanceof MemoryTableError && error.code === "snapshot_retry")) throw error;
    }
  }
  throw new Error("item_sync_busy");
}

async function applyOperationOnce(ctx: ApplyContext, operation: OutboxOperation): Promise<SyncOperationResult> {
  const previous = await readSyncOperation(ctx.db, ctx.userId, operation.operationId);
  if (previous) {
    if (previous.result === "rejected") {
      // rejected 不是已应用：旧服务端拒过的操作（如早前被拒的 ai 设置）在规则放行后
      // 同 operationId 重推须重新判定，删记录后落入下方正常流程（G2 §6 幂等只覆盖已应用）。
      await deleteSyncOperation(ctx.db, ctx.userId, operation.operationId);
    } else if (previous.result === "conflict") {
      return { operationId: operation.operationId, result: "conflict", detail: { rev: previous.rev, metaRev: previous.metaRev, contentHash: previous.contentHash } };
    } else {
      return { operationId: operation.operationId, result: "duplicate", rev: previous.rev, metaRev: previous.metaRev, contentHash: previous.contentHash };
    }
  }
  try {
    if (operation.entity === "item") {
      return operation.action === "delete" ? await applyItemDelete(ctx, operation) : await applyItemUpsert(ctx, operation);
    }
    if (operation.entity === "topic") {
      return await applyTopic(ctx, operation);
    }
    if (operation.entity === "memo_comment") return await applyMemoComment(ctx, operation);
    if (operation.entity === "setting") return await applySetting(ctx, operation);
    return { operationId: operation.operationId, result: "rejected", code: "unsupported_entity" };
  } catch (error) {
    if (error instanceof SyncRejected) {
      await recordSyncOperation(ctx.db, ctx.userId, operation.operationId, operation.entity, operation.entityId, "rejected", 0, 0, null, ctx.now);
      throw error;
    }
    throw error;
  }
}

/** 已知操作表清理（保留期 90 天随 G10 cleanup 执行；此处供测试与手动调用）。 */
export async function purgeOperationsBefore(ctx: ApplyContext, before: number): Promise<void> {
  await purgeSyncOperations(ctx.db, ctx.userId, before);
}

function isConstraintError(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error);
  return /CHECK constraint|NOT NULL|FOREIGN KEY|SQLITE_CONSTRAINT|datatype mismatch/i.test(message);
}

/** 批量推送入口：逐操作独立事务，单操作确定失败不影响其余（G2 §3）。
 *  载荷非法 / 约束失败是 rejected；存储或网络类故障是 unavailable，客户端退避重试，不记死信。 */
export async function applyOperations(ctx: ApplyContext, operations: OutboxOperation[]): Promise<SyncOperationResult[]> {
  const results: SyncOperationResult[] = [];
  for (const operation of operations) {
    try {
      results.push(await applyOperation(ctx, operation));
    } catch (error) {
      if (error instanceof SyncRejected) {
        results.push({ operationId: operation.operationId, result: "rejected", code: error.code });
      } else if (error instanceof Error && error.message.includes("recovery_code_binding_required")) {
        results.push({ operationId: operation.operationId, result: "rejected", code: "recovery_code_binding_required" });
      } else if (error instanceof Error && error.message.includes("attachment_retired")) {
        results.push({ operationId: operation.operationId, result: "rejected", code: "attachment_retired" });
      } else if (isConstraintError(error)) {
        await recordSyncOperation(ctx.db, ctx.userId, operation.operationId, operation.entity, operation.entityId, "rejected", 0, 0, null, ctx.now);
        results.push({ operationId: operation.operationId, result: "rejected", code: "invalid_payload" });
      } else {
        results.push({ operationId: operation.operationId, result: "rejected", code: "unavailable" });
      }
    }
  }
  return results;
}

/** 拉取分页上限（G2 定稿 200/页）。 */
const PULL_PAGE_LIMIT = 200;

const FULL_RESYNC_CURSOR = /^full:(\d+)$/;

/** 全量重同步单独分页。续页游标是 `full:<offset>`，最后一页才回到日志游标。主题/评论/设置只在第一页给全量。 */
async function buildFullResyncPage(db: SqlDatabase, userId: string, offset: number): Promise<SyncPage> {
  const probe = await readLogPage(db, userId, 0, 1);
  const items = await readAllItemsPage(db, userId, offset, PULL_PAGE_LIMIT);
  const hasMore = items.length === PULL_PAGE_LIMIT;
  const topics = offset === 0 ? await readAllTopics(db, userId) : [];
  const memoComments = offset === 0 ? await readAllMemoComments(db, userId) : [];
  const encryptedIds = items.filter((item) => item.content.scope !== "plain").map((item) => item.id);
  const wraps = await readItemWrapGroups(db, userId, encryptedIds);
  const topicWraps = offset === 0
    ? await readTopicWrapGroups(db, userId, topics.filter((topic) => topic.isEncSpace).map((topic) => topic.id))
    : [];
  const finalCursor = probe.oldestSeq === null ? "0" : String(probe.oldestSeq - 1);
  return {
    items, topics, memoComments, tombstones: [], wraps, topicWraps,
    settings: offset === 0 ? await readSettings(db, userId) : [],
    nextCursor: hasMore ? `full:${offset + items.length}` : finalCursor,
    hasMore, fullResync: true,
  };
}

/** 拉取一页（G2 §4）：游标早于保留窗口 → 全量重同步（fullResync，cursor=0 同样适用）；
 *  否则按 sync_log.seq 增量返回条目与墓碑；加密条目附带包装块（G7）。
 *  cursor 可以是数字日志游标，或全量续页 `full:<offset>`。 */
export async function buildSyncPage(db: SqlDatabase, userId: string, cursorRaw: string, now: number): Promise<SyncPage> {
  const full = FULL_RESYNC_CURSOR.exec(cursorRaw);
  if (full) return buildFullResyncPage(db, userId, Number(full[1]));
  const cursor = Number.parseInt(cursorRaw, 10);
  const safeCursor = Number.isSafeInteger(cursor) && cursor >= 0 ? cursor : 0;
  const page = await readLogPage(db, userId, safeCursor, PULL_PAGE_LIMIT);
  // 游标早于保留窗口 → 全量重同步（G2 §4）；cursor=0 同样适用（有日志被清理即缺失状态）。
  const oldestSeq = page.oldestSeq;
  if (oldestSeq !== null && oldestSeq > safeCursor + 1) return buildFullResyncPage(db, userId, 0);

  // Retained soft-delete rows return as items; only physically removed rows
  // need tombstones. Never send both for the same item/topic in one page.
  const itemIds = [...new Set(page.entries.filter((entry) => entry.entity === "item").map((entry) => entry.entityId))];
  const topicIds = [...new Set(page.entries.filter((entry) => entry.entity === "topic").map((entry) => entry.entityId))];
  const memoCommentIds = page.entries.filter((entry) => entry.entity === "memo_comment" && entry.op === "upsert").map((entry) => entry.entityId);
  const items = await readItems(db, userId, itemIds);
  const topics = await readTopics(db, userId, topicIds);
  const existingItemIds = new Set(items.map((item) => item.id));
  const existingTopicIds = new Set(topics.map((topic) => topic.id));
  const memoComments = await readMemoComments(db, userId, memoCommentIds);
  const encryptedIds = items.filter((item) => item.content.scope !== "plain").map((item) => item.id);
  const wraps = await readItemWrapGroups(db, userId, encryptedIds);
  const topicWraps = await readTopicWrapGroups(db, userId, topics.filter((topic) => topic.isEncSpace).map((topic) => topic.id));
  const tombstones = page.entries.filter((entry) => entry.op === "delete"
      && (entry.entity === "item" ? !existingItemIds.has(entry.entityId)
        : entry.entity === "topic" ? !existingTopicIds.has(entry.entityId) : true))
    .map((entry) => toTombstone(entry, userId, now));
  return {
    items, topics, memoComments, tombstones, wraps, topicWraps, settings: await readSettings(db, userId),
    nextCursor: page.entries.length > 0 ? String(page.entries[page.entries.length - 1]!.seq) : String(safeCursor),
    hasMore: page.hasMore, fullResync: false,
  };
}

/** 回收站永久删除（G8，FR-VER-6）：仅已软删行；墓碑在软删时已传播；包装块随行清除。 */
export async function purgeTrashItems(db: SqlDatabase, userId: string, ids: string[]): Promise<number> {
  return purgeDeletedItems(db, userId, ids);
}
