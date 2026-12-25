import { test } from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { JSDOM } from "jsdom";

const dom = new JSDOM("<!doctype html><div id='root'></div>", { url: "https://menote.test" });
for (const key of ["window", "document", "HTMLElement", "MouseEvent", "Event", "navigator"]) {
  Object.defineProperty(globalThis, key, { value: dom.window[key], configurable: true });
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
globalThis.MessageChannel = class {
  port1 = { onmessage: null };
  port2 = { postMessage: () => setTimeout(() => this.port1.onmessage?.(), 0) };
};
const bundle = await build({
  loader: { ".css": "text" },
  stdin: {
    contents: `
      export { createElement as h, act, StrictMode } from "react";
      export { createRoot } from "react-dom/client";
      export { MainLayout } from "./src/app/MainLayout";
      export { ConfirmDialogHost, confirmDialog } from "./src/components/ui/ConfirmDialog";
    `,
    resolveDir: fileURLToPath(new URL("..", import.meta.url)),
  },
  bundle: true, write: false, format: "esm", platform: "browser",
});
const { h, act, StrictMode, createRoot, MainLayout, ConfirmDialogHost, confirmDialog } =
  await import("data:text/javascript;base64," + Buffer.from(bundle.outputFiles[0].text).toString("base64"));

const items = Array.from({ length: 105 }, (_, i) => ({
  id: String(i), type: i === 3 ? "memo" : "note", tags: [], title: (i < 4 ? "项目" : "剪藏") + i,
  content: { scope: "plain", markdown: "" }, createdAt: i, updatedAt: i,
}));
async function mount(t, props = {}) {
  const root = createRoot(document.getElementById("root"));
  t.after(async () => { await act(async () => root.unmount()); });
  await act(async () => root.render(h(StrictMode, null, h(MainLayout, {
    layout: "full", title: "收件箱", items, showCreatedAt: true, selectedNoteId: "0",
    headerExtra: h("button", { "aria-label": "刷新收件箱" }),
    onSelectNote: () => {}, onBatchMove: () => {}, onBatchTrash: async () => false, ...props,
  }))));
}
const toolbar = () => document.querySelector('.mn-listpick[role="toolbar"]');
function all() {
  const toggle = toolbar()?.querySelector('[role="checkbox"]');
  assert.ok(toggle, "批量操作栏应有全选复选框");
  return toggle;
}
const rows = () => [...document.querySelectorAll(".mn-note-row")];
const rowIndices = (selector) => rows().flatMap((row, index) => row.matches(selector) ? [index] : []);
function button(label) {
  const target = [...document.querySelectorAll("button")].find(
    (node) => (node.getAttribute("aria-label") ?? node.textContent.trim()) === label,
  );
  assert.ok(target, `找不到「${label}」按钮`);
  return target;
}
const click = (node, shiftKey = false) => act(async () => {
  node.dispatchEvent(new MouseEvent("click", { bubbles: true, shiftKey }));
});

test("选择模式只突出勾选行，Shift 连选跳过 Memo，取消后恢复打开行", async (t) => {
  const opened = [];
  await mount(t, { onSelectNote: (id) => opened.push(id) });
  assert.deepEqual(rowIndices(".on"), [0]);
  const hasRefresh = () => !!document.querySelector('[aria-label="刷新收件箱"]');
  assert.ok(hasRefresh());
  await click(button("选择"));
  assert.ok(!hasRefresh());
  assert.equal(all().getAttribute("aria-checked"), "false");
  assert.ok(button("移动").disabled && button("移入回收站").disabled);
  assert.deepEqual(rowIndices(".on"), []);
  assert.equal(rows()[0].getAttribute("role"), "checkbox");
  assert.equal(rows()[0].getAttribute("aria-checked"), "false");
  assert.notEqual(rows()[3].getAttribute("role"), "checkbox");
  await click(rows()[1]);
  await click(rows()[5], true);
  assert.equal(all().getAttribute("aria-checked"), "mixed");
  assert.deepEqual(rowIndices('[aria-checked="true"]'), [1, 2, 4, 5]);
  assert.deepEqual(rowIndices(".on"), [1, 2, 4, 5]);
  assert.deepEqual(opened, []);
  await click(button("取消"));
  assert.equal(toolbar(), null);
  assert.ok(hasRefresh());
  assert.deepEqual(rowIndices(".on"), [0]);
  await click(rows()[1]);
  assert.deepEqual(opened, ["1"]);
});

test("全选覆盖尚未挂载的笔记，再点清空，移动完成后退出多选", async (t) => {
  let moved, finish;
  await mount(t, { onBatchMove: (batch, onMoved) => { moved = batch; finish = onMoved; } });
  await click(button("选择"));
  assert.ok(rows().length < items.length);
  await click(all());
  assert.equal(all().getAttribute("aria-checked"), "true");
  await click(all());
  assert.equal(all().getAttribute("aria-checked"), "false");
  assert.ok(button("移动").disabled);
  await click(all());
  await click(button("移动"));
  assert.deepEqual(moved, items.filter((item) => item.type !== "memo"));
  assert.ok(toolbar());
  await act(async () => finish());
  assert.equal(toolbar(), null);
});

test("Esc 退出后焦点回到选择按钮，再次进入不沿用上次的连选起点", async (t) => {
  await mount(t);
  await click(button("选择"));
  await click(rows()[1]);
  await act(async () => {
    rows()[1].focus();
    rows()[1].dispatchEvent(new dom.window.KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
  });
  assert.equal(document.activeElement, button("选择"));
  await click(button("选择"));
  await click(rows()[5], true);
  assert.deepEqual(rowIndices('[aria-checked="true"]'), [5]);
});

test("搜索后只对匹配的笔记全选，取消移入回收站保留勾选，确认后退出", async (t) => {
  const attempts = [];
  await mount(t, {
    document: h(ConfirmDialogHost),
    onBatchTrash: (batch) => {
      attempts.push(batch.map((item) => item.id));
      return confirmDialog({ title: "移入回收站", danger: true });
    },
  });
  await click(button("选择"));
  await click(rows()[5]); // 这条已选笔记会被搜索过滤掉，不能一起放进回收站。
  const search = document.querySelector('input[aria-label="搜索当前清单"]');
  await act(async () => {
    Object.getOwnPropertyDescriptor(dom.window.HTMLInputElement.prototype, "value").set.call(search, "项目");
    search.dispatchEvent(new Event("input", { bubbles: true }));
  });
  await click(all());
  await click(button("移入回收站"));
  assert.deepEqual(attempts, [["0", "1", "2"]]);
  const cancel = document.activeElement;
  assert.equal(cancel.textContent, "取消");
  await act(async () => {
    const enter = new dom.window.KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true });
    // JSDOM 不会自动将 Enter 转换为按钮点击。
    if (cancel.dispatchEvent(enter)) cancel.click();
  });
  assert.equal(document.querySelector('[role="dialog"]'), null);
  assert.equal(all().getAttribute("aria-checked"), "true");
  await click(button("移入回收站"));
  assert.deepEqual(attempts[1], attempts[0]);
  await click(button("确定"));
  assert.equal(toolbar(), null);
});
