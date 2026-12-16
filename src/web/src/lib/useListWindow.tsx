import { useState } from "react";

const PAGE_SIZE = 80;

/** 过滤、计数和选择使用完整集合。只限制挂载量，深链接直接打开目标所在段。 */
export function useListWindow<T extends { id: string }>(rows: T[], selected?: string | null) {
  const index = selected ? rows.findIndex(row => row.id === selected) : -1;
  const page = index < 0 ? 0 : Math.floor(index / PAGE_SIZE);
  const [extra, setExtra] = useState({ before: 0, after: 0 });
  const start = Math.max(0, page * PAGE_SIZE - extra.before);
  const end = (page + 1) * PAGE_SIZE + extra.after;
  return {
    rows: rows.slice(start, end),
    before: start > 0 && <button type="button" className="mn-textbtn"
      onClick={() => setExtra(value => ({ ...value, before: value.before + PAGE_SIZE }))}>加载前面的记录</button>,
    after: end < rows.length && <button type="button" className="mn-textbtn"
      onClick={() => setExtra(value => ({ ...value, after: value.after + PAGE_SIZE }))}>加载更多（还剩 {rows.length - end} 条）</button>,
  };
}
