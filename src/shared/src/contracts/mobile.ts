import type { AuthUser, CredentialsInput } from "./auth";
import type { SyncPage } from "./sync";

export { validPassword, validUsername, type AuthUser, type CredentialsInput } from "./auth";
export type { Item } from "../types/item";
export type { TopicNode } from "../types/identity";
export { contentSchema } from "../storage/contentSchema";

export const MOBILE_API = {
  info: "/api/mobile/v1",
  login: "/api/mobile/v1/login",
  logout: "/api/mobile/v1/logout",
  capture: "/api/mobile/v1/capture",
  workspacePull: "/api/mobile/v1/workspace/pull",
} as const;

export const MOBILE_CAPTURE_MAX_CHARS = 32_000;

export interface MobileApiInfo {
  protocol: 1;
}

export type MobileCredentialsInput = CredentialsInput & { workspace?: true };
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
