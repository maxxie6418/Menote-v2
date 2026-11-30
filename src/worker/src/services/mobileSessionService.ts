import type { MobileLoginResult } from "@menote/shared";
import { deleteMobileSession, readMobileSession, storeMobileSession } from "../db/mobileSessions";
import {
  AuthError, SESSION_TTL_MS, authenticateLogin, newSessionToken, parseCredentials, sessionStorageId,
} from "./authService";

function bearerToken(header: string | undefined): string {
  const token = /^Bearer ([A-Za-z0-9_-]{43})$/i.exec(header ?? "")?.[1];
  if (!token) throw new AuthError(401, "unauthorized");
  return token;
}

export async function loginMobile(env: Env, body: unknown, now: number): Promise<MobileLoginResult> {
  const credentials = parseCredentials(body);
  const requested = body as { workspace?: unknown; write?: unknown };
  const workspaceRead = requested.workspace === true;
  const workspaceWrite = workspaceRead && requested.write === true;
  const user = await authenticateLogin(env, credentials, now);
  const token = newSessionToken();
  const expiresAt = now + SESSION_TTL_MS;
  await storeMobileSession(env.DB, await sessionStorageId(token), user.id, expiresAt, now, workspaceRead, workspaceWrite);
  return { user, token, expiresAt };
}

export async function logoutMobile(db: SqlDatabase, header: string | undefined): Promise<void> {
  await deleteMobileSession(db, await sessionStorageId(bearerToken(header)));
}

export async function requireMobileUser(
  db: SqlDatabase, header: string | undefined, now: number, scope: "capture" | "workspace" | "write",
): Promise<string> {
  const session = await readMobileSession(db, await sessionStorageId(bearerToken(header)), now);
  if (!session) throw new AuthError(401, "unauthorized");
  if (scope === "workspace" && session.workspace_read !== 1) throw new AuthError(403, "workspace_scope_required");
  if (scope === "write" && session.workspace_write !== 1) throw new AuthError(403, "workspace_write_required");
  return session.user_id;
}
