import type { ComponentProps } from "react";
import type ReactMarkdown from "react-markdown";
import { remarkObsidianSyntax } from "../../lib/obsidianMarkdown";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import { remarkNoteUnderline } from "../../lib/noteUnderline";
import { remarkObsidianPreview } from "../../lib/obsidianPreview";
import { remarkTextColorForRender } from "../editor";

export const STANDARD_PLUGINS: ComponentProps<typeof ReactMarkdown>["remarkPlugins"] = [
  remarkGfm, remarkTextColorForRender, [remarkNoteUnderline, { preview: true }],
];
export const OBSIDIAN_PLUGINS: ComponentProps<typeof ReactMarkdown>["remarkPlugins"] = [
  ...STANDARD_PLUGINS, remarkMath, remarkObsidianSyntax, remarkObsidianPreview,
];
export const KATEX_OPTIONS = { trust: false, maxExpand: 500, maxSize: 25 };
