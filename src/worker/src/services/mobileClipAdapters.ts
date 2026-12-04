import { fromHtml } from "hast-util-from-html";
import { toMdast } from "hast-util-to-mdast";
import { gfmToMarkdown } from "mdast-util-gfm";
import { toMarkdown } from "mdast-util-to-markdown";

const MAX_PAGE_BYTES = 1_048_576;
const MAX_MARKDOWN_LENGTH = 120_000;
const allowedImageHosts = new Set(["mmbiz.qpic.cn", "mmbiz.qlogo.cn", "raw.githubusercontent.com", "github.com", "user-images.githubusercontent.com"]);
const omittedTags = new Set(["script", "style", "noscript", "iframe", "object", "embed", "form", "svg"]);
type HtmlRoot = ReturnType<typeof fromHtml>;
type HtmlElement = Extract<HtmlRoot["children"][number], { type: "element" }>;
type HtmlParent = HtmlRoot | HtmlElement;

interface ClipTarget {
  kind: "wechat" | "github";
  url: URL;
  documentUrl: URL;
  title?: string;
}

export interface MobileClipPage {
  title?: string;
  description?: string;
  markdown?: string;
}

function wechatArticleUrl(source: URL): URL | undefined {
  const url = new URL("https://mp.weixin.qq.com");
  url.pathname = source.pathname;
  if (/^\/s\/[A-Za-z0-9_-]{1,100}$/.test(url.pathname)) return url;
  if (url.pathname !== "/s") return;
  const articleKeys = {
    __biz: /^[\w+/=-]{1,64}$/,
    mid: /^\d{1,20}$/,
    idx: /^\d{1,4}$/,
    sn: /^[a-f0-9]{32}$/i,
  };
  for (const [key, format] of Object.entries(articleKeys)) {
    const value = source.searchParams.get(key);
    if (!value || !format.test(value)) return;
    url.searchParams.set(key, value);
  }
  return url;
}

function clipTarget(source: URL): ClipTarget | undefined {
  if (source.protocol !== "https:" || source.port || source.username || source.password) return;
  if (source.hostname === "mp.weixin.qq.com") {
    const url = wechatArticleUrl(source);
    if (url) return { kind: "wechat", url, documentUrl: url };
  }
  if (source.hostname === "github.com") {
    const repo = /^\/([A-Za-z0-9-]{1,39})\/([A-Za-z0-9_.-]{1,100})\/?$/.exec(source.pathname);
    if (!repo || repo[2]!.endsWith(".git")) return;
    const identity = repo[1] + "/" + repo[2];
    return {
      kind: "github",
      url: new URL("/repos/" + identity + "/readme", "https://api.github.com"),
      documentUrl: new URL("/" + identity + "/blob/HEAD/README.md", "https://github.com"),
      title: identity + " · README",
    };
  }
}

export function canClipMobileUrl(source: URL): boolean {
  return clipTarget(source) !== undefined;
}

async function readHtml(target: ClipTarget, fetchPage: typeof fetch): Promise<string | undefined> {
  const response = await fetchPage(target.url, {
    headers: { Accept: target.kind === "github" ? "application/vnd.github.html+json" : "text/html", "User-Agent": "Menote Mobile Clipper" },
    redirect: "error",
    credentials: "omit",
    signal: AbortSignal.timeout(5000),
  });
  if (!response.body) return;
  if (!response.ok || !/^(text\/html|application\/vnd\.github\.html(?:\+json)?)(?:;|$)/i.test(response.headers.get("content-type") ?? "")
      || Number(response.headers.get("content-length")) > MAX_PAGE_BYTES) {
    await response.body.cancel();
    return;
  }
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let size = 0;
  let html = "";
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) return html + decoder.decode();
      size += value.byteLength;
      if (size > MAX_PAGE_BYTES) {
        await reader.cancel();
        return;
      }
      html += decoder.decode(value, { stream: true });
    }
  } finally {
    reader.releaseLock();
  }
}

function findElement(parent: HtmlParent, predicate: (el: HtmlElement) => boolean): HtmlElement | undefined {
  for (const child of parent.children) {
    if (child.type !== "element") continue;
    if (predicate(child)) return child;
    const found = findElement(child, predicate);
    if (found) return found;
  }
}

function textOf(parent: HtmlParent): string {
  return parent.children.map(child => {
    if (child.type === "text") return child.value;
    return child.type === "element" && !omittedTags.has(child.tagName) ? textOf(child) : "";
  }).join("");
}

function compactText(value: unknown, maxLength: number): string | undefined {
  if (typeof value !== "string") return;
  const text = value.replace(/[\u0000-\u0020\u007f]+/g, " ").trim();
  return Array.from(text).slice(0, maxLength).join("") || undefined;
}

function meta(root: HtmlRoot, key: string, maxLength: number): string | undefined {
  const el = findElement(root, node => node.tagName === "meta" &&
    (node.properties.property === key || node.properties.name === key));
  return compactText(el?.properties.content, maxLength);
}

function safeUrl(value: unknown, base: URL): URL | undefined {
  if (typeof value !== "string" || !value) return;
  try {
    const url = new URL(value, base);
    if (url.protocol === "https:" && !url.username && !url.password && !url.port) return url;
  } catch { /* An invalid page reference is ignored. */ }
}

function cleanBody(parent: HtmlParent, base: URL): void {
  parent.children = parent.children.filter(child => {
    if (child.type !== "element") return child.type === "text";
    if (omittedTags.has(child.tagName)) return false;
    if (child.tagName === "img") {
      const image = safeUrl(child.properties.dataSrc ?? child.properties.src, base);
      if (!image || !allowedImageHosts.has(image.hostname)) return false;
      child.properties.src = image.href;
    }
    if (child.tagName === "a") {
      const href = safeUrl(child.properties.href, base);
      if (href) child.properties.href = href.href;
      else child.tagName = "span";
    }
    cleanBody(child, base);
    return true;
  });
}

function convertBody(content: HtmlParent, base: URL): string | undefined {
  cleanBody(content, base);
  const markdown = toMarkdown(toMdast(content), { extensions: [gfmToMarkdown()], fences: true }).trim();
  if (markdown && markdown.length <= MAX_MARKDOWN_LENGTH) return markdown;
}

function extractPage(html: string, target: ClipTarget): MobileClipPage | undefined {
  if (target.kind === "github") {
    const root = fromHtml(html, { fragment: true });
    const markdown = convertBody(root, target.documentUrl);
    if (markdown) return { title: target.title, markdown };
    return;
  }
  const root = fromHtml(html);
  const content = findElement(root, el => el.properties.id === "js_content");
  const heading = findElement(root, el => el.properties.id === "activity-name");
  if (!content && !heading) return;
  const title = (heading && compactText(textOf(heading), 120)) ?? meta(root, "og:title", 120);
  const description = meta(root, "og:description", 500);
  const markdown = content && convertBody({ type: "root", children: content.children }, target.documentUrl);
  if (title || description || markdown) return { title, description, markdown };
}

export async function fetchMobileClipPage(source: URL, fetchPage: typeof fetch): Promise<MobileClipPage | undefined> {
  const target = clipTarget(source);
  if (!target) return;
  try {
    const html = await readHtml(target, fetchPage);
    if (html) return extractPage(html, target);
  } catch {
    // An unreachable page or unusable response leaves the saved link available.
  }
}
