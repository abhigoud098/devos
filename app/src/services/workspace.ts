import { toast } from "sonner";
import { api } from "@/pages/api/api-client";
import { getSession } from "./auth-session";

const writes = new Map<string, Promise<void>>();

export async function readWorkspaceValue<T>(key: string): Promise<T | undefined> {
  const userId = getSession()?.user.id;
  await writes.get(`${userId}:${key}`);
  if (!userId || getSession()?.user.id !== userId) return undefined;
  const result = await api.workspace.get(key);
  if (!result.data) throw new Error(result.error || "Could not load workspace data.");
  return result.data.values[key] as T | undefined;
}

export function saveWorkspaceValue(key: string, value: object | null, userId = getSession()?.user.id) {
  if (!userId) return Promise.resolve();
  const scopedKey = `${userId}:${key}`;
  const next = (writes.get(scopedKey) ?? Promise.resolve()).then(async () => {
    if (getSession()?.user.id !== userId) return;
    const result = await api.workspace.save(key, value);
    if (!result.data) toast.error(result.error || "Could not save workspace data.", { id: scopedKey });
  }).catch(() => {
    toast.error("Could not save workspace data.", { id: scopedKey });
  });
  writes.set(scopedKey, next);
  void next.finally(() => {
    if (writes.get(scopedKey) === next) writes.delete(scopedKey);
  });
  return next;
}
