import { Check, FolderInput, Menu, Minus, Plus, Search, Trash2 } from "../icons";
import { useEffect, useRef, useState, type ReactNode } from "react";
import type { Item } from "@menote/shared";
import type { LayoutMode, MobilePane } from "../lib/layout";
import { NoteGrid, NoteList } from "../features/notes";
import { filterItems } from "../services/searchService";

interface MainLayoutProps {
  layout: LayoutMode;
  title: string;
  showCreatedAt?: boolean;
  items: Item[] | undefined;
  selectedNoteId: string | null;
  topicOverview?: boolean;
  onSelectNote: (id: string) => void;
  onMoveNote?: (item: Item) => void | Promise<unknown>;
  onToggleStar?: (item: Item) => void | Promise<unknown>;
  onTrashNote?: (item: Item) => void | Promise<unknown>;
  onAiSummary?: (item: Item) => void;
  onBatchMove?: (items: Item[], onMoved: () => void) => void;
  onBatchTrash?: (items: Item[]) => Promise<boolean>;
  onCreateNote?: () => void;
  emptyTitle: string;
  emptyDetail: string;
  document: ReactNode;
  headerExtra?: ReactNode;
  mobilePane: MobilePane;
  onBackToList: () => void;
  onOpenDrawer: () => void;
  listNavigation?: ReactNode;
}

/* 主区：笔记清单与文章区（FR-IA-7），数据由 AppShell 注入。 */
export function MainLayout({ layout, title, showCreatedAt, items, selectedNoteId, topicOverview, onSelectNote, onMoveNote, onToggleStar, onTrashNote, onAiSummary, onBatchMove, onBatchTrash, onCreateNote, emptyTitle, emptyDetail, document, headerExtra, mobilePane, onBackToList, onOpenDrawer, listNavigation }: MainLayoutProps) {
  const [query, setQuery] = useState("");
  const [picked, setPicked] = useState<Set<string> | null>(null);
  const picking = picked !== null;
  const anchorId = useRef<string | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const pickButton = useRef<HTMLButtonElement>(null);
  const filtering = query.trim().length > 0;
  const shown = items ? filterItems(items, query) : items;
  const pickable = (shown ?? []).filter((item) => item.type !== "memo");
  const pickedItems = pickable.filter((item) => picked?.has(item.id));
  const allPicked = pickable.length > 0 && pickedItems.length === pickable.length;
  const pickCount = `已选 ${pickedItems.length} 篇，共 ${pickable.length} 篇`;
  const exitPicking = () => {
    anchorId.current = null;
    setPicked(null);
  };
  useEffect(exitPicking, [title]);
  const toggleAll = () => {
    anchorId.current = null;
    const next = new Set(picked);
    for (const { id } of pickable) {
      if (allPicked) next.delete(id);
      else next.add(id);
    }
    setPicked(next);
  };
  const togglePicked = (id: string, extend: boolean) => {
    const anchor = anchorId.current;
    setPicked((current) => {
      const next = new Set(current);
      if (extend && anchor) {
        const ids = pickable.map((item) => item.id);
        const from = ids.indexOf(anchor);
        const to = ids.indexOf(id);
        if (from >= 0 && to >= 0) {
          const [start, end] = from < to ? [from, to] : [to, from];
          for (const pickedId of ids.slice(start, end + 1)) next.add(pickedId);
          return next;
        }
      }
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
    anchorId.current = id;
  };
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k" && !(event.target instanceof HTMLElement && event.target.closest("input, textarea, [contenteditable=true]"))) {
        event.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  const singlePane = layout === "tablet" || layout === "mobile";
  const showList = !singlePane || mobilePane === "list";
  const showDoc = !singlePane || mobilePane === "doc";
  const showOverview = !singlePane && topicOverview && selectedNoteId === null;
  const resultProps = {
    items: shown,
    selectedId: selectedNoteId,
    onSelect: onSelectNote,
    emptyTitle: filtering ? "没有匹配的内容" : emptyTitle,
    emptyDetail: filtering ? "换个词，或清空搜索。" : emptyDetail,
    picking,
    pickedIds: picked ?? undefined,
    onTogglePicked: togglePicked,
  };

  return (
    <main className="mn-main" aria-label="主区">
      {showList && (
        <section className="mn-listcol" aria-label="笔记清单" onKeyDown={(event) => {
          if (picking && event.key === "Escape" && !event.defaultPrevented && event.currentTarget.contains(event.target as Node)) {
            event.preventDefault();
            exitPicking();
            pickButton.current?.focus();
          }
        }}>
          {listNavigation}
          <div className={picking ? "mn-listhead mn-listpick" : "mn-listhead"}
            role={picking ? "toolbar" : undefined} aria-label={picking ? "批量操作" : undefined}>
            {picking ? (
              <>
                <button type="button" className="mn-textbtn mn-pick-all" role="checkbox"
                  aria-checked={allPicked || (pickedItems.length ? "mixed" : false)}
                  title={allPicked ? "取消全选" : "全选"} disabled={!pickable.length} onClick={toggleAll}>
                  <span className="mn-pickbox" aria-hidden="true">{allPicked ? <Check /> : pickedItems.length > 0 && <Minus />}</span>
                  全选
                </button>
                <span className="mn-pick-count" role="status" title={pickCount} aria-label={pickCount}>
                  {pickedItems.length} / {pickable.length}
                </span>
                <button type="button" className="mn-iconbtn" aria-label="移动" title="移动到…" disabled={!pickedItems.length}
                  onClick={() => onBatchMove?.(pickedItems, exitPicking)}>
                  <FolderInput aria-hidden="true" />
                </button>
                <button type="button" className="mn-iconbtn mn-pick-trash" aria-label="移入回收站" title="移入回收站"
                  disabled={!pickedItems.length} onClick={async () => { if (await onBatchTrash?.(pickedItems)) exitPicking(); }}>
                  <Trash2 aria-hidden="true" />
                </button>
              </>
            ) : (
              <>
                <span className="mn-listhead-left">
                  {singlePane && (
                    <button type="button" className="mn-iconbtn" aria-label="打开侧栏" onClick={onOpenDrawer}>
                      <Menu />
                    </button>
                  )}
                  <span className="mn-listhead-title">{title}</span>
                </span>
                {headerExtra}
              </>
            )}
            {(picking || (onBatchMove && onBatchTrash && pickable.length > 0)) && (
              <button type="button" ref={pickButton} className="mn-textbtn" onClick={picking ? exitPicking : () => setPicked(new Set())}>
                {picking ? "取消" : "选择"}
              </button>
            )}
            {!picking && onCreateNote && <button type="button" className="mn-iconbtn" aria-label="在当前主题或分类中新建笔记" title="新建笔记" onClick={onCreateNote}><Plus /></button>}
          </div>
          <label className="mn-listsearch">
            <Search aria-hidden="true" />
            <input ref={searchRef} value={query} onChange={(event) => { anchorId.current = null; setQuery(event.target.value); }} placeholder="搜索当前清单" aria-label="搜索当前清单" />
          </label>
          <NoteList {...resultProps} showCreatedAt={showCreatedAt} onMove={onMoveNote} onToggleStar={onToggleStar} onTrash={onTrashNote} onAiSummary={onAiSummary} />
        </section>
      )}
      {showOverview ? (
        <section className="mn-doc mn-topic-overview" aria-label="文章总览">
          <div className="mn-docbar">
            <h2 className="mn-topic-overview-title" title={title}>{title}</h2>
          </div>
          <NoteGrid {...resultProps} />
        </section>
      ) : showDoc && document}
    </main>
  );
}
