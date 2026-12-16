import { useListWindow } from "../../lib/useListWindow";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Check, FileText, MessageCircle, Pencil, Pin, Repeat2, Star, Trash2 } from "../../icons";
import type { Item } from "@menote/shared";
import { appendTags } from "@menote/shared";
import { MarkdownView } from "../markdown";
import { setTaskCheckbox } from "../../lib/markdownTasks";
import { convertMemoToNote, saveItemContent, saveItemMeta, softDeleteItem } from "../../services/contentService";
import { registerEditorSave } from "../../services/editorSaveService";
import { useMemoCommentCounts } from "../../services/contentHooks";
import { MemoCommentPanel, MemoQuotePanel } from "./MemoInlineEditors";
import { MemoImagePreview, type MemoImagePreviewData } from "./MemoImagePreview";
import { degradeMemoMarkdown, groupByDay, isPlainMemo, memoSourceLabel, memoText, statusLabel } from "./memoView";

interface MemoTimelineProps {
  selectedId?: string;
  userId: string;
  username: string;
  memos: Item[];
  allMemos: Item[];
  onDragItem: (event: React.DragEvent, id: string) => void;
  onOpenSource: (id: string) => void;
  onOpenNote: (id: string) => void;
  onQuoted: (item: Item) => void;
}

/** Memo 时间线（FR-MEMO-1）：默认视图、原位编辑（源文本，保存/失焦渲染）、任务复选框可点。 */
export function MemoTimeline({ selectedId, userId, username, memos, allMemos, onDragItem, onOpenSource, onOpenNote, onQuoted }: MemoTimelineProps) {
  const page = useListWindow(memos, selectedId);
  const counts = useMemoCommentCounts(userId);
  const [imagePreview, setImagePreview] = useState<MemoImagePreviewData | null>(null);
  if (memos.length === 0) {
    return (
      <div className="mn-empty" role="status">
        <div>
          <p className="mn-empty-title">还没有 Memo</p>
          <p className="mn-empty-detail">用左侧输入框记一条，随手写的内容会出现在时间线里。</p>
        </div>
      </div>
    );
  }
  const groups = groupByDay(page.rows);
  return (
    <div className="mn-timeline" aria-label="Memo 时间线">
      {page.before}
      {groups.map((group) => (
        <section className="mn-memo-day" key={group.key} aria-labelledby={`memo-${group.key}`}>
          <h2 className="mn-mgroup" id={`memo-${group.key}`}>{group.label}</h2>
          {group.memos.map((memo) => (
            <MemoTimelineEntry key={memo.id} timestamp={memo.createdAt}>
              <MemoCard commentCount={counts?.get(memo.id) ?? 0} userId={userId} username={username} memo={memo} allMemos={allMemos} onDragItem={onDragItem} onOpenSource={onOpenSource} onOpenNote={onOpenNote} onQuoted={onQuoted} onImagePreview={setImagePreview} />
            </MemoTimelineEntry>
          ))}
        </section>
      ))}
      {page.after}
      {imagePreview && <MemoImagePreview image={imagePreview} onClose={() => setImagePreview(null)} />}
    </div>
  );
}

export function MemoTimelineEntry({ timestamp, children }: { timestamp: number; children: ReactNode }) {
  const date = new Date(timestamp);
  return (
    <div className="mn-memo-entry">
      <time className="mn-memo-meta" dateTime={date.toISOString()}>{date.toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit", hour12: false })}</time>
      {children}
    </div>
  );
}

function MemoCard({ commentCount, userId, username, memo, allMemos, onDragItem, onOpenSource, onOpenNote, onQuoted, onImagePreview }: { commentCount: number; userId: string; username: string; memo: Item; allMemos: Item[]; onDragItem: (event: React.DragEvent, id: string) => void; onOpenSource: (id: string) => void; onOpenNote: (id: string) => void; onQuoted: (item: Item) => void; onImagePreview: (image: MemoImagePreviewData) => void }) {
  const plain = isPlainMemo(memo);
  const source = memoText(memo);
  // FR-MEMO-9：标签写在正文里。存量条目的标签还没落进正文时，末尾补齐后再展示与编辑。
  const body = appendTags(source, memo.tags);
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(body);
  const [panel, setPanel] = useState<"comments" | "quote" | null>(null);
  const [conversion, setConversion] = useState<"idle" | "busy" | "done" | "error">("idle");
  const [createdNoteId, setCreatedNoteId] = useState<string | null>(null);
  const rendered = degradeMemoMarkdown(body);
  const status = statusLabel(memo.status);
  const originLabel = memoSourceLabel(memo);

  const saving = useRef(false);
  const [busy, setBusy] = useState(false);
  const [saveError, setSaveError] = useState(false);
  useEffect(() => editing ? registerEditorSave(userId, async () => false) : undefined, [editing, userId]);
  const commit = async () => {
    if (saving.current) return;
    saving.current = true;
    setBusy(true);
    try {
      if (plain && value !== source) await saveItemContent(userId, memo.id, value);
      setEditing(false);
      setSaveError(false);
    } catch {
      setSaveError(true);
    } finally {
      saving.current = false;
      setBusy(false);
    }
  };

  const toggleTask = async (ordinal: number, checked: boolean) => {
    if (!plain) return;
    const next = setTaskCheckbox(body, ordinal, checked);
    if (next !== body) await saveItemContent(userId, memo.id, next);
  };

  const convertToNote = async () => {
    if (!plain || conversion === "busy") return;
    setConversion("busy");
    try {
      const note = await convertMemoToNote(userId, memo.id);
      setCreatedNoteId(note.id);
      setConversion("done");
    } catch {
      setConversion("error");
    }
  };

  return (
    <article
      id={`memo-${memo.id}`}
      className="mn-memo-card"
      draggable={!editing}
      onDragStart={(event) => onDragItem(event, memo.id)}
    >
      <div className="mn-memo-card-body">
        {editing ? (
          <><textarea readOnly={busy}
            className="mn-memo-edit" autoFocus value={value} aria-label="编辑 Memo 源文本"
            onChange={(event) => setValue(event.target.value)}
            onBlur={() => { if (!saveError) void commit(); }}
            onKeyDown={(event) => {
              if (saving.current || event.nativeEvent.isComposing) return;
              if (event.key === "Escape") { setSaveError(false); setValue(source); setEditing(false); }
              if ((event.ctrlKey || event.metaKey) && event.key === "Enter") void commit();
            }}
          />
          {saveError && <div role="alert">未保存，输入已保留。
            <button type="button" className="mn-textbtn" disabled={busy} onClick={() => void commit()}>重试保存</button>
          </div>}</>
        ) : plain ? (
          <>
            <MarkdownView markdown={rendered.markdown} className="mn-memo-body" highlightMemoTags onToggleTask={(ordinal, checked) => void toggleTask(ordinal, checked)} onImageClick={(src, alt) => onImagePreview({ src, alt })} />
            {rendered.raw.length > 0 && (
              <pre className="mn-memo-raw">{rendered.raw.join("\n")}</pre>
            )}
          </>
        ) : (
          <p className="mn-memo-locked">已加密</p>
        )}
        {status && <span className={`mn-memo-status ${memo.status}`}><i />{status}</span>}
        {memo.type === "memo" && plain && memo.memoQuote && (
          <aside className={`mn-memo-quote-snapshot ${allMemos.some((item) => item.id === memo.memoQuote?.sourceMemoId && item.deletedAt === null) ? "" : "is-source-deleted"}`}>
            <div className="mn-memo-quote-head"><span><Repeat2 /> 引自 {new Date(memo.memoQuote.sourceCreatedAt).toLocaleString()}</span>
              {allMemos.some((item) => item.id === memo.memoQuote?.sourceMemoId && item.deletedAt === null)
                ? <button type="button" onClick={() => onOpenSource(memo.memoQuote!.sourceMemoId)}>查看来源</button>
                : <span>来源已删除</span>}
            </div>
            <MarkdownView markdown={memo.memoQuote.snapshot} className="mn-memo-quote-content" highlightMemoTags onImageClick={(src, alt) => onImagePreview({ src, alt })} />
          </aside>
        )}
      </div>
      <footer className="mn-memo-footer">
        {originLabel && <span className="mn-memo-origin" title={originLabel}>{originLabel}</span>}
        <span className="mn-memo-actions">
          {plain && !editing && <>
            <button type="button" className="mn-minibtn" title={memo.pinned ? "取消置顶" : "置顶"} aria-label={memo.pinned ? "取消置顶 Memo" : "置顶 Memo"} aria-pressed={memo.pinned} onClick={() => void saveItemMeta(userId, memo.id, { pinned: !memo.pinned })}>
              <Pin aria-hidden="true" />
            </button>
            <button type="button" className="mn-minibtn" title={conversion === "done" ? "打开创建的 Note（原 Memo 保留）" : conversion === "busy" ? "转换中" : conversion === "error" ? "重试转文档" : "转文档"} aria-label={conversion === "done" ? "打开创建的 Note，原 Memo 保留" : conversion === "error" ? "转文档失败，重试" : "转为 Note"} disabled={conversion === "busy"} onClick={() => conversion === "done" && createdNoteId ? onOpenNote(createdNoteId) : void convertToNote()}>
              {conversion === "done" ? <Check aria-hidden="true" /> : <FileText aria-hidden="true" />}
            </button>
            <button type="button" className="mn-minibtn" aria-label="编辑 Memo" title="编辑 Memo" onClick={() => { setValue(source); setEditing(true); }}>
              <Pencil aria-hidden="true" />
            </button>
          </>}
          <button type="button" className="mn-minibtn" aria-label="移入回收站" title="移入回收站" onClick={() => void softDeleteItem(userId, memo.id)}>
            <Trash2 aria-hidden="true" />
          </button>
        </span>
        {plain && !editing && (
          <div className="mn-memo-interactions" aria-label="Memo 互动">
            <button type="button" aria-label={`评论${commentCount ? `，${commentCount} 条` : ""}`} title="评论" aria-expanded={panel === "comments"} onClick={() => setPanel((current) => current === "comments" ? null : "comments")}>
              <MessageCircle aria-hidden="true" />
              {commentCount > 0 && <span>{commentCount}</span>}
            </button>
            <button type="button" aria-label={memo.starred ? "取消收藏" : "收藏"} title={memo.starred ? "取消收藏" : "收藏"} aria-pressed={memo.starred} onClick={() => void saveItemMeta(userId, memo.id, { starred: !memo.starred })}>
              <Star aria-hidden="true" />
            </button>
            <button type="button" aria-label="引述" title="引述" aria-expanded={panel === "quote"} onClick={() => setPanel((current) => current === "quote" ? null : "quote")}>
              <Repeat2 aria-hidden="true" />
            </button>
          </div>
        )}
      </footer>
      {plain && !editing && panel === "comments" && <MemoCommentPanel userId={userId} username={username} memoId={memo.id} />}
      {plain && !editing && panel === "quote" && (
        <MemoQuotePanel userId={userId} memo={memo} onCancel={() => setPanel(null)} onCreated={(item) => { setPanel(null); onQuoted(item); }} />
      )}
    </article>
  );
}
