import { useState } from "react";

const PAGE_SIZE = 80;

/** 过滤、计数和选择使用完整集合。只限制挂载量，深链接直接打开目标所在段。 */
export function useListWindow<T extends { id: string }>(rows: T[], selected?: string | null) {
  const index = selected ? rows.findIndex(row => row.id === selected) : -1;
  const [bounds, setWindow] = useState({ start: 0, end: PAGE_SIZE });
  // 列表内点击保持已展开的范围。链接直达未挂载条目时只跳到对应页。
  const target = Math.max(0, index);
  const { start, end } = bounds;
  if (target < start || target >= end) {
    const first = Math.floor(target / PAGE_SIZE) * PAGE_SIZE;
    setWindow({ start: first, end: first + PAGE_SIZE });
  }
  return {
    rows: rows.slice(start, end),
    before: start > 0 && <button type="button" className="mn-textbtn"
      onClick={() => setWindow({ start: Math.max(0, start - PAGE_SIZE), end })}>加载前面的记录</button>,
    after: end < rows.length && <button type="button" className="mn-textbtn"
      onClick={() => setWindow({ start, end: end + PAGE_SIZE })}>加载更多（还剩 {rows.length - end} 条）</button>,
  };
}
