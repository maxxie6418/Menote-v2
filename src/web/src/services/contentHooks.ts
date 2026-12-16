import { useEffect, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import type { Item, MemoComment, TopicNode } from "@menote/shared";
import { countAccountItems, isUnfiledItem, listActiveDocuments, listActiveItems, listItemsInSubtree, listMemos, listRecentItems, listTrashedItems, listUnfiled, getItem } from "../db/itemsRepo";
import { listAllMemoComments, listMemoComments } from "../db/memoCommentsRepo";
import { listSubtreeIds, listTopics } from "../db/topicsRepo";
import { subscribeLocalChanges } from "../lib/broadcast";
import { countPendingOutbox } from "../db/outboxRepo";
import { alwaysHiddenPrivateTopicIds, hiddenPrivateTopicIds } from "./privateSpaceService";
import { syncQueueStatus } from "./syncEngine";
import { effectiveNoteTags, normalizeNoteTags, noteTagKey, withEffectiveNoteTags } from "../lib/noteProperties";
import { splitFrontmatter } from "../lib/frontmatter";
import { readObsidianInlineTags } from "../lib/obsidianMarkdown";

/** 服务层数据钩子：UI 只经此读取本地库（结构检查：UI 禁直连 IndexedDB）。
 *  同标签页由 liveQuery 自动更新；跨标签页经无内容广播触发重读（refresh 版本号参与查询键）。 */

export function useLocalRefresh(enabled = true): number {
  const [version, setVersion] = useState(0);
  useEffect(() => enabled ? subscribeLocalChanges(() => setVersion((value) => value + 1)) : undefined, [enabled]);
  return version;
}

function useData<T>(querier: () => Promise<T> | undefined, deps: unknown[], enabled: boolean): T | undefined {
  const refresh = useLocalRefresh(enabled);
  return useLiveQuery(() => enabled ? querier() : undefined, [...deps, enabled, refresh], undefined);
}

/** 同标签页队列增减也实时刷新，不能只依赖跨标签页广播。 */
export function useSyncQueueStatus(userId: string): { pending: number; failed: number } {
  return useData(() => syncQueueStatus(userId), [userId], Boolean(userId)) ?? { pending: 0, failed: 0 };
}

export function useTopics(userId: string): TopicNode[] {
  return useData(() => (userId ? listTopics(userId) : undefined), [userId], Boolean(userId)) ?? [];
}

export function useLocalDataSummary(userId: string) {
  const lockVersion = useLockVersion();
  return useData(async () => countAccountItems(userId, hiddenPrivateTopicIds(await listTopics(userId))), [userId, lockVersion], Boolean(userId));
}

/** Non-Memo note/table counts for group rows; root topic counts are intentionally not rendered. */
export function useTopicItemCounts(userId: string): Record<string, number> {
  const lock = useLockVersion();
  const result = useData(async () => {
    const topics = await listTopics(userId);
    const hidden = hiddenPrivateTopicIds(topics);
    const counts: Record<string, number> = {};
    if (topics.some(topic => topic.depth === 1 && topic.deletedAt === null && !hidden.has(topic.id))) {
      for (const item of await listActiveDocuments(userId)) {
        if (item.topicId && item.groupId && !hidden.has(item.topicId) && !hidden.has(item.groupId)) {
          counts[item.groupId] = (counts[item.groupId] ?? 0) + 1;
        }
      }
    }
    return { counts, lock, userId };
  }, [userId, lock], Boolean(userId));
  return result?.lock === lock && result.userId === userId ? result.counts : {};
}

const EMPTY_HOME_SNAPSHOT = { items: [], topics: [], inboxCount: 0, recentInboxItems: [] };
const HOME_INBOX_PREVIEW_SIZE = 4;

/** 首页快照：使用同一次本地读取统计状态和生成收件箱预览。 */
export function useHomeSnapshot(userId: string): {
  items: Item[];
  topics: TopicNode[];
  inboxCount: number;
  recentInboxItems: Item[];
} {
  return useData(async () => {
    if (!userId) return EMPTY_HOME_SNAPSHOT;
    const [storedItems, topics] = await Promise.all([
      listActiveItems(userId),
      listTopics(userId),
    ]);
    const items = storedItems.map(withEffectiveNoteTags);
    const inbox = items.filter((item) => isUnfiledItem(item, "external"));
    inbox.sort((a, b) => b.createdAt - a.createdAt);
    return {
      items,
      topics: topics.filter((topic) => topic.deletedAt === null),
      inboxCount: inbox.length,
      recentInboxItems: inbox.slice(0, HOME_INBOX_PREVIEW_SIZE),
    };
  }, [userId], Boolean(userId)) ?? EMPTY_HOME_SNAPSHOT;
}

/** 当前本地待同步队列条数，供「我的」同步概览展示。 */
export function usePendingOutboxCount(): number {
  return useData(() => countPendingOutbox(), [], true) ?? 0;
}

export function useMemos(userId: string): Item[] {
  return useData(async () => {
    if (!userId) return [];
    const rows = await listMemos(userId);
    return rows.sort((a, b) => Number(b.pinned) - Number(a.pinned));
  }, [userId], Boolean(userId)) ?? [];
}

export function useMemoComments(userId: string, memoId: string): MemoComment[] {
  return useData(() => (userId && memoId ? listMemoComments(userId, memoId) : undefined), [userId, memoId], Boolean(userId && memoId)) ?? [];
}

export function useItem(userId: string, id: string | null): Item | undefined {
  return useData(async () => {
    const item = userId && id ? await getItem(userId, id) : undefined;
    return item ? withEffectiveNoteTags(item) : undefined;
  }, [userId, id], Boolean(userId && id));
}

/** 侧栏导航分区（UI 会话级状态，不含内容）。 */
export type BrowseSection =
  | { kind: "home" | "recent" | "inbox" | "drafts" | "starred" | "trash" }
  | { kind: "memos"; tag?: string }
  | { kind: "topic"; id: string }
  | { kind: "tag"; tag: string };

function browsableNoteTags(item: Item): string[] {
  const tags = effectiveNoteTags(item);
  if (item.type !== "note" || item.content.scope !== "plain") return tags;
  return normalizeNoteTags([...tags, ...readObsidianInlineTags(splitFrontmatter(item.content.markdown).body)]);
}

/** 全部标签（去重，FR-IA-8 标签入口）。 */
export function useNavigationSummary(userId: string) {
  const lock = useLockVersion();
  const result = useData(async () => {
    const [rows, topics] = await Promise.all([listActiveItems(userId), listTopics(userId)]);
    const hidden = hiddenPrivateTopicIds(topics);
    const privateIds = alwaysHiddenPrivateTopicIds(topics);
    const notes: string[] = [];
    const other: string[] = [];
    const memoTags = new Set<string>();
    let inbox = 0, drafts = 0;
    for (const row of rows) {
      if ((row.topicId && hidden.has(row.topicId)) || (row.groupId && hidden.has(row.groupId))) continue;
      if (isUnfiledItem(row, "external")) inbox++;
      if (isUnfiledItem(row, "manual")) drafts++;
      if (row.type === "note" && row.content.scope === "plain") notes.push(...browsableNoteTags(row));
      else other.push(...row.tags);
      if (row.type === "memo" && row.content.scope === "plain" && (!row.topicId || !privateIds.has(row.topicId))) {
        for (const tag of row.tags) memoTags.add(tag);
      }
    }
    const tags = [...new Set([...normalizeNoteTags(notes), ...other])].sort((a, b) => a.localeCompare(b));
    return { tags, memoTags, inbox, drafts, lock, userId };
  }, [userId, lock], Boolean(userId));
  return result?.lock === lock && result.userId === userId ? result : undefined;
}

export function useAllTags(userId: string): string[] {
  return useNavigationSummary(userId)?.tags ?? [];
}

export function useMemoCommentCounts(userId: string) {
  return useData(async () => {
    const counts = new Map<string, number>();
    for (const row of await listAllMemoComments(userId)) {
      if (row.deletedAt === null) counts.set(row.memoId, (counts.get(row.memoId) ?? 0) + 1);
    }
    return counts;
  }, [userId], Boolean(userId));
}

/** 普通 Memo 时间线可见标签，用于全局标签入口定位到 Memo。 */
export function visibleMemoTags(items: Item[], topics: TopicNode[]): Set<string> {
  const hidden = alwaysHiddenPrivateTopicIds(topics);
  return new Set(items
    .filter(memo => memo.type === "memo" && memo.content.scope === "plain" &&
      (!memo.topicId || !hidden.has(memo.topicId)) && (!memo.groupId || !hidden.has(memo.groupId)))
    .flatMap((memo) => memo.tags));
}

async function readSection(userId: string, section: BrowseSection): Promise<Item[]> {
  switch (section.kind) {
    case "home": case "memos": return [];
    case "recent": return listRecentItems(userId);
    case "inbox": return listUnfiled(userId, "external");
    case "drafts": return listUnfiled(userId, "manual");
    case "trash": return listTrashedItems(userId);
    case "starred": return (await listActiveItems(userId)).filter(row => row.starred).sort((a, b) => b.updatedAt - a.updatedAt);
    case "topic": return (await listItemsInSubtree(userId, await listSubtreeIds(userId, section.id)))
      .sort((a, b) => b.updatedAt - a.updatedAt);
    case "tag": {
      const tag = section.tag;
      const key = noteTagKey(tag);
      return (await listActiveDocuments(userId)).map(withEffectiveNoteTags)
        .filter(row => row.type === "note" && row.content.scope === "plain"
          ? browsableNoteTags(row).some(value => {
            const normalized = noteTagKey(value);
            return normalized === key || normalized.startsWith(`${key}/`);
          }) : row.tags.includes(tag))
        .sort((a, b) => b.updatedAt - a.updatedAt || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
    }
  }
}

/** 查询结果带分区及锁版本，禁止切换时将旧分区传给批量操作。 */
export function useSectionItems(userId: string, section: BrowseSection): Item[] | undefined {
  const lock = useLockVersion();
  const key = JSON.stringify([userId, section, lock]);
  const result = useData(async () => {
    if (!userId || section.kind === "home" || section.kind === "memos") return { key, rows: [] };
    const hidden = hiddenPrivateTopicIds(await listTopics(userId));
    if (section.kind === "topic" && hidden.has(section.id)) return { key, rows: [] };
    const rows = (await readSection(userId, section)).filter(row =>
      (!row.topicId || !hidden.has(row.topicId)) && (!row.groupId || !hidden.has(row.groupId)));
    return { key, rows };
  }, [key], Boolean(userId));
  return result?.key === key ? result.rows : undefined;
}

import { subscribeLockState, getLockVersion } from "./keyringService";
import { searchLocalItems, searchTokens, type SearchHit } from "./searchService";

/** 锁定状态版本号（G7）：解锁/锁定时触发重渲染。 */
export function useLockVersion(): number {
  const [version, setVersion] = useState(getLockVersion);
  useEffect(() => subscribeLockState(() => setVersion(getLockVersion())), []);
  return version;
}

/** 已启用加密的条目数（设置·恢复码区展示用）。 */
export function useEncryptedCount(userId: string): number {
  return useData(async () => {
    if (!userId) return 0;
    const { localDb } = await import("../db/localDb");
    return localDb.items.where("userId").equals(userId)
      .filter((item) => item.content.scope !== "plain").count();
  }, [userId], Boolean(userId)) ?? 0;
}


function useDebounced(value: string, delay = 150): string {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(value), delay);
    return () => window.clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}

/** 首页与移动首页的全局本地检索。空查询不查库。 */
export function useLocalSearch(items: Item[], topics: TopicNode[], query: string): SearchHit[] | undefined {
  const lock = useLockVersion();
  const active = useDebounced(query.trim(), 150);
  const ready = Boolean(active && query.trim() === active);
  const result = useLiveQuery(async () => {
    if (!ready || !searchTokens(active).length) return undefined;
    const hidden = alwaysHiddenPrivateTopicIds(topics);
    const visible = items.filter(row => (!row.topicId || !hidden.has(row.topicId)) && (!row.groupId || !hidden.has(row.groupId)));
    return { active, lock, hits: await searchLocalItems(visible, topics, active) };
  }, [items, topics, active, lock, ready]);
  if (!query.trim()) return [];
  return ready && result?.active === active && result.lock === lock ? result.hits : undefined;
}
