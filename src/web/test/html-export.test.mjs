import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { JSDOM } from "jsdom";

const root = fileURLToPath(new URL("..", import.meta.url));
const bundle = await build({
  stdin: { resolveDir: root, contents: 'export * from "./src/features/markdown/htmlExport"; export * from "./src/services/htmlExport";' },
  bundle: true, platform: "node", format: "cjs", write: false, jsx: "automatic",
  loader: { ".css": "text" },
  plugins: [{ name: "editor-renderer", setup(b) {
    b.onResolve({ filter: /^\.\.\/editor$/ }, () => ({ path: fileURLToPath(new URL("../src/features/editor/textColorPlugin.ts", import.meta.url)) }));
  } }],
});
const api = {};
new Function("module", "require", bundle.outputFiles[0].text)(api, createRequire(import.meta.url));
const { buildHtml, renderHtmlBody, saveHtmlExport } = api.exports;
const { window } = new JSDOM();
Object.assign(globalThis, { document: window.document, FileReader: window.FileReader });
const path = "attachments/" + "a".repeat(64) + "--图.png";
const markdown = (body) => renderHtmlBody("</title><script>alert(1)</script>", body);

test("HTML 保留任务、表格和脚注，远程图片仅为链接，原始脚本仅为文本", async () => {
  const body = markdown("- [x] 完成\n\n|列|\n|---|\n|值|\n\n正文[^a]\n\n[^a]: 注释\n\n![图](https://example.org/p)\n\n<script>alert(2)</script>\n\n[链接](javascript:alert)\n\n    code");
  const html = await buildHtml("</title><script>", body, "", () => assert.fail());
  const doc = new JSDOM(html).window.document;
  assert.equal(doc.querySelector("script, link, img, [href^='javascript:']"), null);
  assert.match(doc.body.textContent, /<script>alert\(2\)/);
  assert.ok(doc.querySelector("input:checked:disabled") && doc.querySelector("table td") && doc.querySelector("pre code"));
  assert.ok(doc.querySelector("[data-footnotes]"));
  assert.match(doc.querySelector("a[href^='https:']").textContent, /需要联网/);
  assert.match(html, /default-src 'none'/);
});

test("内嵌同一图片及下载附件只读取一次，超限保留相对路径", async () => {
  const body = markdown("![图](" + path + ") [附件](" + path + ")");
  let reads = 0;
  const html = await buildHtml("图", body, "", () => {
    reads++;
    return new window.Blob(["png"], { type: "image/png" });
  });
  assert.equal(reads, 1);
  assert.match(html, /src="data:image\/png;base64,cG5n"/);
  assert.match(html, /download="图.png"/);
  const large = await buildHtml("图", body, "", () => ({ size: 11 * 1024 ** 2, type: "image/png" }));
  assert.match(large, /href="attachments\/.*超出内嵌上限/);
});

test("缺失附件、未解锁或导出中重新锁定时中止", async () => {
  const body = markdown("![图](" + path + ")");
  await assert.rejects(saveHtmlExport("图", body, "", "locked-item"), /locked/);
  await assert.rejects(buildHtml("图", body, "", () => null));
  let active = true;
  await assert.rejects(buildHtml("图", body, "", () => {
    active = false;
    return new window.Blob(["secret"]);
  }, () => active));
});
