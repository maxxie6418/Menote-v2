/// <reference types="vite/client" />
import { renderToStaticMarkup } from "react-dom/server";
import ReactMarkdown from "react-markdown";
import rehypeKatex from "rehype-katex";
import { KATEX_OPTIONS, OBSIDIAN_PLUGINS } from "./markdownPlugins";
import markdownCss from "../../styles/markdown.css?raw";
import { saveHtmlExport } from "../../services/htmlExport";

function snapshotCss() {
  const css = markdownCss + `
    body { margin: auto; max-width: var(--app-doc-measure); padding: var(--app-space-xl);
      background: var(--app-surface); font-family: system-ui, sans-serif; overflow-wrap: anywhere;
      --md-body-weight: var(--md-note-body-weight); }
    img { max-width: var(--app-full-size); height: auto; }
    table { display: block; overflow-x: auto; }
    .task-list-item { list-style: none; }
  `;
  const theme = getComputedStyle(document.documentElement);
  const names = new Set(Array.from(css.matchAll(/var\((--[\w-]+)/g), match => match[1]));
  const tokens = Array.from(names, name => {
    const value = theme.getPropertyValue(name).trim();
    return value && !/[<>{};]/.test(value) ? name + ":" + value + ";" : "";
  });
  return ":root{" + tokens.join("") + "}\n" + css;
}

export function renderHtmlBody(title: string, markdown: string) {
  // Never give React an image src here. Even static rendering can emit preload links.
  return renderToStaticMarkup(<>
    <h1>{title}</h1>
    <ReactMarkdown remarkPlugins={OBSIDIAN_PLUGINS}
      rehypePlugins={[[rehypeKatex, { ...KATEX_OPTIONS, output: "mathml" }]]}
      remarkRehypeOptions={{ footnoteLabel: "脚注", footnoteBackLabel: "返回脚注引用" }}
      components={{ img: ({ src, alt }) => <span data-image={src ?? ""}>{alt || "图片"}</span> }}>
      {markdown}
    </ReactMarkdown>
  </>);
}

export async function downloadHtml(title: string, markdown: string, encryptedItemId?: string) {
  const name = title.trim() || "未命名笔记";
  await saveHtmlExport(name, renderHtmlBody(name, markdown), snapshotCss(), encryptedItemId);
}
