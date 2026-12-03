import { Clock, FileText, Home, Inbox, MoreHorizontal, PanelLeftClose, PanelLeftOpen, Plus, Star, StickyNote, Trash2 } from "../icons";
import { useEffect, useRef, useState } from "react";
import type { LayoutMode } from "../lib/layout";
import { getDensityScale } from "../lib/density";
import type { BrowseSection } from "../services/contentHooks";
import { useAllTags, useDrafts, useInbox, useMemoTags } from "../services/contentHooks";
import { TopicTree } from "../features/tree";
import { QuickComposer } from "../features/memo";
import { AccountMenu } from "./AccountMenu";
import { toggleGlobalTagSection } from "./appRoutes";
import { SidebarSyncControl } from "../features/sync";
import { TagManagerDialog } from "./TagManagerDialog";
import { SectionHead } from "../components/ui/SectionHead";
import { DEFAULT_WORKSPACE_SETTINGS, readWorkspaceSettings, updateWorkspaceSettings } from "../services/workspaceSettingsService";

interface SidebarProps {
  userId: string;
  account: { username: string; role: "owner" | "member" };
  layout: LayoutMode;
  collapsed: boolean;
  rail: boolean;
  drawerOpen: boolean;
  section: BrowseSection;
  onSelectSection: (section: BrowseSection) => void;
  onOpenPrivate: () => void;
  onDropItem: (itemId: string, topicId: string, groupId: string | null) => void | Promise<unknown>;
  onCreateNote: () => void;
  onLogout: () => void;
  onToggleCollapse: () => void;
  onCloseDrawer: () => void;
  onOpenSettings: () => void;
  onOpenStatus: () => void;
  memoComposerSignal: number;
}

const isSection = (section: BrowseSection, kind: BrowseSection["kind"]): boolean =>
  section.kind === kind;

export function Sidebar({ userId, account, layout, collapsed, rail, drawerOpen, section, onSelectSection, onOpenPrivate, onDropItem, onCreateNote, onLogout, onToggleCollapse, onCloseDrawer, onOpenSettings, onOpenStatus, memoComposerSignal }: SidebarProps) {
  const overlayMode = layout === "tablet" || layout === "mobile";
  const iconOnly = !overlayMode && (collapsed || rail);
  const [sidebarWidth, setSidebarWidth] = useState(DEFAULT_WORKSPACE_SETTINGS.sidebarWidth);
  const [tagManagerOpen, setTagManagerOpen] = useState(false);
  const resizeStart = useRef<{ x: number; width: number } | null>(null);
  useEffect(() => {
    const refresh = () => { void readWorkspaceSettings(userId).then((settings) => {
      setSidebarWidth(settings.sidebarWidth);
      document.documentElement.style.setProperty("--mn-sidebar-width", `${settings.sidebarWidth / 16}rem`);
    }); };
    refresh();
    window.addEventListener("menote:workspace-settings", refresh);
    return () => window.removeEventListener("menote:workspace-settings", refresh);
  }, [userId]);
  useEffect(() => {
    const move = (event: PointerEvent) => {
      if (!resizeStart.current) return;
      /* 存的宽度是「标准档 px」，而指针位移是真实 px：除以密度比例，分隔条才跟手。 */
      const scale = getDensityScale();
      const width = Math.max(200, Math.min(420, resizeStart.current.width + (event.clientX - resizeStart.current.x) / scale));
      setSidebarWidth(width);
      document.documentElement.style.setProperty("--mn-sidebar-width", `${width / 16}rem`);
    };
    const up = () => {
      const start = resizeStart.current;
      if (!start) return;
      resizeStart.current = null;
      const width = Math.max(200, Math.min(420, sidebarWidthRef.current));
      void updateWorkspaceSettings(userId, { sidebarWidth: width });
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    return () => { window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); };
  }, [userId]);
  const sidebarWidthRef = useRef(sidebarWidth);
  sidebarWidthRef.current = sidebarWidth;
  const inbox = useInbox(userId);
  const drafts = useDrafts(userId);
  const tags = useAllTags(userId);
  const memoTags = useMemoTags(userId);

  return (
    <>
    <aside className={overlayMode ? "mn-sidebar mn-drawer" : "mn-sidebar"} data-open={overlayMode ? drawerOpen : undefined}
      data-icon-only={iconOnly || undefined} aria-label="侧栏">
      <div className="mn-sb-top">
        {overlayMode && (
          <button type="button" className="mn-iconbtn" aria-label="关闭侧栏" onClick={onCloseDrawer}>
            <PanelLeftClose />
          </button>
        )}
        <span className="mn-brand"><img className="mn-logo" src="/icon.svg" alt="" />{iconOnly ? "" : "Menote"}</span>
        <span className="mn-sb-top-actions">
          {!overlayMode && !rail && (
            <button type="button" className="mn-iconbtn" aria-label={collapsed ? "展开侧栏" : "折叠侧栏"} onClick={onToggleCollapse}>
              {collapsed ? <PanelLeftOpen /> : <PanelLeftClose />}
            </button>
          )}
        </span>
      </div>
      <div className="mn-sb-scroll">
        <nav className="mn-formseg" aria-label="主导航">
          <button type="button" aria-label="首页" title={iconOnly ? "首页" : undefined} aria-pressed={section.kind === "home"} onClick={() => onSelectSection({ kind: "home" })}>
            <Home aria-hidden="true" />{!iconOnly && "首页"}
          </button>
          <button type="button" aria-label="笔记" title={iconOnly ? "笔记" : undefined} aria-pressed={section.kind !== "memos" && section.kind !== "home"} onClick={() => { if (section.kind === "memos" || section.kind === "home") onSelectSection({ kind: "recent" }); }}>
            <FileText aria-hidden="true" />{!iconOnly && "笔记"}
          </button>
          <button type="button" aria-label="Memo" title={iconOnly ? "Memo" : undefined} aria-pressed={isSection(section, "memos")} onClick={() => onSelectSection({ kind: "memos" })}>
            <StickyNote aria-hidden="true" />{!iconOnly && "Memo"}
          </button>
        </nav>
        {!iconOnly && <QuickComposer userId={userId} openSignal={memoComposerSignal} />}
        <button type="button" className="mn-btn" aria-label="新建笔记" title="新建笔记" onClick={onCreateNote}>
          <Plus />
          {!iconOnly && "新建笔记"}
        </button>
        {!iconOnly && <h2 className="mn-sb-library">资料库</h2>}
        <nav className="mn-quick" aria-label="回看">
          <a href="#" title="最近编辑" aria-label="最近编辑" className={isSection(section, "recent") ? "on" : ""}
            onClick={(event) => { event.preventDefault(); onSelectSection({ kind: "recent" }); }}>
            <Clock />
            {!iconOnly && "最近编辑"}
          </a>
          <a href="#" title="收藏" aria-label="收藏" className={isSection(section, "starred") ? "on" : ""}
            onClick={(event) => { event.preventDefault(); onSelectSection({ kind: "starred" }); }}>
            <Star />
            {!iconOnly && "收藏"}
          </a>
          <a href="#" title="回收站" aria-label="回收站" className={isSection(section, "trash") ? "on" : ""}
            onClick={(event) => { event.preventDefault(); onSelectSection({ kind: "trash" }); }}>
            <Trash2 />
            {!iconOnly && "回收站"}
          </a>
        </nav>
        <div className="mn-queue" role="group" aria-label="收集入口">
          <a href="#" title="收件箱" aria-label={`收件箱${inbox.length ? `，${inbox.length} 条` : ""}`} className={isSection(section, "inbox") ? "on hot" : "hot"}
            onClick={(event) => { event.preventDefault(); onSelectSection({ kind: "inbox" }); }}>
            <Inbox />
            {!iconOnly && <span>收件箱</span>}
            {!iconOnly && <span className="mn-count">{inbox.length}</span>}
          </a>
          <a href="#" title="草稿箱" aria-label={`草稿箱${drafts.length ? `，${drafts.length} 条` : ""}`} className={isSection(section, "drafts") ? "on" : ""}
            onClick={(event) => { event.preventDefault(); onSelectSection({ kind: "drafts" }); }}>
            <FileText />
            {!iconOnly && <span>草稿箱</span>}
            {!iconOnly && <span className="mn-count">{drafts.length}</span>}
          </a>
        </div>
        {!iconOnly && <div className="mn-zone" aria-hidden="true" />}
        {!iconOnly && (
          <TopicTree userId={userId} selected={section} onSelect={onSelectSection} onOpenPrivate={onOpenPrivate} onDropItem={onDropItem} />
        )}
        {!iconOnly && (
          <SectionHead
            label="标签"
            action={{
              label: "管理标签",
              icon: <MoreHorizontal aria-hidden="true" />,
              onClick: () => setTagManagerOpen(true),
            }}
          />
        )}
        {!iconOnly && (
          <div className="mn-tags">
            {tags.length === 0 && <p className="mn-tree-empty">暂无标签</p>}
            {tags.map((tag) => (
              <a key={tag} href="#" className={(section.kind === "tag" || section.kind === "memos") && section.tag === tag ? "mn-taglink on" : "mn-taglink"}
                aria-current={(section.kind === "tag" || section.kind === "memos") && section.tag === tag ? "true" : undefined}
                onClick={(event) => { event.preventDefault(); onSelectSection(toggleGlobalTagSection(section, tag, memoTags)); }}>
                #{tag}
              </a>
            ))}
          </div>
        )}
      </div>
      <div className="mn-sb-foot">
        <SidebarSyncControl userId={userId} collapsed={iconOnly} />
        <AccountMenu userId={userId} username={account.username} role={account.role} collapsed={iconOnly} onLogout={onLogout} onOpenSettings={onOpenSettings} onOpenStatus={onOpenStatus} />
      </div>
      {!overlayMode && !iconOnly && <div className="mn-sidebar-resize" role="separator" aria-orientation="vertical" aria-label="调整侧栏宽度" tabIndex={0}
        onPointerDown={(event) => { resizeStart.current = { x: event.clientX, width: sidebarWidth }; event.currentTarget.setPointerCapture(event.pointerId); }}
        onPointerUp={() => { if (resizeStart.current) { resizeStart.current = null; void updateWorkspaceSettings(userId, { sidebarWidth: sidebarWidthRef.current }); } }}
        onKeyDown={(event) => { if (event.key === "ArrowLeft" || event.key === "ArrowRight") { event.preventDefault(); const next = Math.max(200, Math.min(420, sidebarWidth + (event.key === "ArrowRight" ? 16 : -16))); setSidebarWidth(next); void updateWorkspaceSettings(userId, { sidebarWidth: next }); } }} />}
    </aside>
    {tagManagerOpen && <TagManagerDialog userId={userId} onClose={() => setTagManagerOpen(false)} />}
    </>
  );
}
