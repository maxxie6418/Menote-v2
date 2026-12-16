import { isAuthUser } from "./authStatus";
export { fetchAuthStatus } from "./authStatus";
import type { AuthUser, CredentialsInput } from "@menote/shared";
import { validPassword, validUsername } from "@menote/shared";

export type AuthRequestResult = { ok: true; user: AuthUser } | { ok: false; code: string };

/** 引导/注册/登录共用；服务端错误码原样透出，文案在 features/auth 层转换。 */
export async function submitCredentials(
  path: "/api/auth/bootstrap" | "/api/auth/login" | "/api/auth/register", input: CredentialsInput,
): Promise<AuthRequestResult> {
  const localTestCredentials = import.meta.env?.DEV === true && input.username === "admin" && input.password === "admin";
  if (!validUsername(input.username) || (!validPassword(input.password) && !localTestCredentials)) {
    return { ok: false, code: "invalid_credentials" };
  }
  try {
    const response = await fetch(path, {
      method: "POST", cache: "no-store",
      headers: { "Content-Type": "application/json" }, body: JSON.stringify(input),
    });
    const body: unknown = await response.json().catch(() => null);
    const user = (body as { user?: unknown } | null)?.user;
    if (response.ok && isAuthUser(user)) return { ok: true, user };
    const code = (body as { error?: unknown } | null)?.error;
    return { ok: false, code: typeof code === "string" ? code : `http_${response.status}` };
  } catch {
    return { ok: false, code: "network" };
  }
}

// 在同一写事务中检查归属、队列和清理，避免另一标签页在检查后插入新任务。
async function changeLocalAccount(next: string | null, expected?: string): Promise<boolean> {
  const { localDb, getMeta, setMeta } = await import("../db/localDb");
  return localDb.transaction("rw", localDb.tables, async () => {
    const previous = await getMeta<string>("localAccountId");
    if (expected && previous !== expected) return false;
    if (previous === next) return true;
    if (previous || !next) {
      if (await localDb.outbox.count() || await localDb.recovery.count()) return false;
      await Promise.all(localDb.tables.map(table => table.clear()));
    }
    if (next) await setMeta("localAccountId", next);
    return true;
  });
}

export function bindLocalAccount(userId: string): Promise<boolean> {
  return changeLocalAccount(userId);
}

export async function endSession(): Promise<boolean> {
  try {
    const response = await fetch("/api/auth/logout", { method: "POST", cache: "no-store" });
    return response.ok || response.status === 401;
  } catch {
    return false;
  }
}

export async function logout(userId: string): Promise<"pending" | "failed" | "ok" | "retained"> {
  const { localDb, getMeta } = await import("../db/localDb");
  const { canLeaveAccount, saveEditors } = await import("./editorSaveService");
  if (!canLeaveAccount(userId) || await getMeta("localAccountId") !== userId || !await saveEditors(userId)) return "pending";
  if (await localDb.outbox.count()) {
    const { requestSyncNow } = await import("./syncEngine");
    if (!await requestSyncNow(userId)) return "pending";
  }
  if (!canLeaveAccount(userId) || await localDb.recovery.count() || await localDb.outbox.count()) return "pending";
  if (!await endSession()) return "failed";
  return await changeLocalAccount(null, userId).catch(() => false) ? "ok" : "retained";
}
