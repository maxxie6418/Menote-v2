import { SEALED_ATTACHMENT_MIME } from "@menote/shared";
import { isRasterAttachment, parseAttachmentDestination } from "../lib/attachmentRefs";
import { downloadBlob, fetchAttachmentBlob, safeFilename } from "./attachmentService";
import { getContentKey } from "./keyringService";
import { readUnlockedAttachment } from "./sealedAttachmentService";

const MB = 1024 * 1024;

function dataUrl(blob: Blob, type: string) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(reader.error);
    reader.onload = () => resolve(String(reader.result));
    reader.readAsDataURL(blob.slice(0, blob.size, type));
  });
}

/** FR-SYNC-10. Only accept static markup produced by the Markdown renderer. */
export async function buildHtml(title: string, markup: string, css: string,
  read: (hash: string) => Promise<Blob | null>, active = () => true) {
  const template = document.createElement("template");
  template.innerHTML = markup;
  const cache = new Map<string, { url: string; raster: boolean }>();
  let remaining = 50 * MB;
  for (const node of template.content.querySelectorAll<HTMLElement>("[data-image],a[href]")) {
    const image = node.hasAttribute("data-image");
    const path = node.dataset.image ?? node.getAttribute("href") ?? "";
    const ref = parseAttachmentDestination(path);
    if (!image && !ref) {
      if (!/^(?:https?:\/\/|mailto:|#)/i.test(path)) node.removeAttribute("href");
      continue;
    }
    const link = document.createElement("a");
    link.append(...Array.from(node.childNodes));
    node.replaceWith(link);
    if (!ref) {
      if (/^(?:https?:)?\/\//i.test(path)) {
        link.href = path.startsWith("//") ? "https:" + path : path;
        link.append("（需要联网）");
      } else link.append("（图片未内嵌）");
      continue;
    }
    if (!active()) throw new Error("locked");
    let file = cache.get(ref.sha256);
    if (!file) {
      const blob = await read(ref.sha256);
      if (!blob || blob.type === SEALED_ATTACHMENT_MIME || !active()) throw new Error("attachment_unavailable");
      const raster = isRasterAttachment(blob.type);
      const fits = blob.size <= 10 * MB && Math.ceil(blob.size / 3) * 4 + 40 <= remaining;
      const url = fits ? await dataUrl(blob, raster ? blob.type : "application/octet-stream") : "";
      file = { url, raster };
      cache.set(ref.sha256, file);
    }
    if (!file.url || file.url.length > remaining) {
      link.setAttribute("href", path);
      link.append("（超出内嵌上限，需另附原文件）");
      continue;
    }
    remaining -= file.url.length;
    if (image && file.raster) {
      const img = document.createElement("img");
      img.alt = link.textContent ?? "";
      img.src = file.url;
      link.replaceWith(img);
    } else {
      link.download = ref.name;
      link.href = file.url;
      if (!link.textContent) link.textContent = ref.name;
    }
  }
  const heading = document.createElement("title");
  heading.textContent = title;
  return `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
<meta name="referrer" content="no-referrer"><meta name="viewport" content="width=device-width,initial-scale=1">
${heading.outerHTML}<style>${css}</style></head><body class="markdown-content md-body">${template.innerHTML}</body></html>`;
}

export async function saveHtmlExport(title: string, markup: string, css: string, encryptedItemId?: string) {
  const key = encryptedItemId && getContentKey(encryptedItemId);
  const active = () => !encryptedItemId || (!!key && getContentKey(encryptedItemId) === key);
  if (!active()) throw new Error("locked");
  const html = await buildHtml(title, markup, css, async hash => encryptedItemId
    ? (await readUnlockedAttachment(encryptedItemId, hash)).blob : fetchAttachmentBlob(hash), active);
  if (!active()) throw new Error("locked");
  downloadBlob(new Blob([html], { type: "text/html;charset=utf-8" }), safeFilename(title) + ".html");
}
