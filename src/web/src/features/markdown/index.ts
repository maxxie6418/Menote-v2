export { MarkdownView } from "./MarkdownView";
export async function exportNoteHtml(title: string, markdown: string, encryptedItemId?: string) {
  const { downloadHtml } = await import("./htmlExport");
  await downloadHtml(title, markdown, encryptedItemId);
}
