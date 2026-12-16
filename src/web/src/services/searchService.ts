import type { Item, TopicNode } from "@menote/shared";
import { parseEnvelope } from "./encryptionCommandService";
import { isNoteUnlocked, readPlain } from "./keyringService";
import { hiddenPrivateTopicIds } from "./privateSpaceService";
import { effectiveNoteTags, readNoteAliases } from "../lib/noteProperties";
import { splitFrontmatter } from "../lib/frontmatter";

/** 本地检索命中（FR-IA-10）。摘要只来自可展示的明文，不缓存正文副本。 */
export interface SearchHit {
  item: Item;
  title: string;
  snippet: string;
  locked: boolean;
  titleMatch: boolean;
}

const RESULT_LIMIT = 50;

export function searchTokens(query: string): string[] {
  return query.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
}

export function displayTitle(item: Item): string {
  const named = item.title?.trim();
  if (named) return named;
  if (item.content.scope === "plain") {
    const markdown = item.type === "note" ? splitFrontmatter(item.content.markdown).body : item.content.markdown;
    const line = markdown.split("\n").map((row) => row.trim()).find(Boolean);
    if (line) return line.replace(/^#{1,6}\s*/, "").slice(0, 80);
  }
  return item.type === "memo" ? "无标题 Memo" : "无标题";
}

function topicLabel(item: Item, topics: ReadonlyMap<string, TopicNode>): string {
  if (!item.topicId) return "";
  const topic = topics.get(item.topicId);
  if (!topic) return "";
  if (topic.isEncSpace) return "私人空间";
  const parent = topic.parentId ? topics.get(topic.parentId) : undefined;
  return parent ? `${parent.name} ${topic.name}` : topic.name;
}

function plainText(markdown: string): string {
  return markdown.replace(/[#>*`_[\]!()]/g, " ").replace(/\s+/g, " ").trim();
}

function snippetAround(markdown: string, token: string): string {
  const source = markdown.toLocaleLowerCase();
  const at = source.indexOf(token);
  const start = at < 0 ? 0 : Math.max(0, at - 24);
  const slice = plainText(markdown.slice(start, start + 96));
  return `${start > 0 ? "…" : ""}${slice}`;
}

/** 清单内同步过滤：明文正文可匹配；锁定条目只看标题、标签，不读取密文。 */
export function filterItems(items: Item[], query: string): Item[] {
  const tokens = searchTokens(query);
  if (!tokens.length) return items;
  return items.filter((item) => {
    const titleBlob = `${displayTitle(item)}\n${searchableProperties(item)}`.toLocaleLowerCase();
    const bodyBlob = item.content.scope === "plain" ? item.content.markdown.toLocaleLowerCase() : "";
    return tokens.every((token) => titleBlob.includes(token) || bodyBlob.includes(token));
  });
}

async function readableBody(item: Item): Promise<{ text: string; locked: boolean }> {
  if (item.content.scope === "plain") return { text: item.content.markdown, locked: false };
  if (!isNoteUnlocked(item.id)) return { text: "", locked: true };
  try {
    const plain = await readPlain(item.id, parseEnvelope(item.content.ciphertext));
    return plain === null ? { text: "", locked: true } : { text: plain, locked: false };
  } catch {
    return { text: "", locked: true };
  }
}

function searchableProperties(item: Item): string {
  const aliases = item.type === "note" && item.content.scope === "plain" ? readNoteAliases(item.content.markdown) : [];
  return [...effectiveNoteTags(item), ...aliases].join(" ");
}

/** 全局检索。多词为“同时包含”。锁定加密条目只匹配标题、标签和主题名（FR-ENC-5）。 */
export async function searchLocalItems(items: Item[], topics: TopicNode[], query: string): Promise<SearchHit[]> {
  const tokens = searchTokens(query);
  if (!tokens.length) return [];
  const hidden = hiddenPrivateTopicIds(topics);
  const byId = new Map(topics.map(topic => [topic.id, topic]));
  const hits: SearchHit[] = [];
  // 先按更新时间查看候选。命中足够的标题后，更旧的记录不能再进入前 50。
  const candidates = items.filter(item => item.deletedAt === null &&
    (!item.topicId || !hidden.has(item.topicId)) && (!item.groupId || !hidden.has(item.groupId)))
    .sort((a, b) => b.updatedAt - a.updatedAt);
  const bodyHits: SearchHit[] = [];
  for (const item of candidates) {
    const title = displayTitle(item);
    const titleBlob = `${title}\n${searchableProperties(item)}\n${topicLabel(item, byId)}`.toLocaleLowerCase();
    const bodyToken = tokens.find(token => !titleBlob.includes(token));
    if (bodyToken && hits.length + bodyHits.length >= RESULT_LIMIT) continue;
    const body = item.content.scope === "plain"
      ? { text: item.content.markdown, locked: false }
      : await readableBody(item);
    if (bodyToken) {
      const bodyBlob = body.text.toLocaleLowerCase();
      if (!tokens.every(token => titleBlob.includes(token) || bodyBlob.includes(token))) continue;
    }
    (bodyToken ? bodyHits : hits).push({
      item, title, locked: body.locked, titleMatch: !bodyToken,
      snippet: body.locked ? "已加密" : bodyToken ? snippetAround(body.text, bodyToken) : (plainText(body.text).slice(0, 80) || "无正文"),
    });
    if (hits.length === RESULT_LIMIT) break;
  }
  return hits.concat(bodyHits).slice(0, RESULT_LIMIT);
}
