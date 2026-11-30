import type { AuthUser, CredentialsInput } from "./auth";
import type { SyncPage } from "./sync";
import type { Item } from "../types/item";
import { extractTags } from "../memoTags";

export { validPassword, validUsername, type AuthUser, type CredentialsInput } from "./auth";
export type { Item } from "../types/item";
export type { TopicNode } from "../types/identity";
export { contentSchema } from "../storage/contentSchema";
export { nextUntitledNoteTitle } from "../itemTitle";

export const MOBILE_API = {
  info: "/api/mobile/v1",
  login: "/api/mobile/v1/login",
  logout: "/api/mobile/v1/logout",
  capture: "/api/mobile/v1/capture",
  workspacePull: "/api/mobile/v1/workspace/pull",
  workspaceCreate: "/api/mobile/v1/workspace/create",
} as const;

export const MOBILE_CAPTURE_MAX_CHARS = 32_000;
export const MOBILE_RECORD_MAX_CHARS = 32_000;
export const MOBILE_RECORD_TITLE_MAX_CHARS = 200;

export interface MobileApiInfo {
  protocol: 1;
}

export type MobileCredentialsInput = CredentialsInput & { workspace?: true; write?: true };
export type MobileWorkspacePage = Pick<SyncPage, "items" | "topics" | "tombstones" | "nextCursor" | "hasMore" | "fullResync">;

export interface MobileLoginResult {
  user: AuthUser;
  token: string;
  expiresAt: number;
}

export interface MobileCaptureRequest {
  operationId: string;
  text: string;
  capturedAt: number;
}

export interface MobileCaptureResult {
  itemId: string;
  rev: number;
  result: "applied" | "duplicate";
}

export type MobileRecordKind = "memo" | "note";
export type MobileRecordRequest = {
  operationId: string;
  markdown: string;
  createdAt: number;
} & ({ kind: "memo"; title: null } | { kind: "note"; title: string });

export function mobileRecordItem(userId: string, request: MobileRecordRequest, contentHash: string): Item {
  const content = { scope: "plain" as const, markdown: request.markdown };
  const fields = {
    id: request.operationId, userId, topicId: null, groupId: null, status: null,
    tags: request.kind === "memo" ? extractTags(request.markdown) : [], attachmentHashes: [],
    source: "manual", rev: 1, metaRev: 1, contentHash, pinned: false, starred: false,
    createdAt: request.createdAt, updatedAt: request.createdAt, deletedAt: null,
  };
  return request.kind === "memo"
    ? { ...fields, type: "memo", title: null, content }
    : { ...fields, type: "note", title: request.title, content };
}
