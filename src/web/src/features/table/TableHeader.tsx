import { useState, type ReactNode } from "react";
import { ArrowUpDown, Info, Plus } from "../../icons";
import { AnchoredPanel } from "../../components/ui/AnchoredPanel";

export interface TableHeading {
  title: ReactNode;
  path: string;
  details: ReactNode;
  actions?: ReactNode;
}

export function TableTitleBar({ title, path, details, actions, onAdd }: TableHeading & { onAdd?: () => void }) {
  const [anchor, setAnchor] = useState<HTMLButtonElement | null>(null);
  return (
    <header className="mn-tabledoc-heading">
      {path && <span className="mn-crumb" title={path}>{path}</span>}
      {title}
      {details && <button type="button" className="mn-iconbtn" aria-label="表格信息" title="表格信息"
        aria-expanded={anchor !== null} data-panel-trigger onClick={(event) => setAnchor(anchor ? null : event.currentTarget)}>
        <Info aria-hidden="true" />
      </button>}
      {actions}
      {onAdd && <button type="button" className="mn-btn" onClick={onAdd}><Plus aria-hidden="true" />新建记录</button>}
      {anchor && <AnchoredPanel anchor={anchor} label="表格信息" className="mn-tabledoc-info"
        onClose={() => setAnchor(null)}>{details}</AnchoredPanel>}
    </header>
  );
}

export function TableSort({ columns, activeColumn, direction, onSort, onClear }: {
  columns: string[];
  activeColumn: number | null;
  direction: "asc" | "desc";
  onSort(col: number, direction: "asc" | "desc"): void;
  onClear(): void;
}) {
  const [anchor, setAnchor] = useState<HTMLButtonElement | null>(null);
  const [column, setColumn] = useState(0);
  return <>
    <button type="button" className="mn-textbtn" aria-expanded={anchor !== null} data-panel-trigger
      data-active={activeColumn !== null || undefined} onClick={(event) => {
        setColumn(activeColumn ?? 0);
        setAnchor(anchor ? null : event.currentTarget);
      }}><ArrowUpDown aria-hidden="true" />排序</button>
    {anchor && <AnchoredPanel anchor={anchor} label="表格排序" className="mn-tabledoc-info" align="right"
      onClose={() => setAnchor(null)}>
      <label className="mn-tabledoc-sort-field">字段
        <select autoFocus value={column} onChange={(event) => setColumn(Number(event.target.value))}>
          {columns.map((name, index) => <option key={index} value={index}>{name || `字段 ${index + 1}`}</option>)}
        </select>
      </label>
      <div className="mn-tabledoc-sort-actions">
        {(["asc", "desc"] as const).map((value) => <button key={value} type="button" className="mn-textbtn"
          aria-pressed={column === activeColumn && direction === value}
          onClick={() => { onSort(column, value); anchor.focus(); setAnchor(null); }}>
          {value === "asc" ? "升序" : "降序"}
        </button>)}
        {activeColumn !== null && <button type="button" className="mn-textbtn"
          onClick={() => { onClear(); anchor.focus(); setAnchor(null); }}>清除排序</button>}
      </div>
    </AnchoredPanel>}
  </>;
}
