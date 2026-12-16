import type { Item } from "@menote/shared";
import { localDb } from "./localDb";

/** 条目本地读写；读一律以本地库为源（分层规则：services → db → IndexedDB）。 */

export async function getItem(userId: string, id: string): Promise<Item | undefined> {
  const row = await localDb.items.get(id);
  return row && row.userId === userId ? row : undefined;
}

export async function listUserItems(userId: string): Promise<Item[]> {
  return localDb.items.where("userId").equals(userId).toArray();
}

export async function listActiveItems(userId: string): Promise<Item[]> {
  // 先用索引批量获取，避免 Dexie.filter 为每条记录调度一次游标回调。
  return (await listUserItems(userId)).filter(item => item.deletedAt === null);
}

function byId(a: Item, b: Item): number {
  return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
}

export async function listActiveNotes(userId: string): Promise<Item[]> {
  return (await localDb.items.where("[userId+type]").equals([userId, "note"]).toArray())
    .filter(item => item.deletedAt === null);
}

/** 用已有类型索引排除 Memo。两类查询共享事务，避免转换类型时重复或遗漏。 */
export async function listActiveDocuments(userId: string): Promise<Item[]> {
  return localDb.transaction("r", localDb.items, async () => {
    const [notes, tables] = await Promise.all([
      listActiveNotes(userId),
      localDb.items.where("[userId+type]").equals([userId, "table"]).toArray(),
    ]);
    return notes.concat(tables.filter(item => item.deletedAt === null));
  });
}

export async function countAccountItems(userId: string, hiddenTopics: ReadonlySet<string>) {
  const summary = { note: 0, memo: 0, table: 0, trash: 0 };
  await localDb.items.where("userId").equals(userId).each((item) => {
    if ((item.topicId && hiddenTopics.has(item.topicId)) || (item.groupId && hiddenTopics.has(item.groupId))) return;
    summary[item.deletedAt === null ? item.type : "trash"]++;
  });
  return summary;
}

export async function putItem(item: Item): Promise<void> {
  await localDb.items.put(item);
}

export async function bulkPutItems(items: Item[]): Promise<void> {
  await localDb.items.bulkPut(items);
}

/** 穿透聚合（FR-IA-3）：直属 + 子层级，扁平排列；回收站行不在此列出（G8 有独立入口）。 */
export async function listItemsInSubtree(userId: string, topicIds: string[]): Promise<Item[]> {
  if (!topicIds.length) return [];
  return localDb.transaction("r", localDb.items, async () => {
    // 用索引批量读取，避免大主题逐条回查正文。主题和分组可能同时命中。
    const batches = await Promise.all([...new Set(topicIds)].flatMap(id =>
      ["topicId", "groupId"].map(index => localDb.items.where(index).equals(id).toArray())));
    const unique = new Map<string, Item>();
    for (const rows of batches) {
      for (const row of rows) {
        if (row.userId === userId && row.deletedAt === null) unique.set(row.id, row);
      }
    }
    return [...unique.values()].sort(byId);
  });
}

/** 未归类（收件箱/草稿箱）：type ≠ memo 且 topicId 为空；source 区分两个固定入口。 */
export function isUnfiledItem(item: Item, source: "manual" | "external"): boolean {
  return item.deletedAt === null && item.type !== "memo" && item.topicId === null
    && (source === "manual" ? item.source === "manual" : item.source !== "manual");
}

export async function listUnfiled(userId: string, source: "manual" | "external"): Promise<Item[]> {
  const rows = (await listActiveDocuments(userId)).filter(row => isUnfiledItem(row, source));
  return rows.sort((a, b) => (source === "external" ? b.createdAt - a.createdAt : 0) ||
    byId(a, b));
}

export async function listMemos(userId: string, limit?: number): Promise<Item[]> {
  const rows = (await localDb.items.where("[userId+type]").equals([userId, "memo"]).toArray())
    .filter(row => row.deletedAt === null);
  rows.sort((a, b) => b.createdAt - a.createdAt);
  return limit === undefined ? rows : rows.slice(0, limit);
}

export async function listTrashedItems(userId: string): Promise<Item[]> {
  // deletedAt 为 null 时 IndexedDB 不建立复合索引项。
  const rows = await localDb.items.where("[userId+deletedAt]")
    .between([userId, -Infinity], [userId, Infinity], true, true).toArray();
  return rows.sort(byId);
}

/** 最近编辑：全部非删除条目按 updatedAt 倒序（含未归类）。 */
export async function listRecentItems(userId: string, limit?: number): Promise<Item[]> {
  const rows = await listActiveDocuments(userId);
  rows.sort((a, b) => b.updatedAt - a.updatedAt || byId(a, b));
  return limit === undefined ? rows : rows.slice(0, limit);
}
